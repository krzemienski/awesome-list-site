# Package E fix sheet (member features), HEAD 30b7b9b3b

Reading only. Nothing here was reproduced. Order: severity, then people affected.

Summary: E1, E4, E5, E6, E9, E10, H2, H3, H19, H23 and D-N1 (added by the lead) are all real by code; none rejected. New: E-N1.

## E1. A failed Pause / Resume / Unsubscribe all looks done. HIGH
1. Real. `saveQuickAction` writes `values` before the request; `onError` never puts them back; a failure does not change query data, so the effect at :139-141 does not either.
2. Member on Settings when the request fails. Rare, but they believe email is off and it is not, and "Unsubscribe all" is then aria-disabled.
3. Sign in, Settings > notifications, turn email on, Save. Block `PATCH /api/notification-preferences` in the browser. Press "Unsubscribe all". Wrong if: toggles stay on. Then GET the preferences: email still enabled.
4. client/src/components/notifications/NotificationPreferencesCard.tsx:203-216. Fix: keep the previous values of the patched keys and restore them in that mutate call's onError (keeps other unsaved edits), then invalidate the preferences query (covers a lost reply after a saved write). The email-unverified branch of onError stays. Callers: pause, resume, unsubscribeAll only.
5. One file, 286 lines. No initial JS (Settings card; lazy route assumed, check in build output).
6. Live: repeat step 3 with the block; remove block, press again, it saves. Sign-in needed.

## E5. Collection counts disagree with the rows shown. MEDIUM
1. Real. Server counts every membership row (CollectionRepository.ts:96-129); GET /api/bookmarks returns approved only (UserFeatureRepository.ts:190) and the page hides archived by default. "All saved (N)" uses `bookmarks.length`, archived included.
2. Any member with an archived bookmark, or a saved resource since unapproved or archived by an admin. Fairly common among heavy savers.
3. Create a collection, add two bookmarks, archive one. Open the collection. Wrong if: sidebar, select and header all say 1.
4. Smallest fix at the cause, client only: derive all four displayed counts (client/src/pages/Bookmarks.tsx:574, 599, 640-644, 665) from `bookmarks` filtered by collection id and the current archive filter. That list is already approved-only. `collection.itemCount` stays for analytics and dialogs. Not checked: the public share page count.
5. Bookmarks.tsx, 1268 lines. No initial JS (lazy page).
6. Live: step 3; switch to Archived bookmarks, count follows. Sign-in needed.

## E4. Finished journey still "completed" after a required step is added. MEDIUM
1. Real, not intended. The product treats `completedAt` as "every current required step is done", not a badge kept forever:
   - step removal recomputes it and clears it when not all complete (LearningJourneyRepository.ts:612-616);
   - any member progress write does the same (:800), so today the completion vanishes at the member's next click anyway;
   - only create and update of a step skip the recompute (:450-520). Found no doc or commit saying a completion is kept.
2. Members who finished a journey an admin later extends. Uncommon; shows "Completed" with under 100%, and Profile/Continue Learning show 100%.
3. Member finishes journey J. Admin adds a required step in Journey steps. Member reloads /journey/J and /continue-learning. Wrong if: completion is gone, percent matches, next step is offered. Also: make an optional step required.
4. Extract the progress loop of removeJourneyStepRowsInTx into one `reconcileProgressInTx(tx, journeyId, steps)`; call it from createJourneyStep and from updateJourneyStep (when isOptional or stepNumber changed), inside the journey lock they already hold. Callers: journeys-recommendations.ts:441,496 and two seed CLIs. Behaviour note: making a step optional can now complete a journey, as removal already does. Rows already stale stay until the next step edit or member write; no data repair planned.
5. server/repositories/LearningJourneyRepository.ts, 878 lines. Server only.
6. Live: step 3 on a QA journey, if one can be used without touching real members' progress; otherwise local only. Needs admin and member.

