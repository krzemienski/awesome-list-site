# Documentation text for #682

The docs/ANALYTICS.md text is committed on perf/r27-first-load-deferred (c851c4456, branch head 0e26a9a84), reworded from the draft below. Only the report rows remain, for when it ships.

## docs/ANALYTICS.md, `performance` row: append to the third column

The library is fetched after the first load, so a visit in which its file never arrives sends no figures. The observers read what the browser kept from before the file arrived, but for clicks and key presses the browser keeps only the first one and those of 104 ms or more. A later interaction of 40 to 103 ms made before the file arrives is therefore not counted in `inp`, and the visit records the next longest one it has (8 to 16 ms in local runs with a 90 ms click after a fast one). Interactions of 300 ms were recorded right. Leaving early loses no more than before: on local slow-network runs, the loads with a painted but unsent LCP were the same with and without the change (Chrome, 10 loads per case; WebKit and Firefox, 5 to 10). A visitor who declines before the file arrives sends none.

## Report section 7, "Events whose meaning changes", two rows

| `performance`, `inp` | #682, if it ships | A click or key press of 40 to 103 ms made before the speed library arrives is lost unless it is the first one, so some visits record a lower value. Values of 104 ms and up are unchanged, so the count of slow interactions (over 200 ms) is not affected |
| `performance`, all five | #682, if it ships | A visit in which the library file never arrives sends none, and one declined before it arrives sends none (before: FCP and TTFB had already gone to Replit). In Safari and Firefox a page hidden before the file arrives sends no FCP or LCP; timed leaves at 1, 2 and 4 s in local runs showed no difference |

## Why (checked)

- web-vitals 6.2.3 (`node_modules/web-vitals/src/onINP.ts:47,181-184`) observes `event` and `first-input` with `buffered: true` and `durationThreshold: 40`. The 40 ms is the library's own and is not the cause.
- The cause is the browser: Event Timing buffers only entries of 104 ms or more, and `durationThreshold` does not change which past entries are buffered; `first-input` is always buffered (https://w3c.github.io/event-timing/, section 2 and its note).
- Measured: `682-inp-{chromium,webkit,firefox}.json`, 3 loads per case per side.
