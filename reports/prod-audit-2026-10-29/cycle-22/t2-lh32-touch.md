# C22 lane t2: LH-32 real-touch sweep (layout is mine)

Label: **real touch input on Android emulator Chrome 109 (Pixel 3a); server writes simulated: in-page mock**.
Emulator Chrome 109 is below the site CSS floor; only touch BEHAVIOUR is judged. Width 393 CSS px, DPR 2.75.
Revision `21cc7639a01b3f554e3719931a66440ab48df322` at 15:15Z and 15:30Z (unchanged).
Owner cookie loaded from the header file (never printed). Sign out / logout never tapped. No script files written.
Touch: `adb shell input tap/swipe` only. Recorder on every control family: `pointerdown(pointerType=touch)`, `touchstart`, `touchend`, `click(pointerType=touch)`, all `isTrusted:true`.

## Guards (proved before any tap, 15:16Z; re-proved after each page loss)
- Guard 1 (fetch wrapper, injected on /about, SPA navigation only): any non-GET to link-health/run, jobs/*, remediation/apply, resources/*/ignore, link-reports/*, resources/*/link-report, check-links never reaches real fetch; answered with a mock and logged in `window.__mlog`. Also answers GETs for the running job 999990, the 2 fake reports (999990/999991, userId c22-mock-1), the ignored-state remediation GET and the resource link-report GET (null before, reported after).
  Proof: GET through the wrapper to all 8 guarded paths returned the mock; `network requests` showed 0 entries for them.
