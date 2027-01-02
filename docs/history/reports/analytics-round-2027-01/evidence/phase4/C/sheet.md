# Lane C fix sheet: sign-in, submit, messages and jobs

Read at 30b7b9b3b. Code reading only: **nothing here has been run**. "Real" means the code path allows it. The reproduction steps are untried.

Sizes (lines): digestService 1433, researchService 1797, syncService 1620 (Lane D), SubmitResource 1103, seed 693, Contributions 1003 (not edited); CustomSignIn 445, toaster 229, url-filter-state 58, researchAudit 38, enrichmentSave 255, enrichmentAgent 274.
Initial JS: server files none. `CustomSignIn` and `SubmitResource` are lazy chunks. `toaster.tsx` is in the initial bundle (`app-providers.tsx:12`), a few bytes. `url-filter-state.ts` is shared by lazy pages.

No new N-faults found.

## 1. E11 · High · Digest worker loops for ever at 250+ email subscribers
1. **Real.** `digestService.ts:522-526`: `and(sql\`email = true OR in_app = true\`, gt(userId, cursor))` adds no brackets round the raw chunk, so it reads `email OR (in_app AND id > cursor)`. With 250+ email users a page is eventually the same 250 rows, the cursor stops moving and the `< 250` break never fires.
2. Every digest recipient, once the threshold is reached. `digestScheduler` keeps `running` true, so nothing is dispatched, recovered or cleaned until a restart, then it happens again. Latent: the production count was not read. High.
3. Empty local DB, no real addresses (the hang is before any send):
   `INSERT INTO users(id,email) SELECT 'qa'||g, 'qa'||g||'@example.com' FROM generate_series(1,251) g;`
   `INSERT INTO notification_preferences(user_id,email_digest_enabled) SELECT id,true FROM users WHERE id LIKE 'qa%';`
   Start the server, wait POST_BOOT_DELAY_MS plus 2 minutes. Wrong: "Digest cycle started" with no "Digest cycle finished", and one CPU/DB query repeating. Fixed: "finished", 251 `digest_jobs` rows.
4. Replace with `or(eq(emailDigestEnabled,true), eq(inAppEnabled,true))`. Only caller: `runDigestCycle`. The other raw `OR` chunk in the file (`:1198`, cleanup) is alone in its `where`, so it is safe.
5. `server/services/digestService.ts` (over 500).
6. `/api/version`, then logs show "started" and "finished" after boot. No sign-in (log access only).

## 2. E12 · Medium · "New for you" misses resources approved after submission
1. **Real.** `digestService.ts:356,360` filters and sorts on `createdAt`; approval sets `approvedAt` (`resourcePublication.ts:117`); the home feed uses `coalesce(approvedAt, createdAt)` (`home-feed.ts:27`).
2. Digest members with "new resources" on, for anything that waited in moderation longer than the cadence (or part of it). Medium.
3. Member: one preferred category C, weekly, new resources on. `INSERT` a pending resource in C with `created_at = now() - interval '10 days'`; approve it in admin; open the digest preview. Wrong: absent. Fixed: listed. Control: an old row approved 10 days ago stays out.
4. In `selectNewResources`: filter `or(gte(approvedAt,cutoff), and(isNull(approvedAt), gte(createdAt,cutoff)))` (keeps column date encoding) and order by `desc(coalesce(approvedAt, createdAt)), asc(id)`. Callers: `selectDigestContent`, so preview and delivery both. Card copy ("same rules as delivery") stays true. Side effect: a row archived and re-approved counts as new again, as on the home feed.
5. `digestService.ts`.
6. Preview as a signed-in member (sign-in needed). Read only.