## D-N1. Member who changed their primary email is refused on every submission. MEDIUM (ranks after E4)
1. Real by code. The gate (catalog-contributions.ts:781-796) asks Clerk about `users.email`, written once at first sign-in (server/clerkAuth.ts ensureDbUser, existing row returned as is). The verify panel verifies the PRIMARY address (client/src/components/auth/ClerkRuntime.tsx:90-101), so the member loops. A NULL `users.email` is refused forever too.
2. Members who made a new address primary and removed the old one, through the Clerk profile (AccountSecurityCard.tsx:51). Rare; blocks submit and suggest-edit completely.
3. Local: sign in as a member with a verified address, then `update users set email='<REDACTED>' where id='<member>';`. Submit a resource, and separately suggest an edit. Wrong if: 201, not 403 email_unconfirmed. Control: a member whose primary is unverified and whose saved address is not verified still gets 403.
4. Lead's ruling: pass if the saved address is verified (as now) OR Clerk's primary is verified; never an unverified one; digest unchanged. One function in server/lib/clerkAccountLink.ts, reading the Clerk user once, that returns the verified address that passed (saved first, else primary, else null); drop `email &&`.
   [Withheld while the change is unmerged: how the submission limit could be affected.]
   The per-website limit still applies.
   Close it in the same change: when the pass comes from the primary and not the saved address, write that verified address to `users.email` before the limit runs, and use it for the request. Earlier rows join on users.id, so they are then counted under the real sender. If another row already owns the address (UNIQUE), refuse as today and log one warn line without the address. This changes the "never re-synced" comment, only on this path, and also fixes the digest panel loop for that member. NEEDS THE LEAD'S DECISION.
5. server/lib/clerkAccountLink.ts, server/routes/domains/catalog-contributions.ts (1466 lines, over 500), comment in server/clerkAuth.ts (not in my files) if the write is approved. No initial JS. Lands with H2, which touches the same handler and editWithinLimit.
6. Live: signed in; a normal audit member still gets past the gate (use QA titles and cleanup). The changed-email case only locally.

## H3. Undo restore pulls the page back after the person has scrolled. MEDIUM
1. Real. followRestoredControl (client/src/hooks/focus-handoff.ts:102-134) listens to pointerdown/keydown/focusin, not wheel or touchmove; GuestBookmarks.tsx:133-155 checks nothing. Both call focus() without preventScroll.
2. Guests and members undoing a removal on a long list when the card returns late (slow network). Uncommon.
3. Remove a bookmark far down, throttle so the restore or GET /api/resources/:id is slow, press Undo, wheel away before the card returns. Wrong if: scroll stays. Do it signed out and signed in.
4. Add wheel, touchmove and the scroll keys (PageUp/Down, Home, End, arrows) to what counts as a move in followRestoredControl. In GuestBookmarks, start `watchForMove()` when the restore is seen and call it once, just before focusing (it stops listening when called). Neighbors: use-focus-after-removal already uses watchForMove; useResourceToggle.ts:350 is the other caller.
5. focus-handoff.ts, GuestBookmarks.tsx (336). focus-handoff is shared and probably in initial JS; a few bytes.
6. Live: guest part without sign-in; member part needs it.

## H19. Private contribution searches survive sign-out in other tabs. MEDIUM
1. Real. forgetPrivateSearches runs only in the tab that signs out (useAuth.ts:24-33); sessionStorage is per tab, and the storage event only invalidates queries.
2. Members sharing a browser. Rare; privacy.
3. Tab A: search Contributions. Tab B: sign out. Tab A: read sessionStorage `private-searches`. Wrong if: it is gone.
4. In useAuth's effect, forget when the auth answer has arrived and says signed out (`data && !data.isAuthenticated`). The other tab refetches auth on the cross-tab signal, and a reloaded tab gets SIGNED_OUT, so both are covered. An expired session also forgets the search text, which is acceptable.
5. client/src/hooks/useAuth.ts (270). In initial JS; one line, private-search is already imported.
6. Live: step 3. Sign-in needed. NOTE: never press Sign out on production with the owner account.

