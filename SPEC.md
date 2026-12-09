# Rapido-lite SPEC (contract — do not deviate)

Stack: Node/Express/Socket.io/Mongoose/zod/ngeohash; React (Vite) + Tailwind + Zustand + react-leaflet. Plain JS. Money = integer paise.

Response envelope: `{success:true,data}` | `{success:false,error:{code,message,details?}}`. Base path `/api/v1`. Auth = JWT Bearer. Roles `RIDER|CAPTAIN|ADMIN`.

## Models (Mongoose, `server/src/models`)

- **User**: name, phone, email (unique), passwordHash, role (RIDER|CAPTAIN|ADMIN), rating {avg,count}, isActive, walletPaise, cashDuePaise, isSimulated.
- **Captain**: userId, vehicle {number, model, colour}, docs[], approved, status (OFFLINE|ONLINE|ON_TRIP), currentRideId, pendingOfferRideId, location (2dsphere Point), lastSeenAt, stats {cancelRate,totalRides}, isSimulated.
- **Ride**: riderId, captainId, pickup & drop {address, point}, route {geometry, distanceM, durationS}, status (REQUESTED|ACCEPTED|ARRIVED|STARTED|COMPLETED|CANCELLED|NO_CAPTAIN), otpHash, otpAttempts, fare {base,distance,time,surge,total} (paise), estimatedKm, actualDistanceM, paymentMethod (WALLET|CASH), cancelledBy, cancelReason, share {token,expiresAt}, isSimulated, status timestamps (acceptedAt, arrivedAt, startedAt, completedAt, cancelledAt).
- **Offer**: rideId, captainId, status (PENDING|ACCEPTED|DECLINED|EXPIRED), sentAt, expiresAt. Unique index {rideId, captainId}.
- **Estimate**: riderId, pickup, drop, route, fare, surge, expiresAt (TTL index).
- **Transaction**: userId, type, direction, amountPaise, balanceAfterPaise, rideId.
- **Settings** (single doc): baseFare, perKm, perMin, minFare, captainSharePct, surgeCap, cancelFee, serviceCenter {lat,lng}, serviceRadiusM.
- **Rating**: rideId, from, to, stars, comment. Unique {rideId, from}.

## REST

```
POST /auth/register        {name,email,password,phone,role}
POST /auth/login           {email,password}
GET  /auth/me
POST /captains/onboard     {vehicle, docs}
GET  /captains/me
PATCH /captains/me/status  {status}
GET  /captains/me/earnings
GET  /captains/nearby?lat&lng          -> cell counts (geohash6 centres), never exact
POST /fares/estimate       {pickup,drop,paymentMethod} -> {route,distanceM,durationS,fare,surge,estimateId,routingSource}
POST /rides                {estimateId,paymentMethod}  (server recomputes fare)
GET  /rides/:id
GET  /rides/active
GET  /rides                (history, paginated ?page&limit)
POST /rides/:id/cancel     {reason}
POST /rides/:id/accept
POST /rides/:id/arrived
POST /rides/:id/start      {otp}
POST /rides/:id/complete
POST /rides/:id/rating     {stars,comment}
POST /rides/:id/share      -> {token,url}
GET  /track/:token         (public, read-only)
POST /rides/:id/sos        (P2)
GET  /wallet
GET  /transactions
POST /wallet/topup         {amountPaise}
GET  /admin/settings
PATCH /admin/settings
GET  /admin/live
GET  /admin/stats
PATCH /admin/captains/:id  {approved?,isActive?}
```

## Socket (JWT in handshake `auth.token`)

Events: `captain:location`, `offer:new`, `offer:accept`, `offer:decline`, `ride:update`, `ride:location` (throttle 2 s), `admin:live` (2 s batch).
Every socket joins `user:<id>`; riders join `ride:<id>`; admins join `admin`. Shared trip page polls `GET /track/:token` every 3 s (no sockets).

## Service signatures (exact)

```js
// services/fare.service.js
estimate({ pickup, drop, riderId?, paymentMethod? }) ->
  { route, distanceM, durationS, fare:{base,distance,time,surge,total}, surge, estimateId, routingSource }
finalize(ride, actualM, actualS) -> fare
// services/surge.service.js
getSurge(lat, lng) -> number          // geohash6 cell, last 5 min
// services/dispatch.service.js
startDispatch(rideId)                  // radii 2/4/6 km, 15 s offer timer, nearest-first, skip declined/stale(>30s)/busy -> NO_CAPTAIN
acceptOffer(rideId, captainId)         // Mongo txn: Captain {ONLINE,currentRideId:null}->ON_TRIP AND Ride {REQUESTED,captainId:null}->ACCEPTED; else 409
// services/ride.service.js
arrived(rideId, captainId)
start(rideId, captainId, otp)          // hash compare, max 5 attempts
complete(rideId, captainId)
cancel(rideId, userId, reason)         // idempotent, legal transitions only
// services/ledger.service.js
completeRidePayment(ride)              // ONE txn: rider debit, captain credit captainSharePct%, platform fee; wallet short -> cash-due flag
// realtime/live.store.js
liveStore.set(captainId,{lat,lng,heading,ts}); liveStore.getNear(lat,lng,radiusM)
```

