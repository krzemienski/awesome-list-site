# S15 admin ops (lane s15-admin-ops, ux-admin-ops, 132 rows)
Revision: e3eb1fc06f60623deb85e41c733d5085536e00d2 (checked before each row group). 820/390 are viewport-emulated; touch is NOT emulated. Some clicks use a DOM click fallback (marked DOM). Failures injected via in-page fetch wrapper are marked INJ (client handling PASS, server path simulated).
Resume point: EX-16 offline/live-5xx done; next EX-18 onward, then DB, US, LH, DG, AU.
| ID | 1440 | 820 | 390 | Verdict (rev) | Evidence/observation |
|---|---|---|---|---|---|
| EX-01 | PASS | PASS | PASS | PASS (e3eb1fc0) | "Validation controls" summary toggles open; 820/390 no h-overflow (814/820, 384/390), buttons 44px; e2e-evidence/s15/admin-ops/ex-1440.png, ex-820.png, ex-390.png |
| EX-02 | PASS | PASS | PASS | PASS (e3eb1fc0) | Run Validation opens alertdialog with Cancel + "Run validation"; ex02-dialog-1440.png |
| EX-03 | PASS | PASS | PASS | PASS (e3eb1fc0) | Cancel closes dialog, no request fired (validation-status unchanged); not re-driven at 820/390 | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| EX-04 | PASS | PASS | PASS | PASS at 1440 | Confirm ran: validation-status now awesomeLint valid=true, 16 warnings, "Last validated Nov 2, 2026, 10:27 PM" (stored admin state overwritten once; no catalog rows touched); ex04-after-1440.png (rev e3eb1fc0) | 820/390: confirm dialogs open/cancel and result panels render, no h-overflow; the single scan/validation was driven once at 1440 by rule (not repeated) |
| EX-05 | PASS | PASS | PASS | PASS (e3eb1fc0) | Run Link Check opens "Run link check?" dialog (explains background job, cancellable) | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| EX-06 | PASS | PASS | PASS | PASS (e3eb1fc0) | Cancel closes dialog; link-health/status still job #9 completed | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| EX-09 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED (e3eb1fc0) | CORRECTED: earlier "PASS" Retry was the export-history query, not link-health/status. A forced 500 on link-health/status shows no Retry panel at 820/390 (status only polls while a scan runs). Not reproducible; UNVERIFIED |
| EX-10 | PASS | PASS | PASS | PASS (e3eb1fc0) | "Open Link Health for problem links" -> /admin/linkhealth | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| EX-12 | PASS | PASS | PASS | PASS (e3eb1fc0) | GET /api/admin/export-json 200 at all 3 viewports, toast "JSON export downloaded ... not a restorable database backup", history +1 row; ex12-json-1440.png (DOM click at 820/390) |
| EX-13 | PASS | PASS | PASS | PASS (e3eb1fc0) | GET /api/admin/export-csv 200 at all 3 |
| EX-14 | PASS | PASS | PASS | PASS (e3eb1fc0) | POST /api/admin/export 200 at all 3 (server code: markdown only, audit-logged, no GitHub push: export-link-health.ts:648) |
| EX-15 | PASS | PASS | PASS | PASS (e3eb1fc0) | GET /api/admin/export-opml 200 at all 3 |
| EX-16 | UNVERIFIED | UNVERIFIED | PASS | PASS at 390, INJ (client handling PASS, server path simulated) | 500 on all four: toasts "JSON/CSV/Markdown/OPML Export Failed — The server hit an error. No file was downloaded. Try again in a moment."; buttons re-enabled; ex16-5xx-390.png. True offline not driven (agent-browser has no offline command); 1440/820 not re-driven (rev e3eb1fc0) |
| EX-17 | PASS | PASS | PASS | PASS (e3eb1fc0) | "Export history & validation results" summary toggles (DOM click on summary); expanded shows Export history + Validation Results |
| EX-18 | PASS | PASS | PASS | PASS (e3eb1fc0) | Next -> "Exports 21–40 of 258", Previous -> "1–20 of 258" and Previous disabled on page 1; Next 44px high at 820/390 |
| EX-19 | PASS | PASS | PASS | PASS (e3eb1fc0) | same sequence at all 3 viewports; no h-overflow (814/820, 384/390) |
| EX-20 | PASS | PASS | PASS | PARTIAL: error+Retry PASS (INJ, client handling PASS, server path simulated) | page-2 audit-logs 500 -> "Couldn't load export history ... Retry"; Retry (fetch restored) -> "Exports 21–40 of 258"; populated PASS. Loading, zero-total, empty-page states not reachable on prod data: UNVERIFIED; e2e-evidence/s15/admin-ops/ex20-err-1440.png (rev e3eb1fc0) | 820/390 driven this pass |
| EX-21 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | validation-status was null before my EX-04 run but the UI was not captured then; a result is now stored so the no-result state cannot be re-created without a write (rev e3eb1fc0) |
| EX-22 | PASS | PASS | PASS | PASS (e3eb1fc0) | Validation Results: "PASSED", "3827 resources, 9 categories", "Warnings (16)" | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| EX-23 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | stored result has errors: [] so no "Errors (N)" control renders (rev e3eb1fc0) |
| EX-24 | PASS | PASS | PASS | PASS (e3eb1fc0) | Warnings (16) toggles aria-expanded false->open, shows "url-https 14" group with line list; ex24-warnings-1440.png | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| EX-25 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | needs write on real data: creates a real production backup containing personal data (not a QA row) (rev e3eb1fc0) |
| EX-26 | PASS | PASS | PASS | PARTIAL (e3eb1fc0) | /api/admin/database-backups -> storageConfigured true, backups [] -> "No production backups yet."; loading/error/unconfigured/populated not reachable (cached query): UNVERIFIED | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| EX-27 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | no backup exists so no "Show contents" toggle renders (rev e3eb1fc0) |
| DB-01 | PASS | PASS | PASS | PASS at populated (e3eb1fc0) | TABLES 41, ROWS 99,065, DISK 74 MB, MIGRATIONS 34 "0 pending" match /api/admin/stats (tables 41, totalRows 99065, 34/34); loading state not captured; db-1440.png, db-820.png, db-390.png |
| DB-02 | PASS | PASS | PASS | PASS (e3eb1fc0) | "Database seeding" summary toggles (DOM click) |
| DB-03 | PASS | PASS | PASS | PASS (e3eb1fc0) | "Seed the database?" alertdialog, 44px buttons; db03-1440.png |
| DB-04 | PASS | PASS | PASS | PASS (e3eb1fc0) | Cancel closes; stats totalRows unchanged 99,065 |
| DB-05 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | needs write on real data (seed on prod; owner rule: no reseed) (rev e3eb1fc0) |
| DB-06 | PASS | PASS | PASS | PASS (e3eb1fc0) | "Clear all data and re-seed?" dialog opens with "Type RESEED to confirm" textbox, confirm disabled |
| DB-07 | PASS | PASS | PASS | PASS (e3eb1fc0) | "wrong" -> disabled, "reseed" -> disabled, "RESEED" -> enabled (all 3 viewports); db07-reseed-1440.png. Not confirmed |
| DB-08 | PASS | PASS | PASS | PASS (e3eb1fc0) | Cancel closes dialog, no request, row counts unchanged |
| DB-09 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | reseed is forbidden on prod (owner rule) (rev e3eb1fc0) |
| DB-10 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | non-production only; requires a seed write (rev e3eb1fc0) |
| DB-11 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | non-production only (rev e3eb1fc0) |
| DB-12 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | non-production only (rev e3eb1fc0) |
| DB-13 | PASS | PASS | PASS | PASS (e3eb1fc0) | "6 key tables of 41": resources 4,024 / categories 9 / subcategories 99 / users 139 / resource_audit_log 18,077 / enrichment_jobs 35 with size + newest-row columns; scrollable region, no page h-overflow (384/390) |
| DB-14 | PASS | UNVERIFIED | UNVERIFIED | PARTIAL (e3eb1fc0; deploy to 22c3b78d touched sign-in only) | route --abort on /api/admin/stats* -> "Couldn't load the admin dashboard Could not reach the server." + Retry; Retry restores TABLES 41; db14-err-1440.png. Client handling PASS (server path simulated). Missing-stats/empty tableStats shape not driven (route --body is ignored by this agent-browser build). 1440 only for this injected state; 820/390 of the same code path not repeated |
| US-01 | PASS | PASS | PASS | PASS (e3eb1fc0) | /admin/users loads "Users (139)", 20 rows, "Page 1 of 7", matches /api/admin/users?page=1&limit=20 (total 139); us-1440.png |
| US-02 | PASS | UNVERIFIED | UNVERIFIED | PARTIAL (e3eb1fc0; deploy to 22c3b78d touched sign-in only) | route --abort users* -> "Couldn't load users Could not reach the server." + Retry -> Users (139); us02-err-1440.png. Client handling PASS (server path simulated). 1440 only for this injected state; 820/390 of the same code path not repeated |
| US-03 | PASS | UNVERIFIED | UNVERIFIED | PARTIAL (e3eb1fc0; deploy to 22c3b78d touched sign-in only) | fetch-wrapper {users:[],total:0} on search -> "Users (0) ... No users match". Client handling PASS (server path simulated). 1440 only for this injected state; 820/390 of the same code path not repeated | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| US-04 | PASS | PASS | PASS | PASS (e3eb1fc0) | rows show masked email (h•••@clickpop.ai), role badge, joined date |
| US-05 | PASS | PASS | PASS | PASS (e3eb1fc0) | "Row actions" -> "Hide row actions" aria-expanded true; Edit/Delete/Reveal controls appear; us-actions-1440.png |
| US-06 | PASS | PASS | PASS | PASS (e3eb1fc0) | search "viet" -> "Users (1)" (also 390 via fill) |
| US-07 | PASS | PASS | PASS | PASS (e3eb1fc0) | "Clear user search" -> back to "Users (139)" | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| US-08 | PASS | PASS | PASS | PASS (e3eb1fc0) | link /api/admin/users/export 44px high; GET 200 text/csv header id,email,firstName,lastName,role,authProvider,createdAt (file not kept; browser download not observable in headless) |
| US-09 | PASS | PASS | PASS | PASS (e3eb1fc0) | "Invite unavailable" button disabled |
| US-10 | PASS | PASS | PASS | PASS (e3eb1fc0) | Name sort toggles asc/desc, rows reorder (+qa5plus... / Wranker Seo...) |
| US-11 | PASS | PASS | PASS | PASS (e3eb1fc0) | Email sort asc/desc, aria-sort set |
| US-12 | PASS | PASS | PASS | PASS (e3eb1fc0) | Role sort ADMIN-first asc, USER-first desc |
| US-13 | PASS | PASS | PASS | PASS (e3eb1fc0) | Joined sort desc (Nov 2, 2026 first) and asc (Nov 18, 2025 first) |
| US-14 | PASS | PASS | PASS | PASS (e3eb1fc0) | "Reveal email for X" -> "Mask email for X", then back to h•••@ masked; no email value kept in evidence |
| US-15 | PASS | PASS | PASS | PASS (e3eb1fc0) | "Edit role for Viet Pham" opens role selector (User selected / Admin); us15-1440.png |
| US-16 | PASS | PASS | PASS | PASS (e3eb1fc0) | Escape closes selector without a dialog or request | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| US-17 | PASS | PASS | PASS | PASS (e3eb1fc0) | choosing Admin opens "Change user role?" ("This will change p•••@gmail.com from user to admin..."); us17-1440.png |
| US-18 | PASS | PASS | PASS | PASS (e3eb1fc0) | Cancel closes, 0 PUT/POST to admin/users, role remains USER; buttons 44px at 390 |
| US-19 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | needs write on real users (role change); no QA user can be created (rev e3eb1fc0) |
| US-20 | PASS | PASS | PASS | PASS (e3eb1fc0) | own row "Admin User" lists only Reveal email, no Edit role and no Delete; other admin rows have both | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| US-21 | PASS | PASS | PASS | PASS (e3eb1fc0) | Delete opens "Delete this user?" with permanent-delete warning; us21-1440.png, us-dialog-390.png |
| US-22 | PASS | PASS | PASS | PASS (e3eb1fc0) | Cancel closes, no DELETE request, user still listed |
| US-23 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | needs write on real users (permanent delete) (rev e3eb1fc0) |
| US-24 | PASS | PASS | PASS | PASS (e3eb1fc0) | Page 1 Previous disabled; 1->2->3->2; ->6->7 Next disabled (1440); 1->2->1 at 820/390 |
| US-25 | N/A | PASS | PASS | PASS (e3eb1fc0), touch not emulated | table region scrollWidth 832 vs clientWidth 712 (820) / 302 (390); scrollLeft to end moves Edit role (44x44) into view, no page h-overflow (814/820, 384/390); programmatic scroll, not a real swipe; us25-820.png, us25-390.png |
| LH-01 | PASS | PASS | PASS | PASS (e3eb1fc0) | /admin/linkhealth loads count tiles, Member reports, Summary, Trends, Recent failures, Problem Links; lh-1440.png, lh25-more-1440.png | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| LH-02 | PASS | UNVERIFIED | UNVERIFIED | PARTIAL (e3eb1fc0; deploy to 22c3b78d touched sign-in only) | route --abort link-health/* -> "Couldn't load scan status, scan history, problem links" + Retry -> Healthy 3,799; lh02-err-1440.png. Client handling PASS (server path simulated). 1440 only for this injected state; 820/390 of the same code path not repeated |
| LH-03 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | scan #9 already completed; no pre-scan state on prod (rev e3eb1fc0) |
| LH-04 | PASS | PASS | PASS | PASS (e3eb1fc0) | Healthy 3,799 / Redirect 0 / Broken 20 / Timeout 0 / Suspect 7, "Counts are from scan #9", Health 99.2%, matches /api/admin/link-health/status | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| LH-13 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | no no-result state on prod (rev e3eb1fc0) |
| LH-15 | PASS | PASS | PASS | PASS (e3eb1fc0) | Member reports select "Open" (default); 0 open, "No open reports."; API {"reports":[],"openCount":0} | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |

| EX-07 | PASS | PASS | PASS | PASS at 1440 | ONE scan run with lead approval: baseline #9 completed 3,826 links; confirm "Run link check" -> job #10 processing, panel "Link check #10 RUNNING"; ex07-running-1440.png (rev e3eb1fc0) | 820/390: confirm dialogs open/cancel and result panels render, no h-overflow; the single scan/validation was driven once at 1440 by rule (not repeated) |
| EX-08 | PASS | PASS | PASS | PARTIAL: running + cancelled + completed(#9) seen | RUNNING shows "100 of 3,827 links checked" live (polled to 260); CANCELLED "Cancelled Nov 2, 2026, 10:41 PM: Cancelled by administrator"; failed state not seen (rev e3eb1fc0) | 820/390: confirm dialogs open/cancel and result panels render, no h-overflow; the single scan/validation was driven once at 1440 by rule (not repeated) |
| EX-11 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | Export-panel "Cancel link check" button present but cancel was driven from Link Health tab (LH-11) (rev e3eb1fc0) |
| LH-05 | PASS | PASS | PASS | PASS (e3eb1fc0) | "Run scan again" opens "Run link health check?" Cancel/Run check; Run full check present | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| LH-06 | PASS | PASS | PASS | PASS (e3eb1fc0) | Cancel closes, no new job (status still #10 cancelled) | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| LH-07 | PASS | PASS | PASS | PASS (e3eb1fc0) | via Export-tab confirm (EX-07); job #10 created. Only scan this pass (rev e3eb1fc0) | 820/390 driven this pass |
| LH-08 | PASS | PASS | PASS | PASS (e3eb1fc0) | live progress 190/220 of 3,827 at 820/390, "Cancel running scan" 44px, no h-overflow (814/820, 384/390); lh08-running-*.png |
| LH-09 | PASS | PASS | PASS | PASS (e3eb1fc0) | "Cancel the running scan?" dialog, buttons 44px |
| LH-10 | PASS | PASS | PASS | PASS (e3eb1fc0) | Keep scanning closes dialog; job stays processing (checked 140->260) |
| LH-11 | PASS | PASS | PASS | PASS (e3eb1fc0) | Cancel scan -> curl job #10 status "cancelled", errorMessage "Cancelled by administrator", checked 260/3,827; no second scan; lh11-cancelled-1440.png (rev e3eb1fc0) | 820/390 driven this pass |
| LH-12 | PASS | PASS | PASS | PASS (e3eb1fc0) | "Scan #10 was cancelled at Nov 2, 2026, 10:41 PM: Cancelled by administrator. Counts and problem links below are from the previous completed scan (#9...)" + "Run scan again" | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| LH-14 | PASS | PASS | PASS | PARTIAL (e3eb1fc0) | during running and after cancel counts stay 3,799/0/20/0/7 labelled scan #9; "degraded" status not seen | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| LH-16 | PASS | PASS | PASS | PASS (e3eb1fc0) | Resolved selected -> "No resolved reports." (API reports []) | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| LH-17 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | Dismissed option listed; selection not captured (stale ref); API returns [] (rev e3eb1fc0) |
| LH-18 | PASS | UNVERIFIED | UNVERIFIED | PARTIAL (e3eb1fc0; deploy to 22c3b78d touched sign-in only) | route --abort link-reports* -> "Couldn't load member link reports Could not reach the server." + Retry -> "No open reports". Client handling PASS (server path simulated). 1440 only for this injected state; 820/390 of the same code path not repeated |
| LH-19 | PASS | PASS | PASS | PASS (e3eb1fc0; deploy to 22c3b78d touched sign-in only) | Open/Resolved/Dismissed each show "No <status> reports" (real data, 1440/820/390 for Open+Resolved+Dismissed in earlier script)|
| LH-20 | PASS | PASS | PASS | PASS (e3eb1fc0) | no member reports on prod to open; Recent-failures resource links /resource/<id> and external URLs target=_blank rel="noopener noreferrer" (covers LH-24/30 link behaviour, not clicked) | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| LH-21 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | no open member reports; needs write on real data |
| LH-22 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | no open member reports; needs write on real data |
| LH-23 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | populated only; no-failure/during-scan states not captured (rev e3eb1fc0) |
| LH-24 | PASS | PASS | PASS | PASS (e3eb1fc0) | resource title link /resource/190030, external link _blank noopener noreferrer | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| LH-25 | PASS | PASS | PASS | PASS (e3eb1fc0) | More/Less toggles at all 3; 44px | 820/390 driven this pass |
| LH-26 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | "Run Check Now" present (44px at 820/390); not confirmed: scan quota for this pass is used (rev e3eb1fc0) |
| LH-27 | PASS | PASS | PASS | PASS (e3eb1fc0) | chart width 680 (820), 270 (390), no page h-overflow; tooltip not hovered | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| LH-28 | PASS | PASS | PASS | PASS (e3eb1fc0) | filter options All Issues(27)/Broken Links(20)/Timeouts/Redirects/Suspect (takeover/parked)(7); lh28-1440.png | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| LH-29 | PASS | PASS | PASS | PARTIAL (e3eb1fc0) | filtered-empty: Timeouts -> "No timeout links found."; loading/unavailable not driven; lh29-empty-1440.png | 820/390 driven this pass (dialogs open/cancel, filters, empty states, link attrs, chart 4 lines, no h-overflow) |
| LH-30 | PASS | PASS | PASS | PASS (e3eb1fc0) | tables scroll inside regions (Problem 1037/674 at 820, 1037/264 at 390), page no h-overflow |
| LH-31 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | non-production only (rev e3eb1fc0) |
| LH-32 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | full keyboard/reduced-motion/real-touch sweep not done; touch not emulated (rev e3eb1fc0) |
| DG-01 | PASS | PASS | PASS | PASS (e3eb1fc0) | /admin/digests loads "Digest delivery health": transport Available, queue total 0, oldest None; matches /api/admin/digests/health; no h-overflow (1440, 820, 384/390); dg-1440.png/dg-820.png/dg-390.png |
| DG-02 | PASS | UNVERIFIED | UNVERIFIED | PARTIAL (e3eb1fc0; deploy to 22c3b78d touched sign-in only) | route --abort digests/health* -> "Couldn't load digest delivery health" + Retry -> TRANSPORT Available; dg02-err-1440.png. Client handling PASS (server path simulated). 1440 only for this injected state; 820/390 of the same code path not repeated |
| DG-03 | PASS | PASS | PASS | PASS (e3eb1fc0) | 500 after good snapshot -> "Last good update 10:43:53 PM" + "Couldn't refresh health data. Showing the last successful snapshot ... may be out of date." snapshot kept; dg03-1440.png (rev e3eb1fc0) | 820/390 driven this pass |
| DG-04 | PASS | PASS | PASS | PASS (e3eb1fc0) | Refresh 44px; fires GET /api/admin/digests/health 200; "Updated" time advances; recovers after failure |
| DG-05 | PASS | PASS | PASS | PASS (e3eb1fc0) | transport, queue total, oldest queued, IN APP Sent 1, failure codes section |
| DG-06 | PASS | UNVERIFIED | UNVERIFIED | PARTIAL (e3eb1fc0; deploy to 22c3b78d touched sign-in only) | fetch-wrapper empty queue on Refresh -> "No digest jobs recorded." Client handling PASS (server path simulated). 1440 only for this injected state; 820/390 of the same code path not repeated |
| DG-07 | PASS | PASS | PASS | PASS (e3eb1fc0) | "No recent failure codes recorded." (recentFailureCodes []) |
| AU-01 | PASS | PASS | PASS | PASS (e3eb1fc0) | Audit tab "1-25 of 18,090 entries", 6 columns, matches /api/admin/audit-logs?limit=25&offset=0 (total 18090); au-1440.png, au-820.png |
| AU-02 | PASS | UNVERIFIED | UNVERIFIED | PARTIAL (e3eb1fc0; deploy to 22c3b78d touched sign-in only) | route --abort audit-logs* -> "Couldn't load the audit log" + Retry -> list back; au02-err-1440.png. Client handling PASS (server path simulated). 1440 only for this injected state; 820/390 of the same code path not repeated |
| AU-03 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | empty result not driven (rev e3eb1fc0) |
| AU-04 | PASS | PASS | PASS | PASS (e3eb1fc0) | rows: TX#id, masked actor, action, subject, COMPLETED chip, relative time |
| AU-05 | PASS | PASS | PASS | PASS (e3eb1fc0) | Tools -> Hide tools (aria-expanded true) shows Resource ID, Rows to show, Search, Refresh |
| AU-06 | PASS | PASS | PASS | PASS (e3eb1fc0) | id 190563 -> 4 rows, Clear appears; blank restores 25; au06-1440.png (rev e3eb1fc0) | 820/390 driven this pass |
| AU-07 | PASS | PASS | PASS | PASS (e3eb1fc0) | 0, abc, -5, 2147483648 -> aria-invalid true + "Enter a Resource ID between 1 and 2,147,483,647", list unchanged (rev e3eb1fc0) | 820/390 driven this pass |
| AU-08 | PASS | PASS | PASS | PASS (e3eb1fc0) | 25/50/100/200 rows apply (1-50, 1-100, 1-200 of 18,090) (rev e3eb1fc0) | 820/390 driven this pass |
| AU-09 | PASS | PASS | PASS | PASS (e3eb1fc0) | Search button applies filter; Enter not separately driven (rev e3eb1fc0) | 820/390 driven this pass |
| AU-10 | PASS | PASS | PASS | PASS (e3eb1fc0) | Clear removes filter, Clear gone (rev e3eb1fc0) | 820/390 driven this pass |
| AU-11 | PASS | PASS | PASS | PASS (e3eb1fc0) | Refresh keeps list (total grows as other lanes write) (rev e3eb1fc0) | 820/390 driven this pass |
| AU-12 | PASS | PASS | PASS | PASS (e3eb1fc0) | Previous returns to 1-25; disabled on page 1 |
| AU-13 | PASS | PASS | PASS | PASS (e3eb1fc0) | Next -> 26-50 (offset=25 request), 44px. Tool note: agent-browser ref click on Next did nothing, DOM click works; not treated as a site bug |
| AU-14 | PASS | PASS | PASS | PASS (e3eb1fc0) | row click opens "Audit entry #N" with Performed by, Notes, Changes JSON; Enter/Space not driven; au14-1440.png |
| AU-15 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | ID-cell button present in snapshot; not activated separately (rev e3eb1fc0) |
| AU-16 | PASS | PASS | PASS | PASS (e3eb1fc0) | Escape closes; X not separately driven |
| AU-17 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | only COMPLETED chips seen (rev e3eb1fc0) |
| AU-18 | PASS | PASS | PASS | PASS (e3eb1fc0) | Contact submissions "1 message", row QA 698 with masked reply-to; API total 1 |
| AU-19 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | 404 state not reachable on prod (rev e3eb1fc0) |
| AU-20 | PASS | UNVERIFIED | UNVERIFIED | PARTIAL (e3eb1fc0; deploy to 22c3b78d touched sign-in only) | route --abort contact-submissions* -> audit-log error panel Retry restores; contact inbox error copy itself not isolated. Client handling PASS (server path simulated). 1440 only for this injected state; 820/390 of the same code path not repeated |
| AU-21 | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | empty inbox not reachable (rev e3eb1fc0) |
| AU-22 | PASS | PASS | PASS | PASS (e3eb1fc0) | populated inbox shows name, masked reply-to, subject, received; au13-1440.png |
| AU-23 | PASS | PASS | PASS | PARTIAL | "1-1 of 1 submissions", Previous and Next disabled; middle pages not testable (rev e3eb1fc0) | 820/390 driven this pass |
| AU-24 | PASS | PASS | PASS | PASS (e3eb1fc0) | row click opens Contact submission dialog; Enter/Space not driven; au24-1440.png |
| AU-25 | PASS | PASS | PASS | PASS (e3eb1fc0) | Reveal reply-to email -> Mask reply-to email, mailto anchor appears/disappears (rev e3eb1fc0) | 820/390 driven this pass |
| AU-26 | PASS | PASS | PASS | PARTIAL | revealed state renders a mailto: anchor; not clicked (rev e3eb1fc0) | 820/390 driven this pass |
| AU-27 | PASS | PASS | PASS | PASS (e3eb1fc0) | Escape closes dialog; X not separately driven (rev e3eb1fc0) | 820/390 driven this pass |
