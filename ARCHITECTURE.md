# Architecture

One React/Vite client hosts the Rider, Captain and Admin dashboards. One Express process provides REST and Socket.IO. MongoDB stores accounts, ride state and fare settings. OpenStreetMap tiles, Nominatim search and OSRM routing provide the map services.

```text
React dashboards ── REST /api/v1 ──▶ Express routes ──▶ services ──▶ Mongoose/MongoDB
       │                                  │
       └──────── Socket.IO ───────────────┴──▶ authenticated user rooms
                  ├── captain offers and live locations
                  ├── rider status and assigned captain location
                  └── admin live map updates
```

## Backend responsibilities

- `models/`: User, Ride and platform fare settings.
- `middlewares/auth.js`: verify JWT and enforce roles on every protected route.
- `routes/`: validate input with Zod and return the shared response envelope.
- `services/`: account creation, routing/fare calculation, sequential dispatch, ride transitions and cash confirmation.
- `realtime/`: authenticated role handlers. Captains send their own location only while online/on-trip.

Money is integer paise. The client never supplies a fare. The server calculates the fare when a ride is requested and stores it on the ride.

## Ride lifecycle

```text
REQUESTED ──captain accepts──▶ ACCEPTED ──within 250 m──▶ ARRIVED
     │                                                     │
     ├──search exhausted──▶ NO_CAPTAIN                    └──OTP valid──▶ STARTED ──captain completes──▶ COMPLETED
     └──rider cancels before arrival──▶ CANCELLED
```

Dispatch offers one ride at a time to the nearest available Captain in the 2/4/6 km search radii. A 15 second server timer expires each offer. Ride and Captain conditional updates prevent a ride being assigned twice or a Captain taking two rides; a failed Captain claim rolls the ride claim back.

The OTP is generated for the Rider, hashed in the database and verified before start. Captain locations are stored with an update time and streamed to the Rider for the assigned trip and to the Admin map. Stale locations are skipped during dispatch.

## External services and limits

OSRM road routing and Nominatim geocoding use public community services. If OSRM is unavailable, a visibly approximate route estimate is returned. OSM/OSRM/Nominatim availability and usage policies apply. This demo uses one server process because dispatch timers and live location events are in process memory. Wallet funds/top-ups and cash confirmations are simulated ledger entries; no real money moves. The captain simulator, ratings, surge, and document upload are not implemented yet.
