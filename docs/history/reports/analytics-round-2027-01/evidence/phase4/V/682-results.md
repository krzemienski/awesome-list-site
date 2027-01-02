# #682 runs (Lane F). Verdict is the lead's.

Builds: main b83c5fb04 (port 5071) and b83c5fb04 + 2799e65fd (port 5073), dummy VITE_* keys, one local database, every non-localhost request blocked, events read in the browser (Replit tracker and GA dataLayer). Scripts: /tmp/claude/r27-f/q682.
Chrome is real Chrome with CPU x4 and 150 ms / 1.6 Mbps. WebKit and Firefox have no CPU slowdown; their slow network is a local proxy.

## 4. Leaving early, home page (loads that painted an LCP but never sent it)
"hide" is SIMULATED (headless browsers cannot hide a tab). "leave" is a real navigation.

| case | Chrome main / PR (10) | WebKit main / PR | Firefox main / PR (5) |
|---|---|---|---|
| leave 1 s | 10 / 10 | 7 of 7 painted / 4 of 4 painted (10) | 0 of 0 / 1 of 1 painted |
| leave 2 s | 10 / 10 | 10 / 10 (10) | nothing painted |
| leave 4 s | 0 / 0 | 10 / 10 (10) | 0 / 0 |
| hide 1 s | 10 / 10 | 5 / 5 (5) | 5 / 5 |
| hide 2 s | 0 / 0 | 5 / 5 (5) | 5 / 5 |
| hide 4 s | 0 / 0 | 0 / 0 (5) | 0 / 0 |

No duplicates. FCP and TTFB sent counts match between builds in every case. Files: 682-leave-{chromium,webkit}.json, 682-hide5-webkit.json, 682-leave-hide5-firefox.json.

## 1. Speed, Chrome, 5 loads each (median ms, range), 682-speed-chromium.json
| page | LCP main | LCP PR | FCP main | FCP PR |
|---|---|---|---|---|
| / | 1208 (1168-1276) | 1212 (1188-1240) | 1180 | 1180 |
| /category/players-clients | 1044 (924-1068) | 928 (924-1052) | 1044 | 928 |
| /resource/1949 | 924 (892-944) | 912 (912-936) | 920 | 912 |
TTFB 151 on both. Every load: one of each to Replit and one to GA, right page_type.

## 2. CLS (Chrome only; the other engines do not report it), 682-cls-chromium.json
Late banner: 0.1408 sent on both when it shifts before the file arrives (file delayed 6 s), 0.1406 on both when after; 3 loads each. A slow font was not tried.

## 3. INP, 3 loads each, file delayed 9 s on the PR, 682-inp-*.json (Chrome, WebKit, Firefox)
| clicks before the file | main | PR |
|---|---|---|
| one 300 ms | 304 | 304 |
| one 90 ms | 96 | 96 |
| fast, then 90 ms | 88-96 | 8-16 |
| fast, then 300 ms | 304 | 304 |
The 8-16 on the PR happened in 9 of 9 loads. Cause: see 682-doc-text.md.

## 5. Consent, missing file, back (three engines), 682-late-*.json, 682-bfcache-*.json, 682-restore-simulated.json
- No choice, allowed at 8 s, declined at 8 s: same events on both. Refused before the visit: nothing on both, and the PR does not request the file.
- Declined before the file arrived (file delayed 8 s): main had already sent FCP (and TTFB where reported) to Replit; the PR sends nothing.
- File answers 404: one request, no reload, no site_error, no page error, in-app navigation works; the visit sends no vitals (main sends them).
- Back/forward cache: UNVERIFIED. No engine restored the page in either build (18 loads), so both reloaded and sent the same. Lane E read the code and found no duplicate. (A simulated pageshow was tried; the lead does not count it.)

## 6. Page hidden (SIMULATED) after paint and before the file arrived (file delayed 5 s), then closed; 3 loads each; 682-hidden-before-file-then-left.json
Merged head against main. Chrome: fcp, lcp, ttfb, cls on both. WebKit: main fcp+lcp, PR nothing. Firefox: main fcp+ttfb+lcp, PR ttfb. 3 of 3 each.
The timed cases in section 4 (1, 2, 4 s) did not fall in this window, so they show no difference. How often real visits fall in it was not measured.
