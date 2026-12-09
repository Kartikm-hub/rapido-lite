# Rapido Lite – Bike Taxi Booking Platform

Rapido Lite is an academic implementation of the PS05 bike-taxi assignment. A Rider requests a trip, an approved Captain accepts and completes it, and an Admin oversees accounts, activity, and fare settings.

## Problem statement and objectives

A booking system has to coordinate pickup, driver availability, pricing, and ride status across three roles. This project demonstrates how to:

- Let riders choose locations, estimate a fare, and track an assigned captain.
- Match requests to nearby eligible captains and keep ride transitions under server control.
- Give administrators tools to review captain applications and adjust pricing.
- Demonstrate wallet accounting, cash confirmation, and live location with repeatable demo data.

## Key features

| Area | Implementation |
| --- | --- |
| Rider | Registration and sign-in, location selection, estimates, booking, pre-arrival cancellation, and active ride tracking. |
| Captain | Bike onboarding, Admin approval, online availability, accepting or declining offers, arrival, OTP entry, completion, and earnings totals. |
| Admin | Captain approvals and rejections, live captain map, recent rides, platform counts, and pricing settings. |
| Maps and routing | Leaflet renders OpenStreetMap tiles. Nominatim searches addresses and OSRM supplies road distance, ETA, and route geometry. If OSRM is unavailable, the server estimates distance and ETA from straight-line distance and the client labels the result approximate. |
| Fare and surge | The server calculates fares from configured base, distance, time, and minimum rates. Surge compares recent requests with eligible captain supply in a six-character geohash pickup cell and applies the configured cap. The fare is calculated again at booking and stored in integer paise. |
| Matching and dispatch | Approved, online captains with a fresh location and no current ride are considered nearest first in default search radii of 2, 4, and 6 km. One offer is outstanding per request at a time, with a default timeout of 15 seconds. Conditional database updates protect assignment. Exhausted searches end in `NO_CAPTAIN`. |
| OTP and live location | The assigned Captain must have a fresh location within 200 m of pickup to mark arrival. The Rider provides a four-digit OTP, which the server verifies before starting the ride. The assigned Captain's location is sent to the Rider and appears on the Admin map. |
| Demo payments | Wallet booking reserves the fare, cancellation or no-captain outcomes release the reserve, and completion credits the Captain's configured share. For cash, the Captain requests confirmation and the Rider records it. |

## Technology stack and architecture

| Layer | Technology |
| --- | --- |
| Frontend | React, Vite, React Router, Tailwind CSS, Zustand, Axios |
| Backend | Node.js, Express, Zod, JWT, bcrypt |
| Database | MongoDB through Mongoose |
| Real-time communication | Socket.IO with JWT-authenticated user rooms and an Admin room |
| Mapping | Leaflet and React Leaflet, OpenStreetMap tiles, Nominatim search, OSRM routing |

The Vite client hosts all three dashboards. The Express process serves REST under `/api/v1` and attaches Socket.IO to the same HTTP server. Routes validate inputs and enforce roles before calling services. MongoDB stores users, rides, pricing settings, and ledger entries. Dispatch timers and the live location cache run in server memory. The standalone simulator sends HTTP location updates using seeded Captain accounts. See [architecture](ARCHITECTURE.md) for the data flow and [assignment scope](SPEC.md) for the PS05 requirements.

### Project structure

| Path | Responsibility |
| --- | --- |
| [client/src](client/src) | Client entry point, role dashboards, maps, and session state |
| [server/src](server/src) | HTTP entry point, routes, authentication, domain services, models, and realtime handlers |
| [server/tests](server/tests) | HTTP health and error-envelope tests and surge tests |
| [simulator](simulator) | Standalone fleet simulator and configuration example |

## Install and run on Windows

Install Git, Node.js 18.18 or later, and npm. Have a local MongoDB instance or a hosted MongoDB database ready. Use a demo database for the seed accounts. Internet access is needed for dependency installation and public map services. Browser geolocation requires permission and a secure context such as localhost.

### Step 1. Clone and configure

Open PowerShell. The paths below use HP as an example Windows username. Replace it with your own Windows username in every path.

```powershell
cd C:\Users\HP\Downloads
git clone https://github.com/Kartikm-hub/rapido-lite.git rapido-lite-review
cd .\rapido-lite-review
```

Create the server environment file in Notepad.

```powershell
notepad .\server\.env
```

Paste these settings into the file.

```ini
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=mongodb://127.0.0.1:27017/rapido_lite
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=365d
```

Replace `MONGO_URI` with a working MongoDB connection string. The example URI works only if MongoDB is installed and running locally. For MongoDB Atlas, use your Atlas connection string. Replace `JWT_SECRET` with a long random secret, then save the file as `.env`. Never commit `.env` or share its credentials.

For optional simulator overrides, copy [the simulator example](simulator/.env.example) from the repository root. This preserves an existing simulator environment file.

```powershell
if (-not (Test-Path .\simulator\.env)) {
    Copy-Item .\simulator\.env.example .\simulator\.env
}
```

