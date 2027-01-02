# Lane D results
| id | grade | cause | PR | head | evidence | live check |
|---|---|---|---|---|---|---|
| 2 | FIXED locally | guard lets arrays through; handlers cast as string | #621 | a4991fa55 | 2-3-before-local.txt, 2-journeys-before-seeded.txt, 2-after-prodbuild.txt | four repeated requests answer 400 (no sign-in) |
| 3 | FIXED locally | strict route schema used as guard, no control-char check | #622 (stacked on #621) | d27164425 | 2-3-before-local.txt, 3-after-prodbuild.txt | kinds/counts?category=%00 answers 400 |
| D-3 | FIXED locally | not-found page reported its own 410 as a dead link | #623 | addfdca6f | D-3-before*.{png,txt}, D-3-after* | removed id sends no dead-link request |
| H6 | FIXED locally (a and b) | browser pass dropped finalUrl; raw string URL compare | #626 | 2b4f91069 | H6-before.txt, H6-after.txt (real scan) | admin: next scan's redirect list |
| E13 | NOT REPRODUCED (no fix) | logs exist only in Replit object storage (logSinkStorage.ts:83), so the running app cannot be driven locally; production never repeated a cursor in 84 requests | - | - | phase1/D findings E-13 | - |
| H17 | FIXED locally | catch path added a second row; unguarded status write | #629 | 3bca2ff21 | H17-before-2.txt, H17-after.txt | none without a forced fault |
| H14 | FIXED locally | streak reads not retried | #631 | b9777d14b | H14-before.txt, H14-after.txt | next scan completes |
| E16 | FIXED locally | parser accepted only a dash or colon right after the link; other entries dropped silently | #633 | 42ee3699f | E16-before.txt, E16-after.txt (real import preview) | preview of awesome-rust adds about 2150, not about 1490 |
| H28 | NOT REPRODUCED (no fix) | needs web.archive.org itself to refuse a connection; the running app cannot force that without editing the hosts file | - | - | sheet.md H28 (code reading only) | - |
| D-N3 | FIXED locally | one heavy-work slot shared by GitHub network work and exports/backups | #636 | d2e0a1219 | D-N3-before-3.txt, D-N3-after.txt, D-N3-after-neighbor.txt | export CSV during an import preview downloads |
| D-N2 | NO CHANGE | timeouts are background cache reads; no visitor route failed | - | - | sheet.md | - |
| D-N5 | FIXED locally | placeholder providers published as organizations | #643 | 4f0584b5b | D-N5-*.txt | /resource/190152 has no provider in JSON-LD |
| D-N4 | FIXED locally | rows inserted as unknown; only enrichment read the host | #648 | 5b3261f6c | D-N4-*.txt | provider=unknown drops; /resource/192170 shows GitHub |
| D-N3 (update) | FIXED locally | seeds kept exclusive with GitHub work | #636 | e5e7eef40 | 636-seed-*.txt, 636-rss*.txt | export during import preview downloads |
| E16 (update) | FIXED locally | parenthesised bare URL; unread lines warned | #633 | fd5b78abd | E16-gaps-*.txt | - |
| api 403 | NOT OUR BUG | platform edge refuses on request headers; December cause not established | - | - | api403.md | - |
| T41 | NOT A BUG for new failures | every writer scrubs; no SQL or params in the three endpoints after forced failures; a row stored before #541 was not checked on production | - | - | T41.txt | lead: search live sync-status and sync-history for "params:" |
| D-N6 | NOT A BUG (missing feature) | "chroma key" has no full-text match; the typo scorer compares the whole query as one word and "chromakey" is 3 edits from "chrome", inside its documented limit; #594 and #607 state no rule it breaks | - | - | D-N6-live.txt | idea: treat chroma key and green screen as the same phrase |
| D-N7 | NOT A BUG | queued import and seed share the slot, so they cannot write at once; overlapped requests end like one after the other, or the import is refused | - | - | D-N7.txt | - |
| E3 review queue | NOT REPRODUCED | preview needs a GitHub credential; code still compares updatedAt, so an unrelated edit would likely block Approve | - | - | E3-helper.txt | open item |
| H33 | Low | FIXED: drawer focus ring 52px on a 38px row rhythm (narrow window, mouse) | drawer rows overlap 3px; the painted-row ring rules were scoped to the desktop sidebar | #664 | 523be8d86 | H33-before-drawer.png, H33-after-*.png | live: 700px wide, open the drawer, Tab to a row |
| #633/#636 admin screens | PASS | browser, local build of origin/main: preview of awesome-rust lists "README line 1958" first under Import warnings; JSON export downloaded while a queued import was processing. Backup not clicked: no storage locally | - | 558505a2c | 633-ui-rust-warning-2.png, 636-ui-export-during-import-2.png | - |
| #629 follow-up | KNOWN, no PR | "added 0" and 200 partial need POST /api/admin/import-github to write (the admin screen calls it only as a dry run; Pull uses /api/github/import, which inserts no queue row inside the import) plus a database write refused at that moment; code read, not reproduced | - | - | V/629.md notes 1-2 | - |
| T167 | CLOSED, not driven | a dismissible consent banner can cover whatever sits at the bottom until it is answered | - | - | - | - |
