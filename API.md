# REST API

Base URL `/api/v1`. Success `{ success: true, data, message? }`; error `{ success: false, error: { code, message, details? } }`. Protected routes require `Authorization: Bearer <accessToken>`.

## Authentication

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/auth/register` | Public | Create Rider or Captain (`name,email,phone,password,role`) |
| POST | `/auth/login` | Public | Sign in any existing role |
| GET | `/auth/me` | Auth | Return signed-in user |

Captain registration starts in `PENDING`; Admin accounts are seeded from `ADMIN_EMAIL` and `ADMIN_PASSWORD` with `npm run seed`.

## Map and Captain

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/map/search?q=` | Auth | Nominatim place search |
| POST | `/map/estimate` | Rider | Route distance/ETA and fare estimate (`pickup,destination`) |
| PATCH | `/captains/onboarding` | Captain | Submit bike make/model/color/plate |
| PATCH | `/captains/status` | Approved Captain | Set `online` true/false |
| GET | `/captains/me` | Captain | Refresh captain profile/status |
| GET | `/captains/rides` | Captain | Ride history |

## Rides

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/rides` | Rider | Request a ride (`pickup,destination`); returns rider-only OTP |
| GET | `/rides` | Rider/Captain | Own ride history |
| GET | `/rides/:rideId` | Participant/Admin | Ride detail |
| POST | `/rides/:rideId/cancel` | Rider | Cancel before arrival |
| POST | `/rides/:rideId/arrived` | Assigned Captain | Mark arrival within 250 m of pickup |
| POST | `/rides/:rideId/start` | Assigned Captain | Start after OTP check (`{ otp }`) |
| POST | `/rides/:rideId/complete` | Assigned Captain | Complete a started ride |
| POST | `/rides/:rideId/payment/request` | Assigned Captain | Ask Rider to confirm demo cash collection |
| POST | `/rides/:rideId/payment/confirm` | Rider | Record cash payment confirmation |

## Wallet (demo credit only)

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/wallet` | Rider/Captain | Current demo balance/earnings and recent ledger rows |
| GET | `/wallet/transactions` | Rider/Captain | Recent ledger rows |
| POST | `/wallet/topup` | Rider | Add mock credit (`{ amountPaise }`, ₹100–₹10,000) |

Wallet rides reserve the fare at request time; cancellation or no-captain outcomes refund that reserve. A completed wallet ride credits the configured Captain share. Top-ups never contact a payment provider.

## Admin

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/admin/captains?status=PENDING` | Admin | Review captain applications |
| PATCH | `/admin/captains/:id` | Admin | Approve/reject (`{ decision }`) |
| GET | `/admin/stats` | Admin | Platform KPIs and completed count |
| GET | `/admin/rides` | Admin | Recent rides |
| GET | `/admin/live` | Admin | Online/on-trip captains |
| GET/PATCH | `/admin/settings` | Admin | Fare and captain-share settings (integer paise) |

`GET /health` remains public. Fare and payment values are stored in integer paise. Cash confirmation is a demo record, not a transaction.