## H2. Identical edit suggestions can both be stored. MEDIUM
1. Real. The duplicate check (catalog-contributions.ts ~1285-1300) runs before editWithinLimit takes its lock, and admins take none (server/lib/submissionGroups.ts:82-100).
2. Double submit or two tabs. Rare; the admin queue gets a twin.
3. In a signed-in page send two identical POST /api/resources/:id/edits with Promise.all. Wrong if: one 201, one 409, one row in resource_edits. Repeat as admin.
4. One fix inside the existing lock: editWithinLimit takes the advisory lock for everyone and takes a `findDuplicate` callback run after the lock and before the weekly count (order kept: 409 before 429). The route passes the fingerprint check as that callback. The read joins the transaction through the `db` proxy (server/db/index.ts:287). Only caller of editWithinLimit. submitWithinLimit unchanged.
5. server/routes/domains/catalog-contributions.ts (1466) and server/lib/submissionGroups.ts (about 190; in no package, needs the lead's yes).
6. Live: step 3 with a QA resource and qa-rows cleanup. Sign-in needed.

## E-N1. Completion date moves on every later progress write. LOW
1. Real. :800 sets `completedAt: allCompleted ? new Date() : null`, so completing an optional step, or a re-sent toggle, after finishing re-dates the completion and reorders milestones.
2. Members who tick optional steps after finishing.
3. Finish the required steps, note completedAt, later complete an optional one. Wrong if: date unchanged.
4. `current.completedAt ?? new Date()`, as the removal path does (:615).
5. LearningJourneyRepository.ts; ship with E4. Server only.
6. Live: same journey as E4. Sign-in needed.

## E6. Bulk "add tag" fails wholesale if one bookmark has 20 tags. LOW
1. Real. personalTagsSchema.parse throws inside the transaction (CollectionRepository.ts:425-444), route answers 500.
2. Only members with 20 tags on one bookmark, or over 20 after two duplicates were combined (then removal fails too). Rare.
3. Seed: `UPDATE user_bookmarks SET personal_tags = (SELECT jsonb_agg('t'||g) FROM generate_series(1,20) g) WHERE user_id='<member>' AND resource_id=<A>;` Select A and B, bulk add a tag. Wrong if: 207, B tagged, A reported.
4. In the tag loop: on add, a bookmark that would exceed PERSONAL_TAG_LIMIT goes to `failed` (new code `tag_limit`, add to BookmarkBulkFailure) and out of `succeeded`; on remove, do not apply the maximum. The client already reports "N couldn't be changed". If none succeed the route answers 400; check the message the page shows.
5. CollectionRepository.ts (618), shared/bookmarkCollections.ts (failure code; in no package). Server only unless the type is in client JS.
6. Live: needs sign-in and 20 tags on a QA bookmark with cleanup.

## E9. Streak uses the server's day. LOW (affects every member away from UTC)
1. Real. user-features.ts:822-838 uses setHours on the server.
2. Members far from UTC who save near midnight; wrong by one day.
3. Seed two bookmarks' created_at at 23:00 Monday and 10:00 Tuesday America/New_York, run the server with TZ=UTC. Wrong if: streak 2.
4. Profile sends the browser's time zone (`/api/user/progress?timeZone=`, query key unchanged so invalidations still match); the server turns each date into a `YYYY-MM-DD` key with Intl in that zone, UTC when missing or invalid, and steps back by calendar day.
5. user-features.ts (1560), client/src/pages/Profile.tsx (in no package). No initial JS.
6. Live: GET with two zones. Sign-in needed.

## E10. Other tabs keep old collection counts. LOW
1. Real. crossTabSync.ts:13-18 omits the collections key.
2. Two tabs open on Bookmarks. Cosmetic.
3. Tab A on Bookmarks, tab B removes a bookmark that is in a collection. Wrong if: A's count drops without reload.
4. Add `["/api/collections?includeArchived=true"]` to SYNCED_QUERY_KEYS. E5 already makes counts follow the synced bookmarks; this keeps the collection list itself current. Renames and creates in Bookmarks.tsx do not signal other tabs at all; not widening to that.
5. client/src/lib/crossTabSync.ts (42). Initial JS; one line.
6. Live: step 3. Sign-in needed.

## H23. Suggest Edit state follows the wrong selection. LOW
1. Real. (a) onError puts a category error on the current select even if the person changed it while the request ran. (b) The prefill effects (suggest-edit-dialog.tsx ~360-385) re-run when the parent changes and re-select a child with the old child's name, overriding an AI choice.
2. (a) members on a refused edit; (b) admins using AI analysis. Rare.
3. (a) slow the POST so it returns a category field error, change category while pending. Wrong if: no error on the new selection. (b) admin applies an AI category that has a child with the resource's old child name; whether one exists needs the database.
4. (a) in onError, set the field error only if the select still resolves to the name that was sent (`variables.data`), else use the inline message. (b) prefill a child only while the selected parent is the resource's own parent.
5. client/src/components/ui/suggest-edit-dialog.tsx (1015). Lazy or not: not checked.
6. Live: (a) member, (b) admin.

## Files
NotificationPreferencesCard, Bookmarks, GuestBookmarks, focus-handoff (client/src/hooks), useAuth, crossTabSync, suggest-edit-dialog, LearningJourneyRepository, CollectionRepository, catalog-contributions, user-features.
Outside my list, owned by no package: server/lib/submissionGroups.ts, shared/bookmarkCollections.ts, client/src/pages/Profile.tsx. JourneyDetail.tsx needs no change.
Over 500 lines: Bookmarks, suggest-edit-dialog, LearningJourneyRepository, CollectionRepository, catalog-contributions, user-features.