The simulator defaults to API port `5000`. If you set `DEMO_API_URL`, use the full API origin without `/api/v1`. It takes precedence over the simulator's `PORT`. If you change the service centre, align `SERVICE_CENTER` for the server and simulator with `VITE_SERVICE_CENTER` for the client. If you change the API port, update `VITE_API_URL` and `VITE_SOCKET_URL` in `client/.env` to match. If Vite uses a different origin, update `CLIENT_URL` and restart the API.

### Step 2. Start the API and seed demo accounts (Terminal 1)

Make sure MongoDB is running locally or your Atlas connection is reachable. In the first PowerShell terminal, run these commands in order. Continue to the next command only after the previous one succeeds.

```powershell
cd C:\Users\HP\Downloads\rapido-lite-review\server
npm install
npm run seed
npm run dev
```

Leave Terminal 1 running. With the default port, the API health endpoint is `http://localhost:5000/api/v1/health`.

The seed prepares one Admin, five Riders, 25 approved Captains, and 30 completed sample rides. Reseeding resets seeded Captain availability and current ride assignments, so seed before starting the demo.

| Role | Local seed email | Local demo password |
| --- | --- | --- |
| Admin | `admin@rapido.test` | `DemoAdmin123!` |
| Rider | `demo.rider1@rapido.test` through `demo.rider5@rapido.test` | `DemoRide123!` |
| Captain | `demo.captain01@rapido.test` through `demo.captain25@rapido.test` | `DemoRide123!` |

To override the seeded Admin, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `server/.env`. Use an email that belongs to no Rider or Captain and a unique password of at least 10 characters.

### Step 3. Start the Captain simulator (Terminal 2)

After the API starts and seeding succeeds, open a second PowerShell terminal.

```powershell
cd C:\Users\HP\Downloads\rapido-lite-review\simulator
npm install
npm run simulate
```

The simulator signs in the seeded Captains and publishes their demo positions about every five seconds. Keep Terminal 2 running during the demo. Use a Captain dashboard to accept an offer, enter the OTP, and complete the ride. See [the simulator guide](simulator/README.md) for its HTTP endpoints.

### Step 4. Start the web client (Terminal 3)

Open a third PowerShell terminal.

```powershell
cd C:\Users\HP\Downloads\rapido-lite-review\client
npm install
npm run dev
```

Open the URL Vite prints, usually `http://localhost:5173`. Keep all three terminals running during the demo.

## Demo walkthrough

Use separate browser profiles for the Rider and Captain when testing both roles at once.

### Rider

1. Sign in at `/rider`. Set the pickup using browser location or the map. Search for or pick a destination and adjust the pins as needed.
2. Select **Get distance and fare**. Review the distance, ETA, and fare. Choose **Cash** or top up the demo wallet and select **Demo wallet**.
3. Book the trip and wait for a Captain to accept. Follow the Captain marker and ride status. You can cancel before arrival.
4. Give the displayed four-digit OTP to the assigned Captain when they arrive. Follow the ride until completion.
5. For a cash ride, confirm the demo cash payment after the Captain requests it. For a wallet ride, the reserved fare is recorded as paid on completion.

### Captain

1. Sign in at `/captain`. New Captains enter bike details and wait for Admin approval. The seeded accounts are already approved.
2. Go online and grant location access. Keep the dashboard open to publish location. Accept an incoming offer before it expires.
3. Move within 200 m of pickup and mark arrival. Enter the Rider's OTP, start the ride, and complete it.
4. For cash, request payment confirmation in the dashboard. For wallet, review the earnings total after settlement. Completion sets the Captain offline.

### Admin

1. Sign in at `/admin` with the seeded or configured Admin account.
2. Review pending applications and approve or reject them. Watch active Captain positions and review platform counts and recent rides.
3. Update fare and surge settings in the dashboard. Pricing changes apply to new estimates and bookings.

## API and Socket.IO references

- [REST API](API.md) covers authentication, map, ride, wallet, and Admin endpoints. The current arrival threshold is 200 m as implemented in [the ride service](server/src/services/ride.service.js).
- [Socket.IO events](SOCKET_EVENTS.md) lists event names, payloads, acknowledgement behavior, and room membership. The current Captain dashboard publishes its latest browser position about every five seconds when online or on a trip.

## Testing and verification

```sh
npm --prefix server test
npm --prefix client run build
```

Verified on Node.js 22.18.0 against application baseline `56c5d32`. All three `npm ci` installs completed. The server suite passed all six tests covering health, error envelopes, geohash, and surge. Vite built the client successfully. A live MongoDB-backed booking, browser geolocation, and external map requests were not exercised by these checks.

## Known limitations and future improvements

- The demo uses one API process for dispatch timers and the live location cache. Persistent dispatch and multi-instance coordination are future work.
- Map tiles, address search, and road routing depend on public service availability and limits. Approximate routing supplies an estimate when road routing fails. Search and tiles still require their providers.
- Cancellation is available before arrival, without a cancellation fee. Ratings, trip sharing, SOS, and document uploads are outside the current implementation.
- Future work includes integration tests for booking and settlement, stronger ledger recovery guarantees, and accessibility checks across the three dashboards.
- The linked architecture document predates the simulator and surge implementation. Use the current code and the descriptions above for those features.

## Academic project disclaimer

Rapido Lite is an educational demonstration. Seeded users, simulator positions, wallet balances, and cash confirmations are demo data. The system does not provide transportation or connect to a payment provider.
