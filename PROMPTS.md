# AI assistance and prompt record

AI assistance was used to clarify assignment requirements, explore implementation and debugging approaches, and review the documentation against the code. This record describes the objectives and the corresponding implementation areas. It does not establish who authored individual code changes.

## Documented prompt summaries

The following entries preserve the repository's earlier paraphrased prompt record. Exact wording and tool transcripts are unavailable.

| Area | Prompt summary | Development objective | Result or implementation area |
| --- | --- | --- | --- |
| Project scope | Build an end-to-end PS05 bike-taxi demo. | Coordinate the Rider, Captain, and Admin roles around one booking. | Role dashboards, authentication, REST, ride lifecycle, and Socket.IO. |
| Authentication | Keep users signed in until they sign out. | Preserve role-specific sessions across reloads. | Browser session persistence and the role gate. |
| Frontend and realtime | Diagnose the Captain dashboard and socket connection. | Keep offer handling and connection feedback visible. | Captain dashboard, offer polling fallback, and live location. |
| Dispatch | Explain who is available and how matching range works. | Make dispatch eligibility and order understandable. | Approval, availability, freshness, and nearest-first matching with widening radii. |
| Live tracking | Explain how to see a Captain's position. | Make location updates visible to the appropriate roles. | Rider and Admin maps. |
| Demo setup | Make the demo work when accounts are created at one location. | Provide repeatable pickup and Captain availability conditions. | Browser GPS and default 2/4/6 km search radii. |
| OTP and lifecycle | Explain how to complete and check a ride. | Walk through arrival, OTP, completion, and payment. | Rider and Captain flows and the ride service. |
| Debugging dispatch | Investigate requests that end without a Captain. | Diagnose offer expiry and missing fresh candidates. | Sequential timed offers, availability polling, and stale-location checks. |
| Startup debugging | Address pending requests and port 5000 conflicts. | Make local startup and interrupted bookings easier to diagnose. | Pending dispatch recovery and port-in-use messaging. |
| Rubric review | Improve coverage against the assignment rubric. | Provide repeatable data and show demand-sensitive pricing. | Surge cap, seed data, 25-Captain GPS simulator, and focused tests. |
| Documentation and review | Finalize the README and AI assistance record against the current application. | Keep setup, scripts, demo flows, and verification traceable to source. | This document and the [README](README.md). |

## Reconstructed topic summaries

These entries describe development questions inferred from the current implementation. They are included for topic coverage. The historical record above is the evidence for documented requests.

| Area | Reconstructed prompt summary | Development objective | Result or implementation area |
| --- | --- | --- | --- |
| Backend and API | Define role-protected endpoints and common success and error responses. | Keep client and server contracts consistent. | [API reference](API.md), Express routes, Zod validation, and response helpers. |
| Authorization | Restrict protected operations by role and ride ownership. | Limit access to the appropriate participants and Admins. | JWT middleware, role guards, and ride service checks. |
| Rider maps and routing | Let a Rider search for or pick endpoints and get a usable estimate when routing is unavailable. | Support pickup and destination selection with an approximate fallback. | Rider map components, Nominatim search, OSRM, and the routing service. |
| Fare and surge | Calculate the fare on the server and cap any demand surcharge. | Apply consistent pricing in integer paise. | Fare and surge services, geohash cells, and Admin pricing settings. |
| Wallet and ledger | Model demo fare reservation, refunds, cash confirmation, and Captain earnings. | Demonstrate payment states and accounting without a payment provider. | Wallet routes, ledger service, and ride lifecycle. |
| Admin dashboard | Show Captain approvals, live locations, ride summaries, and pricing controls. | Provide a single view for demo administration. | Admin dashboard, Admin routes, and platform settings. |
| Testing | Verify health, validation errors, and surge logic independently of a full demo. | Cover stable server behavior with repeatable checks. | [Server tests](server/tests) using Node's test runner. |
