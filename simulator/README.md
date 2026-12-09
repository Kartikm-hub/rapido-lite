# Captain simulator

Standalone simulation module for the Rapido-lite demo fleet. It only talks to the backend over
its public HTTP API (`/api/v1/auth/login`, `/api/v1/captains/status`, `/api/v1/captains/location`),
so it does not import anything from `client/` or `server/`.

## What it does

`captain-simulator.js` signs in 25 seeded demo captains, puts each one online around the service
centre and then moves them in a slow circular patrol, publishing a fresh location every five
seconds. With a fleet online, the dispatch engine in `server/` can send ride offers to the nearest
captains, which is what makes the live demo work.

## Run

Start the API first, seed the demo captains once (from `server/`), then run the simulator:

```bash
cd server
npm run seed        # creates the approved demo captains
npm run dev         # starts the API on http://localhost:5000

cd ../simulator
npm install
npm start           # Ctrl+C stops the fleet
```

`npm run simulate` from `server/` runs the same script, so either entry point works.

## Configuration

Defaults are fine for local development; copy `.env.example` to `.env` to override them.

| Variable         | Default                 | Purpose                                  |
| ---------------- | ----------------------- | ---------------------------------------- |
| `PORT`           | `5000`                  | Backend port used to build the API URL   |
| `DEMO_API_URL`   | `http://localhost:5000` | Full backend origin (wins over `PORT`)   |
| `SERVICE_CENTER` | `27.4924,77.6737`       | `lat,lng` centre of the patrol loop      |

The demo captain accounts use the password `DemoRide123!` and the emails
`demo.captain01@rapido.test` through `demo.captain25@rapido.test`.
