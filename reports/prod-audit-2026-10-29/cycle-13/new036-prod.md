# NEW-036 production verification (guest, agent-browser sessions fx36-*)

Revision: `{"revision":"0692f2ebada0011a5fde2a8049aa94cc928cd5c7"}` from https://awesome.video/api/version (first seen 19:33:28; was e420644d before).

Flow: /tag/hls, set offline, click first resource card (/resource/190342), wait 3 s, reconnect, wait 5 s.
PASS = offline card shown, recovered in place, h1 focused.

| Run | Viewport | Offline | After reconnect | Result |
|---|---|---|---|---|
| p820a | 820x1180 | card + Retry, root children 3 | h1 "MediaMTX …" focused | PASS |
| p820b | 820x1180 | same | same | PASS |
| p820c | 820x1180 | same | same | PASS |
| p1024a | 1024x900 | same | same | PASS |
| p1024b | 1024x900 | same | same | PASS |
| p1024c | 1024x900 | same | same | PASS |
| p1440 | 1440x900 | same | same | PASS |
| p390 | 390x844 | same | same | PASS |

Offline card text: "Couldn't load this page — you appear to be offline … Retry".

Online at 820x1180: /resource/1923 is Page Not Found on prod (that id exists only in my local DB clone), so the check used /resource/190342: button aria-label "Show 2 hidden breadcrumb levels" present. PASS.

Raw output: /tmp/fx36/prod-results.txt. Screenshots: /tmp/fx36/prod-*.png.

Not exercised: footer contact / contact dialog chunk failures; disclosure loading on a later navigation after an offline failure.

Verdict: PASS
