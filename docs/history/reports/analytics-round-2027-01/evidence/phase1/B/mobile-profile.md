# Baseline mobile profile, production (Phase 5 repeats this)

Host https://awesome.video, revision `68bf81287` before and after the run, 2027-01-02T05:07:45Z to 05:11:17Z, signed out. Note: `docs/performance-budgets.md` describes a local build; these numbers are production, so compare them only with production.

## Repeat it exactly
From the repo root, with the two driver files in this folder (copy them to a directory outside the repo first), outside the sandbox (agent-browser needs `~/.agent-browser`):

```sh
A=(agent-browser --session r27-B)
$A --executable-path "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" open about:blank
node mobile-profile-driver.mjs "$($A get cdp-url)" <new-out>.json
node mobile-netcheck-driver.mjs "$($A get cdp-url)" x.json    # bandwidth check
$A close
```

Browser Chrome/159.0.8154.113 (system, headless), Node 26 (built-in WebSocket, CDP). Write to a new output file each time.

Per load, in this order (`mobile-profile-driver.mjs`):
- new browser context (no cache, storage or consent choice)
- `Performance.enable {timeDomain:"timeTicks"}`
- `Fetch.enable` for analytics hosts and for XHR/Fetch/Ping/Other; analytics hosts and non-GET/HEAD requests to the site are failed
- `Emulation.setDeviceMetricsOverride {width:390,height:844,deviceScaleFactor:2,mobile:true}`, touch emulation on
- `Network.setCacheDisabled true`; `Network.emulateNetworkConditions {latency:150, downloadThroughput:200000, uploadThroughput:93750}` (bytes/s)
- `Emulation.setCPUThrottlingRate {rate:4}`
- navigate; settled = load event, app ready, then 5 s with no network activity
- consent banner visible and never clicked

Order: one unrecorded warm-up load of each page, then rounds 1 to 3 over all five pages. A page gets a 4th run when any LCP is more than 20% and 200 ms from its median.

Definitions: ready = first 25 ms poll after DOMContentLoaded where `#root` has children, `#ssr-seo-hold` is absent and a React fiber is attached. Script transfer/decoded = CDP `encodedDataLength`/`dataReceived` for every Script request until settled (includes chunks warmed after load). Script and task time = `Performance.getMetrics` `ScriptDuration`/`TaskDuration`. CLS = largest session window.

## Throttling confirmed
- `innerWidth` 390 in every run.
- CPU: fixed loop 17.4 ms free, 68.3 ms at 4x (3.93); 3.87 after the run.
- Network: entry file (197,371 B on the wire) took 187 ms free and 1,313 ms throttled, about 170,000 B/s after 150 ms latency (`mobile-netcheck.json`). TTFB 188 to 557 ms.

## Conditions that make the page lighter
`navigator.webdriver` is true, so the app sends no analytics and loads no vendor code. The only blocked request was `GET https://i.replit.com/script.js`. No non-GET request was attempted.

## Medians (ms unless noted)
| URL | LCP | FCP | CLS | TTFB | DCL | Ready | Script KB transfer / decoded | Script eval | Total task |
|---|---|---|---|---|---|---|---|---|---|
| `/` | 1508 | 1488 | 0 | 249 | 2677 | 3329 | 313 / 927 | 199 | 974 |
| `/category/players-clients` | 1636 | 1636 | 0 | 235 | 1630 | 3253 | 338 / 991 | 287 | 1184 |
| `/subcategory/adaptive-streaming` | 1588 | 1580 | 0 | 218 | 1562 | 3194 | 338 / 991 | 302 | 1500 |
| `/tag/streaming` | 1136 | 1136 | 0 | 220 | 1017 | 3399 | 310 / 913 | 270 | 1839 |
| `/resource/190152` | 1394 | 1394 | 0 | 361 | 1439 | 2807 | 297 / 882 | 197 | 752 |

LCP element: `/` `h1.home-index-title.mono`; category, subcategory and tag the intro `<p>` ("Players & Clients brings together 493...", "Adaptive Streaming is a focused collection...", "Streaming brings together 114..."); resource the description paragraph (`p.ssr-lead`, except run 2).

## All runs
| URL | Metric | 1 | 2 | 3 | 4 |
|---|---|---|---|---|---|
| `/` | LCP / FCP | 1592 / 1592 | 1312 / 1280 | 1508 / 1488 | |
| | CLS / TTFB / DCL | 0 / 249 / 2677 | 0 / 196 / 2668 | 0 / 557 / 3012 | |
| | ready / eval / task | 3329 / 208 / 974 | 3274 / 183 / 945 | 3646 / 199 / 982 | |
| | script B transfer (decoded 927,147; 48 files) | 313,080 | 313,041 | 313,088 | |
| category | LCP / FCP | 1636 / 1636 | 1464 / 1464 | 1800 / 1800 | |
| | CLS / TTFB / DCL | 0 / 235 / 1630 | 0.001 / 204 / 1338 | 0 / 335 / 1796 | |
| | ready / eval / task | 3253 / 317 / 1423 | 3174 / 285 / 1119 | 3317 / 287 / 1184 | |
| | script B transfer (decoded 991,465; 55 files) | 338,382 | 338,418 | 338,308 | |
| subcategory | LCP / FCP | 1580 / 1580 | 1588 / 1572 | 1628 / 1628 | |
| | CLS / TTFB / DCL | 0 / 209 / 1560 | 0 / 218 / 1562 | 0 / 263 / 1621 | |
| | ready / eval / task | 3194 / 328 / 1579 | 3172 / 302 / 1475 | 3209 / 299 / 1500 | |
| | script B transfer (decoded 991,468; 55 files) | 338,185 | 338,267 | 338,201 | |
| tag | LCP / FCP | 1136 / 1136 | 1192 / 1192 | 1008 / 1008 | |
| | CLS / TTFB / DCL | 0 / 220 / 1017 | 0 / 338 / 1074 | 0 / 188 / 878 | |
| | ready / eval / task | 3399 / 270 / 1841 | 3446 / 271 / 1839 | 3324 / 265 / 1760 | |
| | script B transfer (decoded 913,365; 48 files) | 310,052 | 310,149 | 310,081 | |
| resource | LCP / FCP | 1308 / 1308 | **2872** / 1544 | 1388 / 1388 | 1400 / 1400 |
| | CLS / TTFB / DCL | 0 / 276 / 1358 | 0 / 415 / 1540 | 0 / 362 / 1440 | 0 / 360 / 1439 |
| | ready / eval / task | 2732 / 195 / 789 | 2859 / 199 / 836 | 2820 / 203 / 714 | 2794 / 190 / 621 |
| | script B transfer (decoded 881,557; 42 files) | 297,207 | 297,143 | 296,991 | 297,178 |

## Outlier
Resource run 2: LCP 2872 ms, FCP 1544 ms. The recorded element was the app-rendered `<p>` (size 157,850) instead of the server's `p.ssr-lead` (162,162), so the LCP is the paint at hydration and the server paragraph was never recorded. The cause was not investigated. Kept, with run 4 added. An earlier report (2026-12-04) also saw two LCP clusters on this page.

Raw data: `mobile-runs.json`.