## Formulas

- `fare = max(minFare, round((base + perKm*km + perMin*min) * surge))` paise.
- `surge = clamp(1 + 0.25*(open/max(freeCaptains,1) - 1), 1.0, surgeCap)` per geohash6 cell.
- fare lock: `|actualKm-estKm|/estKm <= 0.20` -> keep estimate else recompute.
- ride split: captain = round(fare * captainSharePct/100), platform = fare - captain.
- cancelFee ₹20 (2000 paise) to captain only if rider cancels > 2 min after ACCEPTED.

## Ride state machine (one `transition()` helper, findOneAndUpdate with status filter)

| From | To | Who | Guard |
|---|---|---|---|
| REQUESTED | ACCEPTED | Captain | pending offer not expired, captain free, one txn |
| REQUESTED | NO_CAPTAIN | System | all radii used or 3 min |
| REQUESTED, ACCEPTED | CANCELLED | Rider | fee only if >2 min after ACCEPTED |
| ACCEPTED, ARRIVED | CANCELLED | Captain | raises cancelRate, frees captain |
| ACCEPTED | ARRIVED | Captain | within 200 m of pickup |
| ARRIVED | STARTED | Captain | correct OTP, max 5 attempts then OTP_LOCKED |
| STARTED | COMPLETED | Captain | fare finalised + charged in one txn |

Nobody cancels once STARTED. If transition returns null: already in target -> idempotent success, else 409 RIDE_CONFLICT.

## Dispatch

1. radius 2000/4000/6000 m: `$geoNear` on captains (approved, ONLINE, no current/pending ride, lastSeenAt < 30 s), replace with live position, sort by distance.
2. skip captains who declined.
3. lock nearest: `findOneAndUpdate({_id,status:ONLINE,currentRideId:null,pendingOfferRideId:null},{pendingOfferRideId:rideId})`, else next.
4. create Offer PENDING expiresAt now+15 s, emit `offer:new`, server timer.
5. timer/decline/offline -> EXPIRED/DECLINED, clear lock, next.
6. no candidate left -> widen; after 6 km or 3 min -> NO_CAPTAIN + `ride:update`.
7. reboot re-arms PENDING offers.

## Atomic accept

Inside `session.withTransaction`: Offer PENDING & not expired -> ACCEPTED (else 409 OFFER_EXPIRED); Captain ONLINE/currentRideId null -> ON_TRIP + currentRideId, clear pending (else CAPTAIN_BUSY); Ride REQUESTED/captainId null -> ACCEPTED (else RIDE_CONFLICT). Commit; clear timer; generate OTP (store hash only); emit `ride:update` with OTP to rider only.

## Location pipeline

`captain:location` -> live.store. Only a captain emits own location, rate-limited. Active ride -> forward `ride:location` to rider max once per 2 s. Job every 20 s flushes live positions to Mongo captains.location. Job every 2 s emits `admin:live`. Silent >30 s on active ride -> rider shows signal lost.

## Ledger

Completion txn: rider debit (RIDE_PAYMENT), captain credit (CAPTAIN_EARNING), platform fee row (PLATFORM_FEE), each with balanceAfterPaise, `$inc` wallet. Rider wallet too low -> skip debit, set cashDuePaise, flag; cash rides skip rider debit. Cancel fee rows use CANCEL_FEE.

## Error codes

VALIDATION_ERROR 400, UNAUTHENTICATED 401, FORBIDDEN 403, NOT_FOUND 404, OFFER_EXPIRED / CAPTAIN_BUSY / RIDE_CONFLICT / ESTIMATE_EXPIRED 409, INVALID_OTP 400, OTP_LOCKED 409, OUT_OF_SERVICE_AREA 400, RATE_LIMITED 429, INTERNAL 500.

## Rules

Never trust a client fare (server recomputes from Estimate). Validate coords ranges + service area. helmet, cors, rate-limit auth+booking, express-mongo-sanitize. Central error middleware. bcrypt, JWT. No secrets in git. Share tokens nanoid(24), stop at ride end, expose only name, bike number, position. OTP hashed, rider socket only; simulated captains get OTP only when `SIMULATOR_ENABLED=true`. Money integer paise; convert to rupees only for display.

## Design

Yellow `#FFD400` primary, ink `#111111`, route `#2563EB`, success `#16A34A`, danger `#DC2626`. Mobile-first, 360 px, bottom sheet. Footer on every page: "Academic project. No real rides, payments or drivers."

## Git

Conventional commits, one commit per working step, author = machine git identity, no co-author trailers, feature/<slice> branches, push often.
