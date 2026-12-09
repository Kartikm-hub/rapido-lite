# Rapido-lite — PS05 build status

Bike taxi academic demo with Rider, Captain and Admin dashboards. Priorities and identifiers below come from the assignment; the status column describes this repository after implementation.

## Requirements

| ID | Requirement | Pri | Status |
|---|---|---|---|
| AUTH-1 | Rider/Captain signup and login, JWT, seeded Admin, authenticated sockets | P0 | Implemented |
| CAP-1 | Captain profile and bike onboarding, Admin approval | P0 | Implemented (no document upload) |
| CAP-2 | Online/offline and live location every 4–5 s | P0 | Implemented; browser needs to remain open; MongoDB flush is throttled to 20 s |
| MAP-1 | Place search, map point selection/dragging, route line, road distance and ETA | P0 | Implemented with Nominatim/OSRM and approximate fallback |
| FARE-1 | Estimate from Admin pricing and lock fare on booking | P0 | Implemented; fare locks at booking and rounds to nearest rupee |
| MATCH-1 | Sequential captain offers, increasing 2/4/6 km radii, no captain state | P0 | Implemented; server timer defaults to 15 s |
| MATCH-2 | Prevent double assignment | P0 | Implemented with conditional database updates |
| RIDE-1 | Ride states, pickup arrival check, OTP start, live location | P0 | Implemented |
| RIDE-2 | Cancellation rules and fees | P1 | Partial: Rider may cancel before arrival; no fee |
| PAY-1 | Wallet, cash option, ledger | P0 | Implemented with demo-only credits; no real payment provider |
| RATE-1 | Two-way ratings | P1 | Not implemented |
| SURGE-1 | Demand surge pricing | P1 | Implemented by six-character geohash pickup cell; 5-minute request/supply window and admin cap |
| SHARE-1 | Public trip link | Later | Not implemented |
| SOS-1 | SOS incident log | P2 | Not implemented |
| ADM-1 | Admin live map, KPIs, pricing, Captain approval | P0 | Implemented |
| ADM-2 | Disputes, refunds, heatmap | P2 | Not implemented |
| SIM-1 | Multi-Captain route simulator | P0 | Implemented in `server/src/scripts/captain-simulator.js`; requires seeded demo accounts |
| HIST-1 | Ride history and Captain earnings | P0 | Ride list and Captain totals implemented |

## Main ride state machine

`REQUESTED → ACCEPTED → ARRIVED → STARTED → COMPLETED`; requests may also become `NO_CAPTAIN`, and Riders can cancel before arrival. The Captain must be within 200 m of pickup to mark arrived and must verify the four-digit OTP shown to the Rider to start.

## Demo pricing defaults

Base ₹20, ₹8/km, ₹1.25/min, minimum ₹30, Captain share 80%. Admin can change these. Fare is stored in integer paise and locked when a ride is created. Payment is a cash confirmation in the demo; no money moves.

## Running prerequisites

Requires MongoDB and the private `server/.env` values described in README. Map search/routing and tiles use OpenStreetMap community services. This repo is a learning demo, not a production transport or payment service.
