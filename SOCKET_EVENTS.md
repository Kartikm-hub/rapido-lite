# Socket.IO events

Connect with `io(SOCKET_URL, { auth: { token } })`. JWT-authenticated sockets join `user:<id>`. Unauthenticated sockets may only call `system:ping`.

## Events in the demo

| Direction | Event | Payload | Notes |
|---|---|---|---|
| Client → Server | `system:ping` | ack callback | Public connectivity check |
| Client → Server | `captain:location` | `{ lat,lng }` + ack | Authenticated Captain who is online/on-trip; updates own location |
| Server → Captain | `offer:new` | ride id, pickup, destination, distance, fare, timeout | One nearby Captain at a time; timeout is server-side |
| Client → Server | `offer:accept` | `{ rideId }` + ack | Atomic conditional assignment; captain becomes `ON_TRIP` |
| Client → Server | `offer:decline` | `{ rideId }` + ack | Dispatch tries the next candidate |
| Server → Captain | `offer:expired` | `{ rideId }` | Offer has expired |
| Server → Rider | `ride:update` | ride state and details | OTP is sent only to the rider's authenticated room at request creation |
| Server → Rider | `ride:location` | `{ rideId, location }` | Only the assigned captain's location |
| Server → Captain | `ride:assigned` | ride details | Captain accepted the offer |
| Server → Admin | `admin:location` | captain id, status, location | Live map update |

Rooms: `user:<id>` (private role events), `admin`. The captain browser sends location every four seconds while online or on a trip. Keep the dashboard open for live updates.
