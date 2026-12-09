# PROMPTS.md

Summarized prompt record from the user requests during this build (paraphrased, not verbatim).

| # | Prompt (summary) | Result |
|---|------------------|----------|
| 1 | Build the project described by PS05 as an end-to-end bike taxi demo | MERN dashboards, auth, ride lifecycle, API and Socket.IO foundation |
| 2 | Keep users signed in until they sign out | Persistent role-specific browser sessions |
| 3 | Fix the Captain dashboard and Socket.IO connection | Captain page, offer polling fallback, connection status and live location handling |
| 4 | Explain why a Captain is considered available and how matching range works | Dispatch eligibility/radius documentation and nearest-first matching |
| 5 | Explain how to see the Captain location | Location display on Rider and Admin maps |
| 6 | Make the demo work when rider and captain accounts are created in one place | GPS location flow and 2/4/6 km demo dispatch radii |
| 7 | Explain how to complete and check a ride | Rider/Captain flow for request, arrival, OTP, completion and payment demo |
| 8 | Fix requests that end with no nearby Captain | Sequential 15-second offers, availability polling, and stale-location checks |
| 9 | Clear pending requests and resolve port 5000 conflicts | Server pending-dispatch recovery and clearer EADDRINUSE handling |
| 10 | Improve rubric coverage toward an 80-point target | Demand surge pricing, configurable cap, seed fleet, 25-Captain GPS simulator, and focused tests |