## 3. H8 · Medium · Refused submit field can stay off screen
Two causes.
**8a, timing.** 1. **Real.** `SubmitResource.tsx:277-278` calls `form.setFocus` then rAF; react-hook-form 7.91.0 focuses inside `setTimeout` (`index.esm.mjs:3693`). A frame can run first, so it measures the old `activeElement` (wrong field, or none).
**8b, keyboard.** 1. **Only a device can tell.** `:285` compares with `window.innerHeight`, which a phone keyboard does not shrink; `block:"center"` can also sit under it.
2. Members on `/submit` whose field is refused, mostly on phones. Medium for 8a, low for 8b.
3. Signed in locally, 390x667. Submit a valid form whose title exactly matches an approved resource (server answers 409 with `fieldErrors.title`, `catalog-contributions.ts:878-884`; no blocking needed). Press Submit with the pointer. Wrong: page stays at the bottom, title message not visible. Repeat 5 times, it is a race. 8b: same on a real phone with Enter from the keyboard.
4. `showField`: `form.setFocus(name); window.setTimeout(() => requestAnimationFrame(...))` (queued after the library's timer). 8b: bottom edge = `visualViewport.offsetTop + visualViewport.height` (fallback `innerHeight`), and use `block:"start"` (the root `scroll-padding-top` clears the header). Callers of `showField`: `onInvalid` (:300), duplicate URL (:624), server field errors (:644).
5. `SubmitResource.tsx` (over 500, lazy).
6. Duplicate-title submit with a QA account (sign-in needed; a refused submit writes nothing).

## 4. H9c · Low · "Back to sign in" / "Use a different email" dead while offline
1. **Real.** `CustomSignIn.tsx:275-281` sends `startOver` through `run`, which returns early offline (`:123`). Clerk's `reset()` makes no API call (`@clerk/shared` `signInFuture.d.ts:602`).
2. Anyone on a code or new-password step who loses the network. Rare.
3. Reach the email-code step (local Clerk), set the browser offline, press "Use a different email". Wrong: nothing happens.
4. Do not wrap `startOver` in `run`: `if (busy) return; setProblem(NO_PROBLEM); await signIn.reset(); returning.current = true; setStep("credentials"); setPassword("");`. Buttons: `CodeStep.tsx:78`, `CustomSignIn.tsx:416`.
5. `CustomSignIn.tsx` (lazy).
6. Same steps on production signed out; a sign-in code email is needed to reach the step (audit member).

## 5. H9a · Low · Password or code can be sent while a provider redirect is leaving
1. **Real.** `startOAuth` → `run` clears `busy` once `sso()` resolves, while `redirecting` stays set until the page leaves or 15 s. `submitPassword` (:185) and `startCode` (:206) check only `busy`. Provider buttons are already disabled (`OAuthButtons.tsx`).
2. A visitor who presses two methods quickly on a slow link. Rare.
3. `/sign-in` signed out, slow-3G throttle, press "Continue with Google", then "Email me a sign-in code" with an address filled. Wrong: a second `POST …/sign_ins` in the network log. Fixed: none.
4. `if (busy || redirecting) return;` in both; `aria-disabled={busy || redirecting !== null}` on the three form buttons.
5. `CustomSignIn.tsx`.
6. Step 3 on production, signed out.

## 6. H9b · Low · Invite link opened offline is not applied on reconnect
1. **Real, very narrow** (the page must load, then be offline when the effect runs). `:171` sets `ticketTried` before `run` returns early (`:123`).
2. Invited existing accounts on a flaky network. Reload recovers.
3. `/sign-in?__clerk_ticket=dummy` with an init script that makes `navigator.onLine` false, then true plus an `online` event. Wrong: no ticket request. Fixed: one (a dummy ticket shows an error, which is enough).
4. In the effect, before `ticketTried.current = true`: if offline, add a once `online` listener that bumps a retry state (in the deps), and return its cleanup.
5. `CustomSignIn.tsx`.
6. Step 3 signed out on production.

## 7. H11c · Low · Toast covers a tapped button (Safari, iOS)
1. **Real in code; needs WebKit to see.** `toaster.tsx:131-134`: a click that focuses nothing leaves `focused === body` and `lastUsed` null or stale, so `place()` returns before it looks at `pressed`. (Threads T199, T201, T215: one cause.)
2. Safari and iOS users whose press raises a toast near the bottom right. Low.
3. Safari/WebKit 390x667, fresh load, scroll so a toast-raising button (resource "Share" with `navigator.share` absent) is in the bottom corner, click it. Wrong: toast over the button.
4. In the click handler (:171-173): `if (pressed) lastUsed = pressed;`.
5. `toaster.tsx` (initial bundle).
6. Same on production `/resource/:id` signed out in WebKit.

## 8. H11a · Low · A replacing toast drops keyboard focus to the page
1. **Real in code; browser must confirm.** `TOAST_LIMIT = 1` (`use-toast.ts`): the new toast unmounts the focused one, so by the effect `activeElement` is body and `toaster.tsx:72` returns.
2. Keyboard users who are on a toast button when another message arrives. Rare.
3. Signed in: remove a bookmark (Undo toast), Tab/F8 onto Undo, then make a second toast arrive (remove another via a delayed request). Wrong: `document.activeElement === body`.
4. Keep an `insideRef`: true on region `focusin`; false on a `focusout` with an outside `relatedTarget` or an outside `pointerdown` (null `relatedTarget`, from removal, keeps it). Line 72: continue if focus is inside, or it is body and `insideRef` is true.
5. `toaster.tsx`. `focus-handoff.ts` is Lane E; no edit needed.
6. Sign-in needed.

## 9. H11b · Low · Focus return skips some neighbours
1. **Real, little effect** (falls back to the page h1). `toaster.tsx:13` `CONTROLS` can pick a disabled select/textarea and omits `summary`, `[tabindex]`, `[contenteditable]`.
2. Keyboard users, rare.
3. Needs a removed opener beside only such controls; no natural page found. Check by reading.
4. Add `:not([disabled])` to select and textarea, add `summary, [tabindex]:not([tabindex="-1"]), [contenteditable]`.
5. `toaster.tsx`. 6. None practical.

## 10. H10 · Low · Provider timeout scrolls away from the field being typed in
1. **Real.** The timeout (:323-327) sets `problem.global`; the effect (:96-98) always scrolls to the alert.
2. Phone visitor who starts typing during a redirect that never happens. Rare.
3. `/sign-in` 390x500, block the provider navigation so the page stays (or hang `sso`), press a provider, type in Email for 15 s. Wrong: page jumps to the box.
4. In the timeout callback set a ref `quiet = document.activeElement instanceof HTMLInputElement`; the scroll effect skips once when set. Do not skip for all inputs: an Enter submit keeps focus in a field and needs the scroll. The alert is still announced.
5. `CustomSignIn.tsx`.
6. Production signed out with the request blocked.

## 11. H1 · Low (was High) · Seeded empty tag list treated as a person's choice
1. **Real in code; production exposure needs the database.** `seed.ts:624,628` writes `tags: project.tags ?? []`; `enrichmentSave.ts:129` and `enrichmentAgent.ts:125` treat any array as chosen.
   **Which rows can hold an unchosen `[]`:** only seed rows whose source entry had no tags (they carry `metadata.sourceCategories`). Today's default seed source has **2011 of 2011 projects with non-empty tags** (fetched now), so it makes none. Left: a custom `SEED_SOURCE_URL`, or an older version of that file (not checkable).
   Other writers: admin editor create sends `{featured}` only (no key); member form omits the key when empty; GitHub import, researcher approval and reconcile write none; enrichment requires 3-5 tags. Person writers of `[]`: an approved edit (`resource_edits.proposed_changes ? 'tags'`) and an API call with `metadata.tags: []`.
2. Admin running enrichment; visitors see no tags on those rows.
3. Count first: `SELECT count(*) FROM resources WHERE metadata->'tags'='[]'::jsonb AND metadata ? 'sourceCategories';`. Local: empty DB, `SEED_SOURCE_URL` a local JSON with one project lacking `tags`, enrich (paid AI call). Wrong: saved `[]`, outcome "kept".
4. (a) `seed.ts`: omit the key when empty (both places, :624 and :628). (b) For rows already seeded: in the facts query add `tags_by_person` = approved edit with `proposed_changes ? 'tags'`, or a `resource_audit_log` row with `performed_by` set, action `updated`, and `changes->'metadata' ? 'tags'`. Unchosen = `tags = []` AND `metadata ? 'sourceCategories'` AND not `tags_by_person`. Carry that on `BatchItem` so `enrichmentSave.ts:129` uses it too. Every other `[]` stays respected. The admin-update signal is broad (an editor save copies the stored list), which errs towards keeping `[]`. If the production count is 0, ship (a) only and skip (b).
5. `seed.ts` (over 500), `enrichmentAgent.ts` (in no lane's list; claim it), `enrichmentSave.ts`.
6. Admin: the count above (database), no sign-in needed for a public tag spot check. No reseed on production.

## 12. H16 · Low · Research closing audit row missing or doubled
Causes:
- **16a missing on cancel of an ownerless job. Real.** `cancelJob` (`researchService.ts` ~1500) flips the row; no local worker means nobody records, and the sweep ignores `cancelled`. Note the sweep runs only at startup (`routes.ts:363`).
- **16b doubled. Real.** A stalled worker reclaimed by admission (:1124) or the sweep still records in its `.then`/`.catch` (:1224, :1266); `researchAudit.ts:20` always inserts.
- **16c missing if the process dies or the insert fails between status flip and audit (T133).** Real but a millisecond window plus a logged error; **no change** (making it atomic would let an audit failure block admission, which the code refuses on purpose).
2. Admin reading the audit log. Rare.
3. 16a: insert a `research_jobs` row `status='processing'`, `worker_id='gone'`, fresh `heartbeat_at`; `DELETE /api/researcher/jobs/:id` as admin; count `resource_audit_log` rows with `action='research_finished' AND changes->>'jobId'=…`. Wrong: 0. 16b: by reading; a live repro needs a paid run stalled past the stale limit.
4. `recordResearchFinished`: in one transaction take `pg_advisory_xact_lock(hashtext('research_finished'), jobId)`, return if a row for that jobId exists, else insert. `cancelJob`: `if (changed && !this.activeJobs.has(jobId)) await recordResearchFinished(jobId)` inside try/catch. The log stays append-only; on 16b the first row's usage figures stand (T135, not mine).
5. `researchAudit.ts`, `researchService.ts` (over 500). Watchdog unchanged.
6. Admin only: after the next real run, exactly one `research_finished` row.

## 13. H15 · Low · Cancelled run records a `run_error` trigger
1. **Real.** `researchService.ts:1459`.
2. Admin reading phase history (no client code reads the trigger by name).
3. Start a run, cancel, read the job's phase events. Wrong: `trigger: "run_error"` with outcome `cancelled`. Needs a run (paid, or a gateway that hangs).
4. `cancelled ? 'run_cancelled' : runError ? 'run_error' : 'run_ended'`. Neighbour `:1304` (setup failure) unchanged.
5. `researchService.ts` (over 500).
6. Admin, on the next cancelled run.

## 14. H17 · Low · For Lane D: failed status write adds a second failed queue row
1. **Real.** `syncService.ts:874-875` (inside the import `try`) calls `updateGithubSyncStatus` after the row was already inserted as `failed`; if it throws, the catch (~:917-926) inserts another and the history row is rewritten as a thrown failure.
2. Admin, GitHub sync history. Needs a DB fault. Rare.
3. Local DB: trigger raising on `UPDATE` of `github_sync_queue` when `NEW.status='failed'`, plus a trigger raising on `INSERT` into `resources` so the import ends `failed` without throwing; run an import. Wrong: 2 failed rows.
4. Wrap :875 in try/catch that only logs (same as `saveSyncHistory` just below). Wrap :926 too: a throw there skips the history row and rejects the method. The row keeps `status='failed'` without `errorMessage`/`processedAt` in that case. Callers with `queueRowOwnedByCaller` (:507) are unaffected.
5. `server/github/syncService.ts` (over 500). **Lane D edits.**
6. Normal import still shows one row. Admin.

## 15. H20 · Low · Legacy `?q=` rewrite drops `#fragment`
1. **Real.** `url-filter-state.ts:37-38` builds pathname + query only.
2. Member with an old `?q=` link that also has a hash. Almost nobody (no in-app link targets the two ids).
3. Signed in: `/contributions?q=x#timeline-heading`. Wrong: hash gone.
4. Append `window.location.hash` to both `next` and `current`. Used by Home, Search, Categories, Journeys, Bookmarks, Profile, Advanced, category explorer: filter writes then keep a hash, which is normal browser behaviour.
5. `url-filter-state.ts`.
6. Sign-in needed (`Contributions` is behind AuthGuard).

## Rejected
- **T216 (part of H11), "pressed" never cleared:** the only effect is a toast lifting to avoid a button that is still on screen and that it would otherwise cover. No visible harm. No change.
- **H16c (T133):** see entry 12.

## Phase 1 gaps that can be driven signed out (not yet run)
Use `B=(agent-browser --session r27-C)`, set the viewport, assert `innerWidth`, wait for `#ssr-seo-hold` to go. GET only on production.
1. **Delayed API:** agent-browser has no delay; use chrome-devtools `emulate` network "Slow 3G" in a new page. Open `/`, `/category/<slug>`, `/search?q=ffmpeg`, `/resource/<id>`, `/journeys`. Screenshot at 1 s and 10 s: skeleton, no zero counts, no shift, no double rows.
2. **Offline:** load `/`, then `$B set offline on`; click a category, a pager, run a search, open a resource; expect offline notice plus Retry. `$B set offline off`, press Retry, content returns. Also Back while offline.
3. **Exports:** `/advanced?tab=export` (confirm the tab param). For each `button-format-{markdown,json,csv,pdf,html,yaml}` click, then the "Export N Resources" button with a download directory set; check file opens, row count equals the summary, category names. Then "Clear All" (button disabled with reason), one category only, and each of the four option checkboxes off.
4. **Clipboard:** `/resource/<id>`, press `button-share` with `navigator.share` removed by init script; expect toast "Link copied"; read back via a page eval of `navigator.clipboard.readText()` with clipboard permission (or wrap `writeText` to record the argument). Then make `writeText` reject: expect "Unable to copy". Bookmark and API-key copy need sign-in.
5. **Search facet clicks:** `/search?q=video` at 1440: click one value in each of `facet-category-*`, open Subcategory and Sub-subcategory, `facet-provider-*`, `facet-format-*`, `facet-skill-level-*`, two Tags. After each: count equals the facet's number and `GET /api/resources` total, URL updated, chip shown; remove by chip, Back, Forward, `button-clear-filters`. At 390: `button-open-filters`, same inside the sheet, close returns focus to the trigger.
6. **Full Tab order:** on `/`, `/search?q=video`, a category page, a resource, `/advanced`, at both widths: press Tab to the end, logging `document.activeElement` tag, name and rect each time. Flag focus on hidden or off-screen items, no visible ring, order that jumps back, traps; then Shift+Tab, and the drawer and search dialog (Escape returns focus).
