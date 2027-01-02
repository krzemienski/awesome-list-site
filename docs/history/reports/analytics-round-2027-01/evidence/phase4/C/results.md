| id | grade | cause | PR | head | evidence | live check |
|---|---|---|---|---|---|---|
| E12 | Medium | digest filtered createdAt, not approvedAt | #627 | 77d134144 | E12-before.png, E12-after.png | member digest preview |
| H8 | - | NOT REPRODUCED. 8a: 3 pointer and 3 Enter refusals at 390x667, the browser's own focus() scroll left the refused field and message visible. 8b (phone keyboard) needs a device; simulator Safari not driven | none | - | H8-before-*.png | - |
| C-N1 | Medium | CSV URL column unquoted | #638 | 6f0cfe5f6 | C-N1-before.csv, C-N1-after.csv | parse the live CSV export |
| C-N2 | Medium | PDF lines garbled by non-cp1252 text | #641 | 04aed21ee | C-N2-before.png, C-N2-after.png | PDF export |
| H9c+H9b | Medium | run()'s offline guard: ticket marked tried and never sent; start-over did nothing offline (merged, one guard) | #656 | 110cd38d8 | H9c-before/after.png, H9b-before-2/after-2.png | offline "Use a different email" |
| H9a | Low | form guarded on busy only while a provider redirect is pending | stacked on #656 | 6d1e8cf82 | H9a-before/after.{png,txt} | Slow 3G provider press |
| Field: TypeError floods | - | already fixed: once-per-page-and-type guard, commit e5ae2d9b8 (no PR; direct Replit commit of 2026-12-22, published 2026-12-27 by the commit log). 4 visits, no frame from our bundle; thrower unknown, 0 rejections in 60 s on production /resource/189825 | e5ae2d9b8 | e5ae2d9b8 | Replit Analytics rows (12-09..12-25) | none |
| E11 | Low today (0 real opt-ins), severe at 250 | unbracketed OR lets email opt-ins ignore the page cursor; queue loop never ends | stacked on #627 | db20717ee | E11-before.txt, E11-after.txt | 'Digest cycle finished' log |
| C-N2 follow-up | Low | accented letters, dashes, primes, ≠, flags | #668 | 3e5c4bec4 | C-N2-followup.txt | PDF export |
| Field: /submit crash | - | already fixed by #556; reproduced on 417cffe61, gone on f63ad8934 | #556 | - | submit-crash-old-build-2.png, field-errors.md | none |
| H10 | Low | provider-timeout notice scrolls away from the focused field | #675 | b3ba3850a | H10-before-2.png, H10-after.png | block provider request, type in Email |
| H1 | - | REJECTED per ruling: no code path stores an empty tag list nobody chose (seed 2011/2011 tagged; forms omit or never send []; imports, approvals and enrichment never write []) | none | - | code reading | none |
| H16a+b | Low | closing audit row missing after an ownerless cancel, doubled after reclaim + resume | #678 | d196cbd00 | H15-H16-before.txt, H16-after.txt | one research_finished row on next cancel |
| H11c | Low | REAL in WebKit: toast covers the tapped Share button (focus stays on main). Only a real iPhone shows toolbar/safe-area positions | #679 | 81ce6ae56 | H11c-touch.png, H11c-after-touch.png | Safari, Share near bottom |
| H15 | Low | REAL: cancelled run's finishing phase has trigger run_error (researchService finishing phases.enter). OPEN: nothing shows the trigger | none | - | H15-H16-before.txt | none |
| H20 | Low | REAL: signed in, /contributions?q=x#timeline-heading becomes ?find=... without the hash (url-filter-state.ts:37-38). OPEN: no link produces that address | none | - | agent-browser location eval | none |
| H11a | Low | REAL, no practical harm: a failed slow removal replaces the focused toast, focus goes to body, the next Tab lands on the new toast. OPEN; a tried fix moved focus away from the new message | none | - | Playwright run, real focus | none |
| H11b | - | NOT REPRODUCED: no page has a removed opener beside only a disabled select/textarea or a summary (summary uses: Contributions details, admin tabs) | none | - | code search | none |
