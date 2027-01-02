# Closing measurements: how to repeat them (signed out, GET only)

Both run outside the repo and the sandbox. Write to new output names each time.

## First-load JavaScript

    node closing-initial-js-run2.mjs > closing-initial-js-<n>.txt

1. GET `https://awesome.video/`. The entry is injected by an inline script (`s.src="/assets/index-*.js"`), so there is no `<script type="module" src>` tag to read.
2. GET the entry, then every file it imports statically (`from"./x.js"`, `import"./x.js"`), recursively. `import("./x.js")` is lazy and excluded. The Home page chunks that the HTML only preloads are excluded too.
3. Compress each file on its own (gzip -9, brotli quality 11) and sum. These are not the bytes on the wire.

`closing-initial-js.txt` (no `-run2`) is my first attempt: it failed on the missing script tag and holds no totals. `closing-initial-js.mjs` is the corrected script.

| revision | raw | gzip | brotli |
|---|---|---|---|
| 68bf81287 (before this round) | 620,549 | 203,177 | 171,276 |
| 2ded1ee24 (2027-01-02T08:23Z) | 620,623 | 203,226 | 171,346 |

## Mobile profile

    A=(agent-browser --session <own>)
    $A --executable-path "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --proxy http://127.0.0.1:9 --proxy-bypass 'awesome.video,.awesome.video' open about:blank
    node closing-mobile-profile-driver-run2.mjs "$($A get cdp-url)" <new>.json
    $A close

The driver is `phase1/B/mobile-profile-driver.mjs` with the same throttling and one warm-up load per page, changed in three ways: one recorded run per page, two extra runs of `/resource/190152` (its LCP has two clusters), and `awesome-audit` in the user agent. Record `/api/version` before and after, and `uptime`: script and task times depend on what else the machine is doing.

## Today against the baseline (revision 2ded1ee24, `closing-mobile-runs-run2.json`)

| page | LCP ms, baseline → today | script eval ms | total task ms |
|---|---|---|---|
| `/` | 1508 → 1368 | 199 → 247 | 974 → 1285 |
| category | 1636 → 1528 | 287 → 374 | 1184 → 1617 |
| subcategory | 1588 → 1632 | 302 → 346 | 1500 → 1733 |
| tag | 1136 → 1100 | 270 → 334 | 1839 → 1944 |
| resource | 1394 → 1276, 2904, 1304 | 197 → 232–248 | 752 → 1020–1143 |

The 2.9 s resource load is the same second cluster as baseline run 2 (2872 ms). Script transfer is within 0.2% of the baseline on every page.
