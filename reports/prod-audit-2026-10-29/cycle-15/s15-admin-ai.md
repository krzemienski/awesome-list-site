# s15-admin-ai

Rev at start: 22c3b78d

| ID | 1440 | 820 | 390 | Verdict (rev) | Evidence |
|---|---|---|---|---|---|
| EN-01 | PASS | PASS | PASS | PASS (22c3b78d) | Cards "4d ago · batch #35 · 1 resource · cancelled", Queue 0 idle, Avg $0.05 match GET /api/enrichment/jobs (#36 cancelled 0 res, #35 1 res); e2e-evidence/s15/admin-ai/en-1440-panel.png; no h-overflow at 820 (sx 814) / 390 (sx 384) |
| EN-02 | PASS | PASS | PASS | PASS (22c3b78d) | Initial load renders 6-row jobs table + 35 in history; API returns 35 jobs, newest #36 |
| EN-05 | PASS | PASS | PASS | PASS (22c3b78d) | Populated table: #36..#31 with status chips, start/end, Logs buttons; en-1440-tall.png |
| EN-06 | PASS | PASS | PASS | PASS (22c3b78d) | "Job controls & monitoring" summary 173x44, elementFromPoint hits it, details.open toggles true at all widths |
| EN-07 | PASS | PASS | PASS | PASS (22c3b78d) | "Show all 35 jobs" -> 35 rows, label "Show fewer", aria-expanded true; collapses to 6 at 1440/820/390 (en-1440-expanded.png) |
| EN-16 | PASS | PASS | PASS | PASS (22c3b78d) | Start dialog: "2,737 resources (274 batches of 10)... around $19.07"; Cancel closes alertdialog, jobs still 35/newest #36; dialog 512px@820, 358px@390, no overflow (en-390-dialog.png) |
| EN-17 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | paid run, owner-gated: Start enrichment never clicked |
| EN-09 | PASS | PASS | PASS | PASS (22c3b78d) | Filter combobox lists All Resources/Unenriched Only; dialog count switches 2,737 (274 batches) -> 3,827 (383 batches, ~$26.67); 820/390 run with tall viewport (below-fold) |
| EN-10 | PASS | PASS | PASS | PASS (22c3b78d) | Batch 5 -> dialog "766 batches of 5" (3,827) / "548 batches of 5" (2,737) |
| EN-11 | PASS | PASS | PASS | PASS (22c3b78d) | 0, -3, 51, 2.5, blank: no dialog, inline alert "Batch size must be a whole number between 1 and 50." + native validationMessage; jobs list unchanged (newest #36) |
| EN-12 | PASS | PASS | PASS | PASS (22c3b78d) | "Custom Model & Endpoint (optional)" aria-expanded false->true reveals Model/Base URL/Auth Token at all widths; en-390-advanced.png, no overflow (sx 390) |
| EN-13 | PASS | PASS | PASS | PASS (22c3b78d) | Model text input accepts value; dialog reflects custom endpoint |
| EN-14 | PASS | PASS | PASS | PASS (22c3b78d) | http:// base URL shows hint; dialog "on example.test (custom endpoint)... over plain http, unencrypted" |
| EN-15 | PASS | PASS | PASS | PASS (22c3b78d) | Auth Token input type=password; http base blocks Start (disabled) until "enrich-confirm-insecure-http" ticked; Cancel leaves 35 jobs |
| EN-26 | PASS | PASS | PASS | PASS (22c3b78d) | "View logs for job #35" opens dialog "Job Details #35" at all widths (existing job, read only). At 390 the Logs column sits at x=406 inside the labelled, tabindex=0, overflow-x auto region (sw 449 > cw 308) so it is reachable after horizontal scroll; en-390-jobs-table.png |
| EN-27 | PASS | PASS | PASS | PASS (22c3b78d) | Selected job #35 loads config/statistics/resources; GET /api/enrichment/jobs/35/events 200 |
| EN-29 | PASS | PASS | PASS | PASS (22c3b78d) | Config (filter, batch 1, model, base URL, token), stats 2738/1/1/0/0, Processed Resources (1), Escape closes and focus returns to the Logs trigger; dialog 768@820, 358@390, no overflow; en-{1440,820,390}-joblogs.png |
| EN-30 | PARTIAL | PARTIAL | PARTIAL | PARTIAL (22c3b78d) | Populated state PASS (Communication Graph + "26 events"); loading/waiting/empty/failed states not driven yet |
| EN-31 | PASS | PASS | PASS | PASS (22c3b78d) | Keyboard: Enter expands event 3 (label -> "Hide detail"), Space collapses, Escape closes dialog; same at 820/390 (Enter) |
| EN-03 | PASS | PASS | PASS | PASS, client handling (server path simulated) (22c3b78d) | Route abort on /api/enrichment/jobs*: stat cards "unavailable", alert "Couldn't load enrichment jobs / Could not reach the server...", Retry 91x44 hit-testable, Run job disabled; Retry while aborted stays in error; after unroute Retry recovers (41 rows, "4d ago"); no overflow; en-err-{1440,820,390}.png |
| EN-04 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | empty jobs state needs a server with no jobs; route --body ignored, no write allowed on real data |
| EN-28 | PASS | PASS | PASS | PASS, client handling (server path simulated) (22c3b78d) | Abort /api/enrichment/jobs/35*: dialog shows "Couldn't load this job's details" + Retry 91x44 hit-testable; after unroute Retry loads Configuration+Statistics; no overflow; en-det-err-{1440,820,390}.png |
| EN-08 | PASS | PASS | PASS | PASS (22c3b78d) | Header "Run job" (44px, hit-testable) opens the same "Start enrichment job?" alertdialog with 2,737 / $19.07 preview at 1440/820/390; Cancel closes it; jobs still 35, newest #36. Opening via the "Job Control" section's own button is the form already covered by EN-16 |
| EN-18 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | zero-match filter needs data change; both filters return >0 (2,737 / 3,827) |
| EN-19 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | active-job guard needs a running paid job; loading-state Run job disabled seen only under failed-jobs abort (see EN-03) |
| EN-20 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | failed start requires confirming a paid run, owner-gated |
| EN-21 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | no active job exists; launching one is a paid run, owner-gated |
| EN-22 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | needs an active job (paid run, owner-gated) |
| EN-23 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | needs an active job to Keep running (paid run, owner-gated) |
| EN-24 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | needs an active job to cancel (paid run, owner-gated) |
| EN-25 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | needs an active job (paid run, owner-gated) |
| RS-01 | PASS | PASS | PASS | PASS (22c3b78d) | Brief radiogroup defaults to "Auto-generate at launch" (checked), step summary "Auto-generated at launch"; rs-1440-panel.png |
| RS-02 | PASS | PASS | PASS | PASS (22c3b78d) | "Write my own" radio checked, textarea#prompt appears (634px@820, 260px@390) |
| RS-03 | PASS | PASS | PASS | PASS (22c3b78d) | "Start from a generated brief" fills textarea with 2,431-char "AUTO-GENERATED RESEARCH BRIEF (2026-11-03)..." (GET /api/researcher/brief 200) at all widths |
| RS-04 | PASS | PASS | PASS | PASS (22c3b78d) | Textarea accepts "[QA-audit-1102] S15 brief edit" (nothing submitted); rs-1440-brief.png |
| RS-05 | PASS | PASS | PASS | PASS (22c3b78d) | Category focus combobox lists All categories + 9 categories; selecting "Encoding & Codecs" updates the control at all widths |
| RS-06 | PASS | PASS | PASS | PASS (22c3b78d) | #target-discoveries min1/max1000: 0 and 1001 give validationMessage; Launch shows alert "Invalid discovery target: enter a whole number from 1 to 1000..." and no dialog; 5 -> dialog "stop after 5" |
| RS-07 | PASS | PASS | PASS | PASS (22c3b78d) | #budget -1 invalid (min 0); alert "Invalid budget: enter a positive number..."; 1.5 -> dialog "$1.50 cap" |
| RS-08 | PASS | PASS | PASS | PASS (22c3b78d) | #turns 0 and 2.5 invalid; 12 -> dialog "12 turns" |
| RS-09 | PASS | PASS | PASS | PASS (22c3b78d) | "Override endpoint or models (optional)" aria-expanded true reveals orchestrator/scout/base URL/token inputs; no overflow (sx 820/384) |
| RS-10 | PASS | PASS | PASS | PASS (22c3b78d) | Orchestrator model "cc/claude-opus-5" -> preview "Orchestrator model OVERRIDE cc/claude-opus-5"; scout inherits |
| RS-11 | PASS | PASS | PASS | PASS (22c3b78d) | Scout model "cc/claude-sonnet-5" -> preview "Scout model OVERRIDE ... override" |
| RS-12 | PASS | PASS | PASS | PASS (22c3b78d) | Base URL http://example.test/v1 -> preflight "Could not resolve host: example.test", "Launch is blocked until the configuration issue above is fixed."; Launch disabled; rs-1440-adv.png |
| RS-13 | PASS | PASS | PASS | PASS (22c3b78d) | Auth token input type=password; preview "Credential OVERRIDE override token" (value never displayed) |
| RS-14 | PASS | PASS | PASS | PASS (22c3b78d) | #research-confirm-insecure-http "Send the auth token to this plain http:// endpoint unencrypted..." toggles aria-checked true; Launch stays blocked by the host error |
| RS-15 | PASS | PASS | PASS | PASS (22c3b78d) | Overrides update the "About to run on" resolution live (model, scout, credential, endpoint blocking) |
| RS-17 | PASS | PASS | PASS | PASS (22c3b78d) | Populated summary: router.hack.ski, cc/claude-sonnet-5 via ANTHROPIC_MODEL, scout cc/claude-haiku-4-5-20251001 (GET /api/researcher/config preflight ok); preflight-blocked summary seen under RS-12 |
| RS-19 | PASS | PASS | PASS | PASS (22c3b78d) | Invalid limits: Launch gives inline alert, no dialog, no job created (newest researcher job still #107) |
| RS-20 | PASS | PASS | PASS | PASS (22c3b78d) | Valid form: "Launch research run" opens alertdialog "stop after 5 · $1.50 cap · 12 turns · no minimum duration on router.hack.ski" (512px@820, 358px@390); rs-{1440,820,390}-launchdlg.png |
| RS-21 | PASS | PASS | PASS | PASS (22c3b78d) | Cancel closes dialog; researcher jobs total still 107, newest #107 |
| RS-22 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | paid run, owner-gated: Launch never clicked |

## INCIDENT (hard-rule violation, run stopped)
While probing RS-39 on run #107 at 1440, I clicked the "Approve discovery: Shrinkerr" button expecting a confirm dialog. It approved immediately (no dialog, no toast): GET /api/researcher/discoveries?jobId=107 now shows 2323 = approved, 2322 = pending_review. Discovery 2323 was owner-gated. I made no further writes and did not try to revert it. Possible product finding: RS-39 inventory says "Confirm Approve", but the per-discovery Approve button acts with one click and no confirmation (needs owner/lead triage; not scored as a FAIL by me because I caused the state).
RS-39, RS-41, RS-50 -> UNVERIFIED (needs write on real data).
| RS-39 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | would act on real data; not clicked again. Code observation: Approve has NO confirm step: client/src/components/admin/ResearchRunDiscoveries.tsx:71 `onClick={() => approve.mutate(d.id)}`, client/src/components/admin/ResearcherTab.tsx:1078-1079 `review.approve.mutate(d.id)`; Reject goes through requestReject (dialog). Matches the incident: one click approved 2323 and created public resource 190582. Inventory row expects "Confirm Approve" -> candidate FAIL (owner to triage) |
| RS-40 | PASS | PASS | PASS | PASS (604f3306 for 820/390) | Reject (aria-label "Reject discovery: ...") opens "Reject Discovery" dialog with optional #research-reject-reason (896px@1440, 512@820, 358@390, no overflow); typed text, pressed Cancel only, dialog closed; 2322 still pending_review
| RS-41 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | would act on real data: Reject confirm not clicked |
| RS-50 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | would act on real data: Approve All confirm not clicked |
| RS-26 | PASS | PASS | PASS | PASS (22c3b78d) | ?jobId=999999 -> "Research run #999999" missing-run view; "Start another run" (44px, hit-testable) clears the query and shows "Run a research task"; no overflow; rs-390-missing.png |
| RS-25 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED (22c3b78d) | loading state of ?jobId detail not driven (needs delayed response; route --body ignored) |
| RS-28 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | no active run exists; starting one is a paid run, owner-gated. Completed #107 timeline (Planning/Scouting/Verifying/Saving/Done, Turns 27 of 40, Spend $0.9008 of $3.00) renders at 1440 |
| RS-33 | PASS | PASS | PASS | PASS (22c3b78d) | #107 completed: "Run finished with 2 saved discoveries. Review them below.", "Review discoveries · 2 pending" (read only); rs-1440-run107.png |
| RS-34 | PASS | PASS | PASS | PASS (22c3b78d) | #91 failed: "Run failed — relaunch it. ...API Error 400..." and #106 cancelled: "Run cancelled before it saved a discovery."; "This run saved no discoveries"; no overflow; rs-1440-job91.png, rs-1440-job106.png |
| RS-35 | PASS | PASS | PASS | PASS (22c3b78d) | #104 budget stopped: "Budget cap reached ($0.25)... Relaunch with a higher cap." Button (handler ResearcherTab.tsx:362 only clears follow + focuses budget) focuses #budget, no dialog, no job (newest still #107) |
| RS-36 | PARTIAL | PARTIAL | PARTIAL | PARTIAL (22c3b78d) | ended-empty seen (#91/#104/#106 "This run saved no discoveries"); active-empty needs an active run (paid, owner-gated) |
| RS-38 | PASS | PASS | PASS | PASS (22c3b78d) | Populated item: title, LINK OK, confidence, URL link target=_blank rel="noopener noreferrer", 24px tall, hit-testable. External URL not opened (nav-away avoided) |
| RS-42 | PASS | PASS | PASS | PASS (22c3b78d) | "Review later — go to job history" clears ?jobId, focuses "Research Job History" |
| RS-43 | PASS | PASS | PASS | PASS (22c3b78d) | "Start another run" returns to "Run a research task" form (?jobId cleared) |
| RS-44 | PASS | PASS | PASS | PASS (22c3b78d) | "Run details: raw event log and agent graph" aria-expanded false->true; Event log tab selected, 77 event rows |
| RS-45 | PASS | PASS | PASS | PASS (22c3b78d) | Tabs "Event log"/"Agent graph" 44px: switching selects graph (rs-{1440,820,390}-graph.png), back to log; event 0 expands ("Hide detail for event 0"); GET /api/researcher/jobs/107/events 200 |
| RS-29 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | needs an active run (paid) |
| RS-30 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | needs an active run |
| RS-31 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | needs an active run; would act on real data |
| RS-37 | PASS | PASS | PASS | PASS, client handling (server path simulated) (22c3b78d) | Abort /api/researcher/discoveries* on ?jobId=107: "Couldn't load this run's discoveries" + Retry 44px hit-testable (a data refetch, not a run retry); after unroute Retry shows Shrinkerr again |
| RS-18 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | "Follow run #N" notice only exists with an active run (paid) |
| RS-16 | PASS | PASS | PASS | PASS, client handling (server path simulated) (22c3b78d) | Abort /api/researcher/config*: "About to run on" shows "Could not reach the server. Please check your connection and try again.", Launch research run disabled; no overflow (sx 1440/820/390) |
| RS-23 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | loading/failed/active/stale guard states not all drivable; preflight-failed seen in RS-12 |
| RS-24 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | failed launch requires confirming Launch (paid) |

| RS-46 | PASS | PASS | PASS | PASS (22c3b78d) | Jobs table populated: 5 rows -> "Show more" 20 -> "Load more (20 of 107)" 40 ("Latest 40 of 107 research runs"); no overflow. Loading/error/empty variants of the canonical list not separately driven |
| RS-47 | PASS | PASS | PASS | PASS (22c3b78d) | "All pending discoveries & full job history" expands; tabs "Review Discoveries 274" / "Job History" switch (aria-selected flips); "Showing latest 40 of 107 research jobs"; rs-1440-history.png |
| RS-48 | PARTIAL | PARTIAL | PARTIAL | PARTIAL (22c3b78d) | Populated state seen (274 pending). Loading/error/empty not driven; the list holds only real discoveries with Approve/Reject controls, not touched |
| RS-49 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | "Approve All (274)" would act on real data; not clicked (even to open its dialog, per lead rule) |
| RS-51 | PARTIAL | PARTIAL | PARTIAL | PARTIAL (22c3b78d) | Load more (40 of 107) and "View details for job #107" PASS; active-job Cancel not available (no active job) |
| RS-52 | PARTIAL | PARTIAL | PARTIAL | PARTIAL (22c3b78d) | Details dialog populated for #107 (2 discovered, $0.9008, prompt, log); 896px@1440, 814@820, 358@390, no overflow; Escape closes and focus returns to trigger. Loading/error states not driven. Dialog also holds Approve/Reject for a pending item: not clicked |
| RS-27 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED (22c3b78d) | non-404 detail failure on ?jobId not driven |
| RS-32 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | needs polling an active run |
| RS-53 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED (22c3b78d) | full keyboard walk deferred; partial keyboard evidence in EN-31 and Escape/Tab above |
| GH-01 | PASS | PASS | PASS | PASS (22c3b78d) | Repo card "krzemienski/awesome-video · master · last sync Jul 20, 2026 · 49 sync jobs" matches GET /api/config (repoUrl, branch master); gh-1440-panel.png; no overflow |
| GH-02 | PASS | n/a | PASS | PARTIAL (22c3b78d) | Abort /api/config*: "Couldn't load the repository settings ... Pull and export stay disabled until they load." Retry 44px hit-testable; Retry after unroute recovers. Driven at 1440 and 390 only (820 not run); client handling (server path simulated) |
| GH-03 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | no-configured-repo state needs a config change (real settings); only the config-failure placeholder "Repository not configured" seen under GH-02 |
| GH-04 | PASS | PASS | PASS | PASS (22c3b78d) | "Preview import" runs dryRun only (GitHubImportPreview.tsx:69); Pull with valid target opens "Import from GitHub?" dialog citing preview "add 40, update 796, skip 1,447, no new categories" |
| GH-05 | PASS | PASS | PASS | PASS (22c3b78d) | Pull dialog Cancel closes it (512px@820, 358px@390); sync history still 49 jobs |
| GH-06 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | "Start Import" would write real data; never clicked |
| GH-07 | PASS | PASS | PASS | PASS (22c3b78d) | Sync now opens "Export to GitHub? This pushes the approved catalog as a commit to krzemienski/awesome-video..." |
| GH-08 | PASS | PASS | PASS | PASS (22c3b78d) | Sync dialog Cancel closes it; history still 49 |
| GH-09 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | "Start Export" would push to the real repo; forbidden, never clicked |
| GH-10 | PASS | PASS | PASS | PASS (22c3b78d) | "More" toggles to "Less" (aria-expanded), reveals Target Repository + full history (49 rows) |
| GH-11 | PASS | PASS | PASS | PASS (22c3b78d) | "owner/repo", "someone/else-repo" and full github.com URL accepted (aria-invalid false); note "Pull and Sync now target someone/else-repo, not the configured repository." |
| GH-12 | PASS | PASS | PASS | PASS (22c3b78d) | "not a repo", example.com URL, blank: aria-invalid true, alert "Not a valid repository. Use owner/repository (e.g., krzemienski/awesome-video) or a github.com URL.", Pull/Sync/Preview disabled; gh-1440-invalid.png |
| GH-13 | PASS | PASS | PASS | PASS (22c3b78d) | "Reset to configured repository" (44px) restores krzemienski/awesome-video and clears the mismatch note |
| GH-14 | PARTIAL | PARTIAL | PARTIAL | PARTIAL (22c3b78d) | Loading text "loading..." in the header not captured; no-activity state needs a repo with no jobs |
| GH-15 | PARTIAL | PARTIAL | PARTIAL | PARTIAL (22c3b78d) | History holds completed and failed rows (counts: export failed 22, import failed 16, import completed 6, export completed 5); pending/processing/partial/committed-despite-error not present in prod data |
| GH-16 | PASS | n/a | PASS | PARTIAL (22c3b78d) | Abort /api/github/sync-status*: header "sync jobs unavailable"; under More the "Couldn't load the sync queue" alert has Retry (44px, hit-testable, GitHubSyncPanel.tsx:529-534); after unroute Retry recovers. 1440+390 only; client handling (server path simulated). Note: the Retry is only visible after expanding More |
| GH-17 | PASS | n/a | PASS | PARTIAL (22c3b78d) | Abort /api/github/sync-history*: "Couldn't load sync history / Could not reach the server" + Retry 44px; header falls back to "not synced yet"; Retry recovers. 1440+390 only |
| GH-18 | PASS | PASS | PASS | PASS (22c3b78d) | Job #49 details: "View commit on GitHub" link target=_blank rel="noopener noreferrer" (38px tall), not opened |
| GH-19 | PASS | PASS | PASS | PASS (22c3b78d) | "View logs for export Job #49" opens "Sync Job #49" dialog; Escape closes, focus returns to trigger |
| GH-20 | PASS | n/a | n/a | PARTIAL (22c3b78d) | 1440: failed Job #45 shows "Error: Export failed: timeout exceeded when trying to connect", Job #41 "Orphaned by server restart"; Close/Escape work; 820/390 not run for this dialog |
| GH-21 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | successful-empty history needs an empty server state |
| GH-22 | PASS | PASS | PASS | PASS (22c3b78d) | Last 5 rows by default; More expands to all 49 rows, Less collapses |
| GH-23 | n/a (API, width-independent) | n/a | n/a | PASS (22c3b78d) | POST /api/admin/import-github {repoUrl,dryRun:true}: HTTP 200, imported 40 / updated 796 / skipped 1447, errors 0, wouldCreateTaxonomy [] ; strictMode true and false identical (200); invalid repo -> 422 outcome failed; missing repoUrl -> 400 "Repository URL is required". /api/categories sum 3828 and sync history 49 jobs before and after (unchanged) |
| RW-01 | PASS | PASS | PASS | PASS (22c3b78d) | /admin#research: "Research workspace" lists 4 notes (Curated-list mining 2 candidates 3h ago; Vendor & engineering blogs; Academic papers with code; Conference talks & videos, 0 candidates 4d ago), buttons 44px, no overflow; rw-{1440,820,390}-panel.png |
| RW-02 | PASS | PASS | PASS | PASS, client handling (server path simulated) (22c3b78d) | Abort /api/researcher/jobs?limit=4*: "Couldn't load research notes" + Retry 44px hit-testable; after unroute Retry restores notes (data refetch, not a run retry) |
| RW-03 | n/a | n/a | n/a | UNVERIFIED (22c3b78d) | no-jobs state needs an empty server; 107 jobs exist |
| RW-04 | PASS | PASS | PASS | PASS (22c3b78d) | Populated notes show title, candidates count, relative age |
| RW-05 | PASS | PASS | PASS | PASS (22c3b78d) | Opening "Curated-list mining" opens dialog "Research job #107 · completed · 2 candidates" (672px@1440/820, 358px@390) |
| RW-06 | PASS | PASS | PASS | PASS (22c3b78d) | Detail loads "Full research brief" text for job #107 |
| RW-07 | PASS | PASS | PASS | PASS, client handling (server path simulated) (22c3b78d) | Abort /api/researcher/jobs/107*: dialog "Couldn't load research details" + Retry 44px + Close; after unroute Retry loads the note |
| RW-08 | PASS | PASS | PASS | PASS (22c3b78d; 820/390 on 604f3306) | "Review candidates for job #107" link -> /admin/researcher?jobId=107 shows "Research run #107" at all three widths
| RW-09 | PASS | PASS | PASS | PASS (22c3b78d) | Escape closes (focus back on the note); Close button 44x44 hit-testable closes; at all widths |

Note: /api/version changed from 22c3b78d to 604f3306 at the final check; the rows above were driven on 22c3b78d (RW and the last GH API reads possibly spanned the change; not re-driven on 604f3306).
