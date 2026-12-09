# Rapido-lite — PS 05

Academic bike-taxi demonstration built with React, Express, MongoDB, Socket.IO and Leaflet. It has Rider, Captain and Admin dashboards. It does not connect to real drivers or payment providers.

## What works

- Rider and Captain registration, sign-in and JWT protected APIs.
- Captain bike onboarding, Admin approval and online/offline availability.
- Rider pickup and destination selection, OpenStreetMap geocoding, road distance/ETA from OSRM (approximate fallback), and fare estimates.
- Nearby Captain offers in increasing 2/4/6 km radii, one offer at a time, with server enforced timeouts.
- Ride states: requested, accepted, arrived, started, completed, cancelled and no captain. The assigned Captain must be near pickup to mark arrived, then enter the Rider's OTP to start.
- Live Captain location on Rider/Admin maps while the Captain is online or on a ride.
- Demo wallet and transaction ledger, cash request/confirmation, Captain earnings balance and completed ride counters. No real money moves.
- Admin captain approvals, live map, ride list, platform counts and configurable pricing.

## Requirements

Node.js 18.18+ and MongoDB (local or Atlas). Internet access is used by the browser for OpenStreetMap tiles and by the server for Nominatim geocoding and OSRM routing. If OSRM is unavailable, the app labels its straight-line based distance as approximate.

## Configure

1. In `server/.env`, set `MONGO_URI` to your MongoDB connection string and replace `JWT_SECRET` with a long random secret. Keep this file private.
2. For local demo use, the seed command defaults to `admin@rapido.test` / `DemoAdmin123!`. You can override these by adding your own admin email and a unique password of at least 10 characters:

   ```env
   ADMIN_EMAIL=admin@example.com
   ADMIN_PASSWORD=your-long-unique-password
   ```

3. Keep `CLIENT_URL=http://localhost:5173` for local development. Set the matching client URL if you use a different port.
4. In `client/.env`, set `VITE_API_URL` and `VITE_SOCKET_URL` to the server origin (by default `http://localhost:5000`).

## Run locally

Start the app in three PowerShell terminals from the project root:

**Terminal 1 — seed data once, then start the API:**

```powershell
cd server
npm install
npm run seed
npm run dev
```

### Seed the rubric demo fleet

After configuring `server/.env` and connecting MongoDB, run `npm run seed` from `server/`. This idempotently prepares the configured admin, five rider accounts, 25 approved captain accounts, and 30 completed sample rides. `npm run simulate` also runs the seed step automatically before bringing Captains online. Demo rider/captain sign-in uses `DemoRide123!`; captain emails are `demo.captain01@rapido.test` through `demo.captain25@rapido.test` and rider emails are `demo.rider1@rapido.test` through `demo.rider5@rapido.test`.

**Terminal 2 — bring the 25 demo captains online and move their simulated GPS positions:**

```powershell
cd server
npm run simulate
```

Keep it running during the demo; press Ctrl+C to stop it. Dispatch sends one nearest captain an offer at a time, waits up to 15 seconds, then advances through the 2 km, 4 km, and 6 km search radii. Live locations update every five seconds and MongoDB location writes are throttled to the configured interval.

**Terminal 3 — start the client:**

```powershell
cd client
npm install
npm run dev
```

Open the URL Vite prints, usually `http://localhost:5173`. Demo Riders and Captains are already seeded; the 25 demo Captains are approved. For a new Captain, complete bike onboarding, then sign in as the seeded Admin and approve that application. Keep a Captain dashboard open and allow browser location when choosing **Go online**, or use the simulator terminal. Use another browser window/profile for the Rider so both roles can be active at once. Browser location is requested only when a Captain goes online.

Sign-in is remembered in this browser across page refreshes. Rider, Captain and Admin sessions are saved separately so changing dashboards does not erase another role's sign-in. The default token lifetime is one year; use the dashboard's **Sign out** button to clear that role's saved session.

## Admin setup

`npm run seed` creates or updates the Admin identified by `ADMIN_EMAIL` (local default: `admin@rapido.test` / `DemoAdmin123!`). In production, set both Admin variables explicitly. If that email already belongs to a Rider or Captain, the seed command stops; use a separate email. Sign in at `/admin` using those credentials.

## Limitations

- Cash payment is a demo confirmation only; no money moves.
- Captains must keep their dashboard open to send location updates. Dispatch state and live locations use the app server, so run one server instance for this demo.
- OSM/OSRM/Nominatim are community services. Their availability, coverage and usage limits apply.
- This is a learning project, not a production ride service.

See `SPEC.md`, `API.md`, `SOCKET_EVENTS.md` and `ARCHITECTURE.md` for implementation details.
