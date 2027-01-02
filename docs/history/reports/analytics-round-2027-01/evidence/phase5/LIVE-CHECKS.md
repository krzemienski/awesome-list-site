# Signed-in production checks

Two parts. Each part has its own RUN_ID, its own rows and its own cleanup, and can be run alone.

| Part | When | PRs | Rows it writes |
|---|---|---|---|
| 1 | as soon as release 6 is live | #628 #637 #644 #630 #624 #627 #640 | resource A (pending), its edits, collection C, two bookmarks |
| 2 | after #639 #652 #655 #660 #665 #666 are released | #666 #655 #660 #652 #639 #665 | resource B (public for a few seconds), one link report, two bookmarks |

Not on production: #646, #649, #651, #658 (reasons near the end). Rehearsal results are at the end.

## Rules for both parts

1. **Release.** For each PR, its merge commit must be in production:
   `git merge-base --is-ancestor <merge sha> "$(curl -s https://awesome.video/api/version | jq -r .revision)" && echo in`.
   Merged when this was written: #628 `1f363481e`, #637 `9d33136f9`, #644 `b86e09aaf`, #627 `5faea12b1`, #630 `2db9b6473`, #640 `edecefbf9`, #624 `f63ad8934`.
2. **RUN_ID.** One per part: `date -u +%Y%m%dT%H%M%SZ`.
3. **Accounts.** Audit admin: `<credential file>`. Audit member: `<credential file>`. Sign each in once, in its own browser session (`.claude/skills/qa-lane/SKILL.md`). Never the owner. Never click Sign out. The sign-in form has the fields `input[name=username]` and `input[name=password]` and the button `button-sign-in-submit`.
4. **How to send a call.** Every JS block runs in the page of the session named above it, so the session cookie and Origin go with it. Replace `<RUN>`, `<A>`, `<B>`, `<X>`, `<Y>`. Send each block inside braces after the helper, as `{ <helper> <block> }`, with `agent-browser --session <s> eval "$(cat call.js)"`:

```js
// helper
const api = async (m, u, b) => { const r = await fetch(u, { method: m, headers: b ? { 'Content-Type': 'application/json' } : {}, body: b ? JSON.stringify(b) : undefined }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t.slice(0, 200); } return { s: r.status, j }; };
```

**A simulated failure is always a 500, never a 404:** a 404 page reports a broken link to production.

