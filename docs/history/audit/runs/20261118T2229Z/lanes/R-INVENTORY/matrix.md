# Interaction matrix — 20261118T2229Z

Pinned source: `origin/main` `3fffa03fb611d610dcf9aeec216c8e1de6bc9f50`; live `/api/version` matched at run start. This is an execution inventory, not a reuse of old PASS results.

## Measurement and evidence contract

- **115 rows, 323 cells**: 104 browser rows × 390/768/1280 plus 11 viewport-independent API/SSR rows.
- Every browser cell starts NOT_RUN and requires a fresh screenshot, accessibility snapshot, console log, network log, live-SHA stamp, `innerWidth` readback, keyboard path and visible-focus observation. Expected 4xx are named; unexpected 4xx/5xx fail the cell. A subagent report alone changes nothing.
- Evidence path: `docs/history/audit/runs/20261118T2229Z/lanes/<execution-lane>/<row>/<width>-<sha8>/`. Final matrix entries replace NOT_RUN only after the lead reads the evidence.
- 390/768 touch-layout rows use the current qa-lane touch-Chrome procedure; an unsupported gesture is an explicit caveat. Paid AI, sign-out, API-key creation, new onboarding/journey enrollment, password-reset/email-code completion, non-QA writes and external publishing are not silently executed: they remain NEEDS_YOU/owner-gated under the current rules.
- The legacy TODO.md/C6 inventory is a detailed historical state list, not a second accepted matrix. Its public/search/member/admin/perf states are represented by the journey rows below; removed CI/harness checks, non-production-only fixtures, real third-party side effects, and currently forbidden account actions are excluded for those stated reasons, not treated as passing.