- Guard 2 (`network route --abort`): exact URLs for run, jobs/999990, remediation/apply, resources/184931 and 184997 /ignore, link-reports/999990 and 999991/c22-mock-1, resources/190924/link-report, check-links. The glob attempt (`*`) did NOT block (HEAD returned 405/200), so I unrouted and used exact URLs. HEAD via the saved original fetch: all "blocked". Only 184931 and 184997 were tappable for ignore.
- Re-proof events: (1) Chrome crashed ("keeps stopping") at 15:17Z after a first tap, cookie lost, app restarted, cookie reloaded, wrapper + both guards re-proved. (2) A pull-to-refresh from a flick to the top of the page reloaded the page at 15:23Z and wiped the wrapper (abort routes stayed); re-injected and both guards re-proved before any further tap. (3) The reduced-motion reload at 15:29Z: re-injected and re-proved.
- After every write-capable tap `network requests` showed no POST/PUT/PATCH/DELETE to a guarded path; `__mlog` held each call. The log at the end lists only my aborted HEAD proofs.
- One unguarded real POST: `POST /api/interactions` 201 on opening /resource/190924 (the site's own view tracking, not a guarded path, not caused by a tap on the report controls).

## Per control family (393 px)
| Family | Tapped / swiped | Result | Focus after close | Events |
|---|---|---|---|---|
| Admin tab strip | swipe x6 (scrollLeft 0 to 1243), tap "Link Health" (120x44) | strip scrolls; tab selected, hash `#linkhealth` | n/a | pointerdown:touch, touchstart, touchend, click:touch, trusted |
| Page vertical swipe | slow swipes and flings, ~30k px page | scrolls both ways | n/a | touch |
| More disclosure | tap More (52x44) | `aria-expanded` true, label "Less", Problem Links list opens | stays on button | click:touch |
| More collapse | tap Less (normal motion) | collapsed, `aria-expanded` false | button | click:touch |
| Trend chart | tap a data point (circle) | tooltip visible: "Aug 4, 2026 ... Healthy 98.0% Broken 1.3% ..." (tap reaches it) | n/a | pointerdown/click:touch on `circle` |
| Report status (select) | tap trigger, tap Resolved, then Open | options 44px tall; Resolved shows "No resolved reports."; Open restores both | trigger | touch |
| Run full check | tap (113x44), dialog "Run link health check?", Cancel (312x44) | dialog closed, no POST | Run full check button | touch |
| Run full check, confirm (mock) | tap Run check | POST /link-health/run intercepted (log 15:22:47Z); banner "Scan #999990 running, 0 of 4,100 (0%)"; status mocked to processing -> "812 of 4,100 (20%)" | Run full check button | touch |
| Cancel running scan | tap button, dialog "Cancel the running scan?", tap Cancel scan | DELETE /jobs/999990 intercepted (15:25:41Z); banner gone, cancelled state shown | H1 (heading) | touch |
| Remediation vertical swipe | swipe through 172-row list | scrolls | n/a | touch |
| Remediation Apply (mock) | Apply 29 changes, Cancel; again, Apply changes | Cancel: dialog closed, no POST. Apply: POST /remediation/apply intercepted; toast "Remediation applied, 2 of 3 changes made" | Cancel: Apply button. Apply: H1 | touch |
| Link is fine (mock) | horizontal swipe table scrollLeft 0 to 599 to reach the 92x44 button, tap on 184931 | POST /resources/184931/ignore {ignored:true}; row removed (172 to 171); "Marked fine by an admin (1)" appears | BODY (button removed) | touch |
| Resume checks (mock) | tap summary (280x20), then Resume checks (124x44) | POST ignore {ignored:false}; row returns (172), disclosure gone | BODY (button removed) | touch |
| Recent failures table | swipe left | scrollLeft 0 to 209 (scrollWidth 800, clientWidth 320) | n/a | touch |
| Link reports tabs/actions (mock) | Resolve on 999990, Dismiss on 999991 (both 44px high) | PATCH {status:resolved} then {status:dismissed} intercepted; list updates, count "1 open" then "No open reports." | BODY (buttons removed) | touch |
| Member report (mock) | /resource/190924: tap "Report broken link", type note, Back key hides keyboard, Cancel; reopen, Send report | Dialog opened, focus on textarea. Cancel closed it. Send: POST /resources/190924/link-report intercepted with the note; button becomes "Link reported" (`aria-pressed` true) | Report button, both times | touch |

## Reduced motion on touch (15:28-15:30Z)
`animator_duration_scale 0` (read back 0), reload /admin#linkhealth: `matchMedia('(prefers-reduced-motion: reduce)')` = true. More expanded by touch: 0 running animations (`document.getAnimations()`). Run full check dialog open: computed animation/transition duration 1e-05s, 0 running animations, Cancel closed it, focus returned to the button. Restored with `animator_duration_scale 1`, read back `1`.

## Observations and one real defect
1. DEFECT (touch reach): with the consent banner showing, at max scroll with More expanded, "Less" sits at CSS y 693-737 and the banner covers y ~603-760. A tap on it (15:29Z, physical 127,2031) landed on the banner `DIV`, not the button (`elementFromPoint` = `system-consent-banner__inner`, `aria-expanded` stayed true). Repeated swipes could not move the page further (scrollY pinned 30092). The same control was reachable earlier in the first (normal-motion) run (sy 30424, hit true) because the expanded page was taller there, so it depends on layout height; the page has no bottom padding that keeps the last control above the fixed banner. Workaround: dismiss the banner or reload. I did not tap Decline (it changes consent state). Because of this I could not do the collapse tap under reduced motion; collapse under touch was proved under normal motion.
2. The report-dialog note is not cleared on Cancel (reopened dialog held "c22 mock 404c22 mock 404"). Minor, not a touch fail.
3. The Android keyboard covers Cancel/Send when the note field is focused (expected, as in t1); Back hides it without closing the dialog.
4. Focus after destructive confirms falls to BODY or H1 when the tapped button is removed (Link is fine, Resume, Resolve, Dismiss, Cancel scan, Apply). Observation, not a fail.
5. "Marked fine" summary is 20 px tall (below 44 px target) but taps fine.
6. Pull-to-refresh at page top reloads the app and clears in-page state (browser behaviour, not a site defect).

## Verdict: LH-32 touch sweep: **FAIL (low)** on one repro
Repro: /admin#linkhealth at 393 px, consent banner not dismissed, tap More, scroll to the page end, tap "Less". Observed: tap hits the consent banner, panel stays expanded. Expected: the control is tappable (page padded above the fixed banner, or banner not covering the last control).
Everything else in scope passed by real touch (events pointerType touch, isTrusted true) against the mock: More expand and collapse, trend point tooltip, Report status filter, Run full check Cancel and confirm with started and processing banners, Cancel running scan, remediation scroll, Apply cancel and confirm, Link is fine, Resume checks, Recent failures horizontal scroll, link-reports Resolve and Dismiss, member report flow, tab-strip swipe. Reduced motion on touch: expand and dialog open/cancel confirmed; collapse under reduced motion UNVERIFIED (blocked by the defect above).
Label: real touch input on Android emulator Chrome 109 (Pixel 3a); server writes simulated: in-page mock.

## Read-backs (curl, 15:30:47Z) vs baseline 15:14Z
- link-health status job id: 14 completed (unchanged)
- remediation: ignored 0, plan.actions 172, mode apply, counts rewrite-url 29 / review 137 / watch 6 (unchanged)
- link-reports open: `{"reports":[],"openCount":0}` (unchanged)
- /resources/190924/link-report: `{"report":null}` (unchanged)

## Screenshots (e2e-evidence/c22/touch/)
LH-32-00-admin-start.png (Chrome crash dialog), -01-admin, -02-tabstrip-swiped, -03-linkhealth-tab, -04-remediation-top, -05-apply-dialog, -06-apply-confirmed-mock, -07-remediation-rows, -08-remediation-hswipe, -09-link-is-fine, -10-reports-open, -11-cancel-scan-mock, -12-table-hswipe, -13-more-expanded, -14-trend-before, -15-trend-tap, -16-report-dialog, -17-report-sent-mock, -18-rm-more-expanded (.png each).

## Cleanup
animator_duration_scale back to 1 (read back 1); abort routes removed; agent-browser session t2 closed; emulator left running.