5. **X and Y** are two real approved resources the member has **not** bookmarked (block `pick`), so the cleanup cannot remove an existing bookmark. A bookmark changes nothing on the resource.
6. Rows that cannot be deleted and are expected: audit-log rows, and one `user_interactions` view row when the member opens Y (#665).

Audit member:
```js
// pick
(async () => { const all = (await api('GET', '/api/resources?limit=50')).j.resources; const mine = (await api('GET', '/api/bookmarks')).j.map(b => b.id); const [x, y] = all.filter(r => !mine.includes(r.id)).map(r => r.id); return JSON.stringify({ x, y, already: mine.length }); })()
```

---

# Part 1

Order: preflight; #624, #627, #640 (no catalog rows); create A; #628, #637, #644; #630; cleanup.

## 1.0 Preflight (audit admin)
```js
// preflight
(async () => JSON.stringify(await api('GET', '/api/admin/qa-rows?runId=<RUN>')))()
```
Expect 200 and every count 0.

## #624 a failed Unsubscribe all leaves the switches (audit member)

Open `/settings`, Notifications. At least one channel must be on; if both are off, tick "In-app updates", press "Save choices", and put it back the same way at the end. Then:
```js
// block-notifications
(() => { const f = window.fetch.bind(window); window.fetch = (u, o) => String(u.url || u).includes('/api/notification-preferences') && (o?.method || 'GET') !== 'GET' ? Promise.resolve(new Response('{"message":"blocked by the check"}', { status: 500, headers: { 'Content-Type': 'application/json' } })) : f(u, o); return 'blocked'; })()
```
Press "Unsubscribe all".
- Expected: an error, both switches as before, the button still usable.
- Old: both switches Off and the button disabled, although the server still had them on.
- The blocked request never leaves the page. Reload afterwards.

## #627 the digest preview counts from the approval date (read only)

The call is `GET /api/digests/preview`, the same list as "Preview" under Settings > Notifications. "New for you" lists up to 3 approved resources in the member's preferred categories, newest approval first, approved within the member's cadence (weekly 7, biweekly 14, monthly 31 days).

Audit member:
```js
// digest-member
(async () => JSON.stringify({ learning: (await api('GET', '/api/user/preferences')).j.preferences?.preferredCategories ?? [], digest: (({ includeNewResources, cadence }) => ({ includeNewResources, cadence }))((await api('GET', '/api/notification-preferences')).j), preview: (await api('GET', '/api/digests/preview')).j.sections.filter(s => s.key === 'new_resources').flatMap(s => s.items.map(i => i.resourceId)) }))()
```
If `learning` is empty or `includeNewResources` is false, mark #627 **"not on production"**: filling either means changing the member's preferences, which this batch does not do.

Audit admin, with `<CATS>` = the `learning` array and `<DAYS>` = 7, 14 or 31:
```js
// digest-find
(async () => {
  const cut = Date.now() - <DAYS> * 86400000, all = [];
  for (const c of <CATS>) for (let p = 1, n = 1; p <= n; p++) { const r = (await api('GET', `/api/admin/resources?status=approved&limit=100&page=${p}&category=${encodeURIComponent(c)}`)).j; n = r.totalPages; all.push(...r.resources); }
  const at = r => Date.parse(r.approvedAt || r.createdAt);
  const top = all.filter(r => at(r) >= cut).sort((a, b) => at(b) - at(a) || a.id - b.id).slice(0, 3);
  return JSON.stringify(top.map(r => ({ id: r.id, approvedAt: r.approvedAt, createdAt: r.createdAt, createdBeforeWindow: Date.parse(r.createdAt) < cut })));
})()
```
- A row with `createdBeforeWindow: true` is the proof: its id is in the member's `preview`.
- Old: the list was filtered on `createdAt`, so that id was never listed.
- If no row has `createdBeforeWindow: true`, mark #627 **"not on production"** (nothing in the window shows the difference).
- Writes nothing.

## #640 one failed read records one `api_performance` event (signed out)

A browser session of its own, signed out. Analytics is off for automated browsers, so register an init script before the first navigation: `agent-browser --session <s> --init-script hide-webdriver.js open 'https://awesome.video/?analytics_internal=1'` (the parameter tags the traffic as internal). The file holds:
```js
// init-script
Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true });
```
Press "Accept" on the analytics banner. Do not open the journeys page yet. Then:
```js
// block-journeys
(() => { const f = window.fetch.bind(window); window.fetch = (u, o) => String(u.url || u).split('?')[0].endsWith('/api/journeys') ? Promise.resolve(new Response('{"message":"blocked by the check"}', { status: 500, headers: { 'Content-Type': 'application/json' } })) : f(u, o); return 'blocked'; })()
```
Open the "more" section of the sidebar, then click its "Learning Journeys" link (no reload). The page shows its error. Then read what was handed to Google Analytics:
```js
// read-events
JSON.stringify((window.dataLayer || []).map(a => Array.from(a)).filter(a => a[0] === 'event' && a[1] === 'api_performance' && String(a[2]?.endpoint).includes('/api/journeys')).map(a => a[2].status))
```
- Expected: `[500]`. Old: `[500,0]`.
- `[]` is not a pass: analytics did not start (check `navigator.webdriver` is false and that Accept was pressed).
- Writes no catalog row. It sends this visit's events to Google Analytics, tagged internal. Do not read any analytics figures. Close the session afterwards.

## 1.1 Create A (audit admin)

One pending resource; nothing visible to visitors.
```js
// create-a
(async () => {
  const cats = (await api('GET', '/api/admin/categories')).j;
  const s = (await api('GET', '/api/admin/subcategories')).j.find(x => x.resourceCount > 0);
  const a = await api('POST', '/api/admin/resources', { title: '[QA-qa-audit-<RUN>] a', url: 'https://example.com/qa-<RUN>-a', description: 'Temporary row for a signed-in check. It is removed after the run.', category: cats.find(x => x.id === s.categoryId).name, subcategory: s.name, status: 'pending' });
  return JSON.stringify({ a: [a.s, a.j.id] });
})()
```
Expect 201.

## #628 two identical suggestions at once (audit admin)

Only an admin may suggest on a pending resource.
```js
// s628
(async () => {
  const body = { proposedData: { description: 'Suggested text for the signed-in check, round one.' } };
  const [p, q] = await Promise.all([api('POST', '/api/resources/<A>/edits', body), api('POST', '/api/resources/<A>/edits', body)]);
  return JSON.stringify([p, q].map(r => ({ s: r.s, id: r.j.id ?? r.j.existingEditId, message: r.j.message })));
})()
```
- Expected: one 201, one 409 naming the first edit. Old: 201 and 201.
- Writes one `resource_edits` row on A.

## #637 an unrelated write no longer blocks approval (audit admin)
```js
// s637
(async () => {
  const feat = await api('PATCH', '/api/admin/resources/<A>/featured', { featured: true });
  const mine = async () => (await api('GET', '/api/admin/resource-edits')).j.filter(e => e.resourceId === <A>);
  const first = await mine();
  const ok = await api('POST', `/api/admin/resource-edits/${first[0].id}/approve`, {});
  const second = await api('POST', '/api/resources/<A>/edits', { proposedData: { title: '[QA-qa-audit-<RUN>] a suggested' } });
  await api('PUT', '/api/admin/resources/<A>', { title: '[QA-qa-audit-<RUN>] a changed' });
  const listed = await mine();
  const refused = await api('POST', `/api/admin/resource-edits/${listed[0].id}/approve`, {});
  return JSON.stringify({ feat: feat.s, staleBefore: first[0].staleFields, approve: ok.s, second: second.s, staleAfter: listed[0].staleFields, refused: [refused.s, refused.j.message] });
})()
```
- Expected: featured 200; `staleBefore` []; approve 200; second 201; `staleAfter` ["title"]; refused 409 "Merge conflict detected …" (`staleAfter` is what names the field).
- Old: the first approve answered 409 (the featured toggle moved `updatedAt`), and the list had no `staleFields`.
- Writes a second edit row (stays pending, goes with A). A is now titled "… a changed".

## #644 a save over a newer change is refused (audit admin)
```js
// s644
(async () => JSON.stringify(await api('PUT', '/api/admin/resources/<A>', { description: 'A stale editor would write this.', expected: { description: 'What the editor saw before someone else saved.' } })))()
```
- Expected: 409 "This resource changed after you opened it (description). Nothing was saved. …".
- Old: the route did not know `expected`; it dropped it and saved (200).
- Writes nothing when it passes.

## #630 a collection counts what it lists (audit member)

Run `pick`, then:
```js
// collection
(async () => {
  const saves = [];
  for (const id of [<X>, <Y>]) saves.push((await api('POST', `/api/bookmarks/${id}`, {})).s);
  const col = await api('POST', '/api/collections', { name: '[QA-qa-audit-<RUN>] c' });
  const items = [];
  for (const id of [<X>, <Y>]) items.push((await api('POST', `/api/collections/${col.j.id}/items/${id}`, {})).s);
  const archived = (await api('PATCH', '/api/bookmarks/<X>/state', { archived: true })).s;
  return JSON.stringify({ saves, col: [col.s, col.j.id], items, archived });
})()
```
Open `/bookmarks` (reload it) and pick the collection.
- Expected: the collection reads 1 and "1 saved resource" above one card (Y); "All saved (N)" equals the active cards.
- Old: "2 saved resources" above one card.

## 1.2 Cleanup of part 1

Audit member first (bookmarks have no qa-rows delete):
```js
// unsave
(async () => { const out = []; for (const id of [<X>, <Y>]) out.push((await api('DELETE', `/api/bookmarks/${id}`)).s); const left = (await api('GET', '/api/bookmarks')).j.filter(b => [<X>, <Y>].includes(b.id)).length; return JSON.stringify({ out, left }); })()
```
Expect 200, 200 and 0. Then run the **cleanup block** below as the audit admin: one collection and one resource deleted; A's two edit rows go with A.

## Cleanup block (both parts, audit admin)

Take **one backup now**, then delete. A delete is accepted only with the newest backup, finished less than 10 minutes ago.
```js
// cleanup
(async () => {
  const made = await api('POST', '/api/admin/database-backups', {});
  const b = (await api('GET', '/api/admin/database-backups')).j.backups?.[0];
  const before = (await api('GET', '/api/admin/qa-rows?runId=<RUN>')).j;
  const done = [];
  for (const table of ['bookmark_collections', 'resources']) {
    for (const row of before.rows[table]) {
      const r = await api('DELETE', `/api/admin/qa-rows/${table}/${row.id}`, { runId: '<RUN>', expectedTitle: row.title, backupSha256: b?.sha256 ?? '0'.repeat(64) });
      done.push([table, row.id, r.s, r.j.message]);
    }
  }
  const after = (await api('GET', '/api/admin/qa-rows?runId=<RUN>')).j;
  return JSON.stringify({ backup: made.s, completedAt: b?.completedAt, before: before.counts, done, after: after.counts });
})()
```
- Nothing left: `after` is 0 for `resources`, `resource_edits`, `bookmark_collections` and `user_bookmarks`. `resource_audit_log` stays above 0 by design.
- If the backup is still running, wait until the GET shows it with `inFlight` false. On 409 (stale backup) take one new backup and run the block again.

---

# Part 2

Order: preflight with a new RUN_ID (block `preflight`); #666, #655; create B; #660; publish B, report it, unpublish; #652; #639; #665; cleanup.

## #666 focus after closing an enrichment run (audit admin)

Open `/admin`, any tab but Enrichment. Make only the coverage request fail, then click the Enrichment tab (no reload):
```js
// block-coverage
(() => { const f = window.fetch.bind(window); window.fetch = (u, o) => String(u.url || u).includes('/api/admin/enrichment/coverage') ? Promise.resolve(new Response('{"message":"blocked by the check"}', { status: 500, headers: { 'Content-Type': 'application/json' } })) : f(u, o); return 'blocked'; })()
```
The counts show an error with Retry. Open an earlier run from "Run history", then press "New run" with the keyboard.
- Expected: focus on the checked "Everything" choice (`document.activeElement.getAttribute('role') === 'radio'`). Old: focus on "Retry".
- Writes nothing. Do not start a run. If the history is empty, mark it "not on production". Reload afterwards.

## #655 an empty journey step update (audit admin)
```js
// s655
(async () => {
  const list = (await api('GET', '/api/admin/journeys')).j;
  for (const j of Array.isArray(list) ? list : list.journeys) {
    const steps = (await api('GET', `/api/admin/journeys/${j.id}/steps`)).j.steps;
    if (steps?.length) return JSON.stringify(await api('PATCH', `/api/admin/journeys/${j.id}/steps/${steps[0].id}`, {}));
  }
})()
```
- Expected: 400 "Empty update: provide at least one updatable field". Old: 500.
- Writes nothing on either version.

## 2.1 Create B (audit admin)
```js
// create-b
(async () => {
  const cats = (await api('GET', '/api/admin/categories')).j;
  const s = (await api('GET', '/api/admin/subcategories')).j.find(x => x.resourceCount > 0);
  const b = await api('POST', '/api/admin/resources', { title: '[QA-qa-audit-<RUN>] b', url: 'https://example.com/qa-<RUN>-b', description: 'Temporary row for a signed-in check. It is removed after the run.', category: cats.find(x => x.id === s.categoryId).name, subcategory: s.name, status: 'pending' });
  return JSON.stringify({ b: [b.s, b.j.id] });
})()
```
Expect 201. Pending: nothing visible.

## #660 Delete is locked by unpublished resources too (audit admin, while B is pending)
```js
// s660
(async () => {
  const cats = (await api('GET', '/api/admin/categories')).j;
  const subs = (await api('GET', '/api/admin/subcategories')).j;
  const found = (await api('GET', '/api/admin/resources?search=' + encodeURIComponent('[QA-qa-audit-<RUN>] b'))).j.resources[0];
  const pick = (list, n) => { const x = list.find(i => i.name === n); return x && { name: x.name, resourceCount: x.resourceCount, blockingCount: x.blockingCount }; };
  return JSON.stringify({ cat: pick(cats, found.category), sub: pick(subs, found.subcategory), heldOnly: subs.filter(s => s.resourceCount === 0 && s.blockingCount > 0).map(s => s.name) });
})()
```
- Expected: both rows carry `blockingCount`, above `resourceCount` (B is pending there). Old: no `blockingCount` field.
- If `heldOnly` names a subcategory, also look at its row on the Subcategories tab: Delete is disabled, "… (counting every status)". Click nothing there, and do not create a subcategory for this (qa-rows cannot delete one).
- Writes nothing.

## #652 a handled link report cannot be handled again

### What publishing B sets off, and how each goes back

Approval goes through `server/repositories/resourcePublication.ts`. B is public from the approve call to the unapprove call, a few seconds.

| Effect | Detail | How it goes back |
|---|---|---|
| Public pages and lists | B appears in its category and subcategory, in search and at `/resource/<B>`; the totals go up by one | unapprove clears that server's public cache at once |
| Other server instances | each re-checks a catalog stamp at most every 30 s, on a read, and clears its cache (`server/cache/catalogStamp.ts`) | by itself, on the first check after the unapprove |
| Browser and shared caches | catalog reads are `public, max-age=60` (`server/http-cache-policy.ts`) | by itself within 60 s; 404 answers are never cached |
| Sitemap | built on each request, so a fetch during the window lists B | the next fetch no longer does; a crawler that took it would get 404 for B later |
| GitHub export | nothing automatic: export and reconcile are admin actions | nothing to undo; start no GitHub sync while B is public |
| Notifications, email | approval itself sends none. The hourly digest cycle could pick B up ("New for you", counted from approval) for a member whose preferred categories include B's and whose digest is due | **cannot be taken back** once delivered. Avoid it: publish away from the cycle (below) |
| Records | `approvedAt` on B (cleared by unapprove), two audit-log rows | B goes in the cleanup; audit rows stay by design |

Before publishing, as audit admin, see when the cycle last ran and stay at least 5 minutes away from one hour after it (each server instance has its own timer):
```js
// digest-cycle
(async () => { const r = await api('GET', '/api/admin/logs?since=-2h&limit=50&q=' + encodeURIComponent('Digest cycle')); return JSON.stringify({ s: r.s, message: r.j.message, truncated: r.j.truncated, records: r.j.records }); })()
```

### Publish, report, unpublish

Run the three blocks straight after one another. If the middle one fails, still run the third.

Audit admin:
```js
// publish
(async () => JSON.stringify((await api('POST', '/api/admin/resources/<B>/approve', {})).s))()
```
Audit member:
```js
// report
(async () => JSON.stringify((await api('POST', '/api/resources/<B>/link-report', { note: 'signed-in check' })).s))()
```
Audit admin, at once:
```js
// unpublish
(async () => JSON.stringify((await api('POST', '/api/admin/resources/<B>/unapprove', {})).s))()
```
Expect 200, 201, 200. Then handle the report twice (audit admin):
```js
// s652
(async () => {
  const me = (await api('GET', '/api/admin/link-reports?status=open')).j.reports.find(r => r.resourceId === <B>);
  const u = `/api/admin/link-reports/<B>/${me.userId}`;
  const first = await api('PATCH', u, { status: 'resolved' });
  const second = await api('PATCH', u, { status: 'dismissed' });
  return JSON.stringify({ first: first.s, second: [second.s, second.j.message] });
})()
```
- Expected: 200, then 409 "This report was already resolved.". Old: 200 and 200, and the report ended up dismissed.
- The report goes with B.

## #639 a full tag list no longer fails the whole selection (audit member)

Run `pick`, then:
```js
// s639
(async () => {
  const saves = [(await api('POST', '/api/bookmarks/<X>', {})).s, (await api('POST', '/api/bookmarks/<Y>', { notes: 'signed-in check' })).s];
  const full = await api('PATCH', '/api/bookmarks/<X>/state', { personalTags: Array.from({ length: 20 }, (_, i) => 'qa' + i) });
  const bulk = tag => api('POST', '/api/bookmarks/bulk', { resourceIds: [<X>, <Y>], action: { type: 'tag', tag, mode: 'add' } });
  const added = await bulk('qa-extra');
  const held = await bulk('qa0');
  return JSON.stringify({ saves, full: full.s, added: [added.s, added.j.succeeded, added.j.failed], held: [held.s, held.j.succeeded, held.j.failed] });
})()
```
- Expected: `added` 207, succeeded [Y], failed X with code `tag_limit`. `held` (a tag X already has) 200, both succeeded.
- Old: the first request failed as a whole and Y got no tag.
- The tags go when the bookmarks are removed.

## #665 focus stays on the note's Edit button (audit member)

Open `/resource/<Y>`. The note "signed-in check" shows with an Edit button. Then:
```js
// block-bookmark
(() => { const f = window.fetch.bind(window); window.fetch = (u, o) => String(u.url || u).includes('/api/bookmarks/') && o?.method === 'POST' ? Promise.resolve(new Response('{"message":"blocked by the check"}', { status: 500, headers: { 'Content-Type': 'application/json' } })) : f(u, o); return 'blocked'; })()
```
Click the note's Edit and delete the whole note; the counter must read 0/500, otherwise the check proves nothing (in headless Chrome select-all did not work; set the selection in the page, then press Backspace). Click "Save notes" (the dialog stays open), then "Cancel".
- Expected: `document.activeElement.dataset.testid === 'button-edit-bookmark-notes'`. Old: `button-bookmark`.
- The blocked save never leaves the page. Reload afterwards.

## 2.2 Cleanup of part 2

Audit member: run `unsave` (expect 200, 200 and 0). Then the **cleanup block** as audit admin with part 2's RUN_ID: one resource (B) deleted, its link report with it. Afterwards `GET /api/resources/<B>` answers 404.

---

## Not on production

| PR | Why | Proof that stands |
|---|---|---|
| #646 remediation plan refresh | Needs a link scan that finishes while the panel is open. A scan writes link-health flags on real resources. | Local before/after with real scans (phase4/A). |
| #649 pending discoveries refresh | Needs a paid research run. | Local before/after. |
| #651 completion reopens on a new required step | Needs a journey enrollment and a step change on a real journey. | Local before/after (PR). |
| #658 completion date stays | Needs a journey enrollment. | Local before/after (PR). |

## Rehearsal

Run on 2027-01-02, both parts from start to cleanup, with the blocks above (extracted from this file) on a local production build: `origin/main` f63ad8934 plus #652 `a948d32b1`, #655 `0be664906`, #660 `bed43e7c9`, #665 `a046a2602`, #666 `58811608f`, #639 `15c9a4999`; port 5061, development Clerk, database `r27_a_main`. Production was not changed or signed in to. Only the new behaviour was run; each "Old:" line comes from the PR's own before/after or the old code.

| Part 1 step | Seen locally |
|---|---|
| preflight | 200, counts 0 |
| #624 | in-app stayed on, button usable, "The server hit an error. Nothing was changed." |
| #627 | with no preferred categories: preview empty (the "not on production" branch). Then `digest-find` returned one row with `createdBeforeWindow: true`, the same id as the member's preview |
| #640 | `[500]` |
| create A | 201 |
| #628 | one 201, one 409 |
| #637 | `staleBefore` [], approve 200, `staleAfter` ["title"], then 409 |
| #644 | 409 naming description |
| #630 | "All saved 1", collection 1, "1 saved resource", one card |
| unsave | 200, 200, none left |
| cleanup block | ran to the end; see below |

| Part 2 step | Seen locally |
|---|---|
| preflight | 200, counts 0 |
| #666 | focus on the checked "all" radio while the Retry button was on the page |
| #655 | 400 "Empty update: provide at least one updatable field" |
| create B, #660 | 201; category 242/243, subcategory 139/140; `heldOnly` empty |
| digest-cycle | 503, no log storage locally |
| publish, report, unpublish | 200, 201, 200; B then 404 |
| #652 | 200, then 409 "This report was already resolved." |
| #639 | `added` 207 (Y succeeded, X `tag_limit`); `held` 200, both |
| #665 | focus on `button-edit-bookmark-notes` |
| unsave | 200, 200, none left |
| cleanup block | ran to the end; see below |

**Not rehearsed**
- The backup and every qa-rows delete: local backup storage is not configured, so the backup and each delete answered 503. The block ran through, listed the right rows (part 1: one collection, one resource, two edits; part 2: one resource) and sent one delete for each. No delete succeeded, so the order "collection, then resource" and the zero counts afterwards are unproven. I removed the local rows with SQL.
- The production log query (`digest-cycle`), which needs log storage. Its record field names were not seen.
- Events reaching Google: no measurement id locally.

**How the local run differed from production**
- #640: the build treats only the production host as real, so I built once with `http://localhost:5061` as the site address (a one-line local change, reverted), set the consent choice directly instead of pressing Accept, and stood in a `window.gtag` that records into `dataLayer` for the missing Google script.
- #627: I gave the local member a preferred category and set one old resource's approval to an hour ago, then undid both.
- #655: the local database has no journeys; I added one and removed it.
- #624, #666: `.click()` in the page, because headless Chrome did not scroll to the buttons. Use real clicks on production.

## Part 2, added: #636 (live since release 13, 841a4baf3)
Take the cleanup backup of part 2 (POST /api/admin/database-backups) while a GitHub preview runs (GET /api/github/contributions, read-only, started first in the same command). Both must answer 2xx. Read /api/admin operations heavyWork before and after: no new rejection for database-backup. This needs no extra production write. Exports are not used, because each one writes an audit row.