| Row | Execution lane | End-user action | Required observable result | Cells | Status |
|---|---|---|---|---:|---|
| L1-01 | A-PUBLIC | Load `/`; switch Index/Curated and reload | Catalog renders; selected layout persists; count agrees with categories API | 3 | PASS — `lanes/A-PUBLIC/results.tsv` |
| L1-02 | A-PUBLIC | Load `/categories`; inspect cards/counts and keyboard focus | Nine current category cards; displayed counts match API; no overlap | 3 | PASS — `lanes/A-PUBLIC/results.tsv` |
| L1-03 | A-PUBLIC | Browse `/category/encoding-codecs`; use Next/page links | Header count matches API; next page renders and URL syncs | 3 | PASS — `lanes/A-PUBLIC/results.tsv` |
| L1-04 | A-PUBLIC | Load `/category/community-events`; navigate sidebar/focus | Correct category/count; visible keyboard focus | 3 | PASS — `lanes/A-PUBLIC-PRIORITY/results.tsv` |
| L1-05 | A-PUBLIC | Open nested category `/category/encoding-codecs/benchmarking-performance-tools-for-codecs` | Correct subcategory/breadcrumb/count or documented redirect | 3 | PASS — `lanes/A-PUBLIC/results.tsv` |
| L1-06 | A-PUBLIC | Open `/subcategory/adaptive-streaming` | Correct node/count from nav totalResourceCount | 3 | PASS — `lanes/A-PUBLIC/results.tsv` |
| L1-07 | A-PUBLIC | Open `/sub-subcategory/av1` | Correct nested node/count and active navigation | 3 | PASS — `lanes/A-PUBLIC/results.tsv` |
| L1-08 | A-PUBLIC | Open `/subsubcategory/av1` legacy alias | Redirect/render reaches the same AV1 content | 3 | PASS — `lanes/A-PUBLIC/results.tsv` |
| L1-09 | A-PUBLIC | Open `/tag/open-source`; browse cards and pagination | Tag count/results agree with API; controls work | 3 | PASS — `lanes/A-PUBLIC/results.tsv` |
| L1-10 | A-PUBLIC | Open bare `/tag`, `/category`, `/subcategory`, `/sub-subcategory`, `/explore`, `/resource` | Each reaches its documented index/search target | 3 | PASS — `lanes/A-PUBLIC/results.tsv` |
| L1-11 | A-PUBLIC | Keyboard-expand sidebar category; follow child | Navigation, active state and focus are visible | 3 | PASS — `lanes/A-PUBLIC/results.tsv` |
| L1-12 | A-PUBLIC | Open mobile drawer; Tab/Escape; reopen and follow link | Focus stays in drawer; Escape/navigation closes and returns focus appropriately | 3 | PASS — `lanes/A-PUBLIC/results.tsv` |
| L1-13 | A-PUBLIC | Load `/about`; open/contact-cancel dialog | About content and dialog render; cancel sends nothing | 3 | NOT_RUN |
| L1-14 | A-PUBLIC | Load Terms, Privacy, Code of Conduct; follow a policy link | Each policy and keyboard link work | 3 | NOT_RUN |
| L1-15 | A-PUBLIC | Request unknown page and missing resource | Both are real 404 documents, not soft-200/500 | 1 | NOT_RUN |
| L1-16 | A-PUBLIC | Open the three known archived resource ids | Successor redirect/archive state; never 500 | 3 | PASS — `lanes/A-PUBLIC/results.tsv` |
| L1-17 | A-PUBLIC | Go offline; open an unloaded lazy route; Retry/reconnect | Retry card, no reload loop, recovered route and stylesheet after reconnect | 3 | NOT_RUN |
| L1-18 | A-PUBLIC | With scoped analytics-only setup, Allow consent and browse home/category | Sanitized page events are emitted and ingested; Decline/revoke behavior is separately checked | 3 | NOT_RUN |
| L1-19 | A-PUBLIC | Open all legacy auth/favorites/account aliases | Each reaches its documented safe redirect target | 3 | PASS — `lanes/A-PUBLIC/results.tsv` |
| L1-20 | A-PUBLIC | Scroll down/up and activate Back to top at all widths | No reserved empty gutter; button appears only on upward scroll and returns to top with focus intact | 3 | PASS — `lanes/A-PUBLIC-PRIORITY/results.tsv` |
| L2-01 | A-PUBLIC | Click header search pill | Palette opens with input focused | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L2-02 | A-PUBLIC | Press `/` outside and inside a field | Outside opens empty palette; inside inserts `/` without opening | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L2-03 | A-PUBLIC | Press Cmd/Ctrl+K; Escape | Palette opens; Escape closes and returns focus | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L2-04 | A-PUBLIC | Query palette for `ffmpeg`; ArrowDown/Enter | Chosen resource opens with expected title | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L2-05 | A-PUBLIC | Load `/search?q=video`; open first result | Results/count render; resource opens | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L2-06 | A-PUBLIC | Apply/remove a category filter, including mobile filter sheet | Results narrow; URL and chips sync; no large post-filter layout jump | 3 | FAIL 390/768; 1280 NOT_RUN — LG-059 |
| L2-07 | A-PUBLIC | Change search sort | Order changes; URL syncs | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L2-08 | A-PUBLIC | Use page 2/Previous/numbered/jump controls | Correct results and URL at every step | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L2-09 | A-PUBLIC | Back/Forward across query/filter/sort/page changes | Every control and scroll position restores without animation to a wrong position | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L2-10 | A-PUBLIC | Cold-open `/search?q=hls&category=protocols-transport` | URL deep link restores query/filter and focus | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L2-11 | A-PUBLIC | Open empty search query | Empty-query guidance, no error | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L2-12 | A-PUBLIC | Open no-results query; use recovery chip | No-results recovery renders and navigates | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L2-Q01 | A-PUBLIC | Compare `/search` and palette for `ffmpeg`; open first | Counts/first result agree or visible filters explain difference | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L2-Q02 | A-PUBLIC | Compare `/search` and palette for `remotion`; open first | Results render and first resource opens | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L2-Q03 | A-PUBLIC | Search two-letter `re`; paginate | Results render without error; page 2 works | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L2-Z01 | A-PUBLIC | Paste the observed zero-result shortened URL query | No-results state/recovery; no app error | 3 | PASS — `lanes/A-SEARCH/results.tsv` |
| L3-01 | A-PUBLIC | Cold-load resource 185834 | OBS title/description/CTA and safe external link render | 3 | NOT_RUN |
| L3-02 | A-PUBLIC | Keyboard-activate Visit/primary CTA | Correct external resource opens in new tab with no opener | 3 | NOT_RUN |
| L3-03 | A-PUBLIC | Follow first More-like-this item | Selected resource opens | 3 | NOT_RUN |
| L3-04 | A-PUBLIC | Follow first Keep-exploring category link | Selected taxonomy page opens | 3 | NOT_RUN |
| L3-05 | A-PUBLIC | Follow first Related-resources item | Selected related resource opens | 3 | NOT_RUN |
| L3-06 | A-PUBLIC | Share using available native/clipboard path | Confirmation and canonical clipboard URL, or documented native cancellation | 3 | NOT_RUN |
| L3-07 | A-PUBLIC | Signed-out Report broken link | Sign-in prompt; no mutation | 3 | NOT_RUN |
| L3-08 | A-PUBLIC | Signed-out Suggest edit | Sign-in prompt; no mutation | 3 | NOT_RUN |
| L3-09 | A-PUBLIC | Load a second recent resource with different metadata | Sections appear/absent without empty layout gaps | 3 | NOT_RUN |
| L4-01 | A-AUTH | Submit empty sign-up | Clerk field validation; no account | 3 | NOT_RUN |
| L4-02 | A-AUTH | Submit weak password with throwaway address | Weak-password message; expected Clerk 4xx only | 3 | NOT_RUN |
| L4-03 | A-AUTH | Submit existing audit-member address | Duplicate-account message; no second account | 3 | NOT_RUN |
| L4-04 | A-AUTH | Valid throwaway sign-up until any code screen; stop before code | Verification screen or documented immediate-account behavior is recorded; cleanup if an account is created | 3 | NOT_RUN |
| L4-05 | A-AUTH | Sign in with wrong password | Incorrect-password message; still signed out | 3 | NOT_RUN |
| L4-06 | A-AUTH | Sign in as audit member with redirect | Member lands on target and API role is user | 3 | NOT_RUN |
| L4-07 | A-AUTH | Reload twice and open second tab | Session persists in both | 3 | NOT_RUN |
| L4-08 | A-AUTH | Open protected routes signed out and `/admin` as member | Safe sign-in redirects/guest pages; member admin denied | 3 | NOT_RUN |
| L4-09 | A-AUTH | Start password reset for audit member | Reset-code screen; completion remains inbox-gated | 3 | NOT_RUN |
| L4-10 | A-AUTH | Save two guest bookmarks; sign in; inspect merge; remove them | Both merge once, local guest copies clear, cleanup confirmed | 3 | NOT_RUN |
| L4-11 | A-AUTH | Inspect onboarding entry/current state; do not create progress without approval | Current state is proven; new enrollment/completion is NEEDS_YOU if required | 3 | NOT_RUN |
| L4-12 | A-AUTH | Sign-out/session-revocation check | Not executed under current no-sign-out rule; exact owner prerequisite recorded | 3 | NOT_RUN |
| L4-13 | A-AUTH | Open `/sign-in?form=custom`; validate empty/wrong/valid and focus-return paths | App-owned form renders and behaves; errors/focus are accessible; no owner account used | 3 | PASS — `lanes/A-AUTH/results.tsv` |
| L5-01 | A-USER | Submit four uniquely prefixed valid QA resources | Success card focus and pending contributions for all four | 3 | NOT_RUN |
| L5-02 | A-USER | Submit malformed URL | Inline field error/focus; no POST | 3 | NOT_RUN |
| L5-03 | A-USER | Submit duplicate existing URL | Duplicate 409 and accessible inline error; no new row | 3 | NOT_RUN |
| L5-04 | A-USER | Submit over-limit title/description | Validation messages/focus; never 500 | 3 | NOT_RUN |
| L5-05 | A-USER | Add member bookmark with Undo/remove; reload | Add/remove persists; no stale list or unexpected 401 | 3 | NOT_RUN |
| L5-06 | A-USER | Add/remove guest bookmark with Undo; reload | Local list updates and persists; no server request while signed out | 3 | NOT_RUN |
| L5-07 | A-USER | QA collection create/rename/add/reorder/publish/share/public-view/unpublish/delete | Every step persists; public read-only view works; final delete confirmed | 3 | NOT_RUN |
| L5-08 | A-USER | Open/filter/paginate `/contributions`; withdraw one owned QA row | QA rows render; withdraw persists; filters/paging work | 3 | NOT_RUN |
| L5-09 | A-USER | Open notifications; mark available item read | Inbox renders; any mutation persists; empty state is truthful | 3 | NOT_RUN |
| L5-10 | A-USER | Change notification setting, save, reload, restore original | Save persists and original state restored | 3 | NOT_RUN |
| L5-11 | A-USER | Inspect API-key surface | Existing keys render safely; create/revoke is not executed under current no-API-key rule | 3 | NOT_RUN |
| L5-12 | A-USER | Inspect journeys/detail/continue-learning; toggle only existing permitted progress | Pages render; progress behavior is proven or new-enrollment prerequisite named | 3 | NOT_RUN |
| L5-13 | A-USER | Load recommendations and Advanced tabs/tools | Both render; Advanced counts match API; no unapproved AI refresh | 3 | NOT_RUN |
| L5-14 | A-USER | Exercise member page loads; inspect browser requests and app AI logs | No Claude call from ordinary loads; no AI-refresh POST; log control query proves sink | 3 | NOT_RUN |
| L6-01 | A-ADMIN-READ | Load admin overview and every first-load card | Counts match stats; loading does not cause excess CLS | 3 | NOT_RUN |
| L6-02 | A-ADMIN-WRITE | Approve one prefixed pending QA resource | Approval persists; signed-out public page becomes available | 3 | NOT_RUN |
| L6-03 | A-ADMIN-WRITE | Reject one prefixed QA resource with reason | Rejected status and member-visible reason persist | 3 | NOT_RUN |
| L6-04 | A-ADMIN-WRITE | Bulk approve/reject only selected prefixed rows | Every selected row changes; no real pending row touched | 3 | NOT_RUN |
| L6-05 | A-ADMIN-READ | Recheck approvals empty/populated/filter states | Queue truthfully refreshes; real rows untouched | 3 | NOT_RUN |
| L6-07 | A-ADMIN-WRITE | Submit QA suggest-edit; trigger real duplicate/failure; inspect paid-AI confirm/Cancel | Edit persists; failure is inline/focused; no paid request without approval | 3 | NOT_RUN |
| L6-08 | A-ADMIN-WRITE | Recheck edits; approve one and reject another prefixed edit | Queue and resource reflect decisions; recheck works | 3 | NOT_RUN |
| L6-09 | A-ADMIN-WRITE | Create/edit/filter/delete one prefixed resource | CRUD and filters persist; deleted public id 404s | 3 | NOT_RUN |
| L6-10 | A-ADMIN-WRITE | Create/rename/page/delete prefixed category/subcategory/sub-subcategory | Each persists and is removed; public nav changes only in that window | 3 | NOT_RUN |
| L6-11 | A-ADMIN-WRITE | Submit/report a QA broken link; resolve it as admin | One report appears and resolves; no real resource report touched | 3 | NOT_RUN |
| L6-13 | A-ADMIN-WRITE | Open/validate/Cancel/reopen QA report dialog; submit once | Cancel clears draft; no Cancel request; exactly one submit report | 3 | NOT_RUN |
| L7-01 | A-ADMIN-READ | Sort/page/search users; mask private identity data | Sorting/paging/search work; role write only if separately executed on audit member and restored | 3 | NOT_RUN |
| L7-02 | A-ADMIN-READ | Load/filter/page audit log; open/close entry | Current QA actions listed; filters/dialog work | 3 | NOT_RUN |
| L7-03 | A-ADMIN-READ | Download JSON/Markdown/CSV/OPML exports | Files download; JSON contains no password/secret fields | 3 | NOT_RUN |
| L7-04 | A-ADMIN-READ | Inspect database stats; open/Cancel Seed and Clear/Re-seed | Counts render; destructive action never runs | 3 | NOT_RUN |
| L7-05 | A-ADMIN-READ | Read GitHub config/status/history/jobs detail | Current status/history render; no pull/export/push | 3 | NOT_RUN |
| L7-06 | A-ADMIN-READ | Read link-health status/history/problems/remediation | Data renders; copy says manual Apply; no Apply on real rows | 3 | NOT_RUN |
| L7-07 | A-ADMIN-READ | Load/refresh digest health | Aggregate health renders; nothing sent | 3 | NOT_RUN |
| L7-08 | A-ADMIN-READ | Read operations health and recent admin activity | Health/activity render; failures are not shown as zeros | 3 | NOT_RUN |
| L7-09 | A-ADMIN-READ | Open all 19 admin sections and aliases | Correct tab/panel each time; no error boundary or unexpected network error | 3 | NOT_RUN |
| L8-01 | A-RESEARCHER | Walk wizard; malformed/zero/negative/huge budget/turn/duration inputs | Validation/focus work; no paid launch from invalid input | 3 | NOT_RUN |
| L8-02 | A-RESEARCHER | Reach minimum-budget launch confirm; Cancel; inspect existing run/events/details | Confirm/Cancel/focus and run views work; actual paid launch is NEEDS_YOU without approval | 3 | NOT_RUN |
| L8-03 | A-RESEARCHER | Open past enrichment Job Details/events | Details/events render; no new enrichment run | 3 | NOT_RUN |
| L8-04 | A-RESEARCHER | Open research workspace, run view and existing discovery | Brief/run/discovery render; no resource created | 3 | NOT_RUN |
| L8-05 | A-RESEARCHER | Inspect researcher/enrichment/GitHub job status | No stale running label past liveness window; no new job | 3 | NOT_RUN |
| L9-01 | A-PUBLIC | Read SSR HTML for `/` | Title/description/OG/canonical/robots correct | 1 | NOT_RUN |
| L9-02 | A-PUBLIC | Read SSR HTML for category sample | Route-specific tags and self-canonical | 1 | NOT_RUN |
| L9-03 | A-PUBLIC | Read SSR HTML for subcategory/sub-subcategory/tag samples | Each has route-specific tags and self-canonical | 1 | NOT_RUN |
| L9-04 | A-PUBLIC | Read SSR HTML for resource sample | Resource title/OG/canonical correct | 1 | NOT_RUN |
| L9-05 | A-PUBLIC | Read SSR HTML for empty/video/ffmpeg search samples | Consistent noindex/canonical policy | 1 | NOT_RUN |
| L9-06 | A-PUBLIC | Read SSR HTML for About/Terms/Privacy/Conduct | Correct title/canonical on each | 1 | NOT_RUN |
| L9-07 | A-PUBLIC | Parse sitemap/robots and browser-check five sampled URLs | Valid unique XML; sampled pages render; robots names sitemap and admin disallow | 1 | NOT_RUN |
| L9-08 | A-PUBLIC | Read OpenAPI/docs and call listed public endpoints without a new key | Documented JSON/unauthorized responses; no schema drift | 1 | NOT_RUN |
| L9-09 | A-PUBLIC | Request current top/scanner 404 and removed-resource samples | Correct 404/410/301/400 contract; no soft-200/5xx | 1 | NOT_RUN |
| L9-10 | A-PUBLIC | Follow www redirect | Exactly one 301 to the apex preserving path/query | 1 | NOT_RUN |
| L10-01 | A-CROSSCUT | Performance trace + accessibility scan + keyboard path on `/` | LCP≤2500, INP≤200, CLS≤0.1 or ledger finding; zero serious a11y violations | 3 | NOT_RUN |
| L10-02 | A-CROSSCUT | Same on `/categories` | Same thresholds and evidence | 3 | NOT_RUN |
| L10-03 | A-CROSSCUT | Same on category sample | Same thresholds and evidence | 3 | NOT_RUN |
| L10-04 | A-CROSSCUT | Same on subcategory sample | Same thresholds and evidence | 3 | NOT_RUN |
| L10-05 | A-CROSSCUT | Same on resource sample | Same thresholds and evidence | 3 | NOT_RUN |
| L10-06 | A-CROSSCUT | Same on `/search?q=video` | Same thresholds and evidence | 3 | NOT_RUN |
| L10-07 | A-CROSSCUT | Same on tag sample | Same thresholds and evidence | 3 | NOT_RUN |
| L10-08 | A-CROSSCUT | Fresh-load five busiest templates; inspect requests and route-transition CLS | No anonymous auth-user request; config≤1/document; transition CLS<0.1 | 3 | NOT_RUN |

## Current-source additions and exclusions

- Added L1-20 for #467/#471 back-to-top layout changes and L4-13 for #470's app-owned sign-in surface.
- Removed legacy L6-06 unapprove from this user-facing matrix: current source has no UI caller and the requested admin-write scope is approve/reject/bulk. It is not counted as a missed browser cell.
- #281 backups, #283 external log sink, #302 routes split, new CI/tests, and scheduled PostHog automation are explicitly out of scope. Open PR branches #456/#464/#465/#466/#469 are not production and are reviewed separately rather than audited as live behavior.
