# Production audit ledger

## 20261119T084150Z · opening

`origin/main` and Replit both `3fffa03fb611d610dcf9aeec216c8e1de6bc9f50`; readiness 200. Checkout left at `afe007fd`. Evidence: `.local/audit/20261119T084150Z/`. No publish to start the audit. #472 owns the LG-059 search-filter work; review threads remain unresolved. #470 and #471 merged. Historical claims do not establish this run’s verdict.

### Historical regression obligations

All 20 PRs below are merged (`history/github.json`). Opening disposition for each row is **UNVERIFIED**; a static reference or a check of an adjacent control cannot promote it.

| PR | Row | Present-day action and required observation |
|---|---|---|
|129|L7-H129|Filter Admin Resources, empty then populated; a failed refresh preserves existing rows and readable status.|
|130|L7-H130|Page taxonomy, reload and go Back; page number and displayed records agree.|
|131|L1-H131|Open phone drawer and tap Browse; drawer closes on the category index. Desktop Browse is a separate check.|
|132|L7-H132|Read Overview recent activity; text, time and status remain readable without overlap.|
|133|L8-H133|Type a reason, dismiss rejection by each close path, reopen; prior reason is absent. Never reject a customer record.|
|134|L9-H134|Open a run event; its detail toggle has at least a 44px touch target.|
|135|L8-H135|Open and cancel seed dialogs; focus returns to opener. Never confirm in production.|
|136|L9-H136|Enter an invalid budget; correction is described and launch is unavailable.|
|137|L3-H137|Inspect a genuine full-page catalog error at phone width; text has a side gutter. Do not induce a service outage.|
|138|L9-H138|Open existing run; loading state gives way to its details.|
|139|L8-H139|Inspect long title in moderation queue; readable without ellipsis.|
|140|L7-H140|Sort users and advance/return a page; order stable without repeated/skipped records. No identifiers in evidence.|
|141|L7-H141|Page audit log and return; stable order across boundaries.|
|142|L1-H142|Cause page adjustment in taxonomy, then change result set; stale notice clears.|
|143|L8-H143|Recheck an eligible run-owned edit; result is visible, not screen-reader-only.|
|144|L3-H144|Open an unloaded route while locally offline, reconnect, use retry; new route renders.|
|145|L9-H145|Researcher scout obtains primary sources without WebSearch. Inspect existing run separately from fresh launch.|
|146|L9-H146|A run’s scout finds results through GitHub API; a successful terminal badge alone is insufficient.|
|147|L9-H147|Research job runs under production Promise runtime with no matching runtime failure.|
|148|L9-H148|Successful completion appears in audit history and corresponding run; new launch remains separately gated.|

#27 alternate host excluded. #76 dedicated audit identity required; #77 scoped list → backup → delete → verify not yet demonstrated; #78 schema preflight mandatory whenever publishing. #84/#85 are closed proposals, not work orders. #467 back-to-top, #468 consent SSR, #470 default/custom auth and #471 outage recovery remain separate from #472 filter displacement.
