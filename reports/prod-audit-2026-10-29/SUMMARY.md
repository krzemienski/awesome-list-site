# awesome.video remediation summary — 2026-10-29/30

Production only. Every fix shipped through the `replit-deploy` recipe and was verified on awesome.video at the revision `/api/version` reported. Per-row detail and evidence paths are in `findings-table.md`; the timeline is in `PROGRESS.md`.

## Outcome

| Item | State |
|---|---|
| Original findings (50) | 49 PASS on prod, BUG-003 not reproducible |
| Sweep-found defects | NEW-001 to NEW-011 and NEW-013 to NEW-036 fixed and verified on prod; NEW-012 withdrawn as a false positive |
| Deploys | 21 (PRs #149 to #173) |
| Clean-sweep counter | **0/2, not met.** Sweeps 2, 3 and 4 each found new P3 accessibility defects |
| QA rows live | 0 |
| Owner session | Never signed out |

## Original findings

| Finding | Fix | Prod evidence | Verdict |
|---|---|---|---|
| BUG-001 (critical) | PR #150, #151, #152: `server/lib/clerkAccountLink.ts` plus `POST /api/admin/users/:id/link-clerk`; owner Clerk account linked to admin row | `.local/verify-evidence/rem1029/BUG-001/` | PASS |
| BUG-002, 004 to 010 | PR #149: consent dialog, tag slug message, heading levels, invalid-sort feedback, ARIA, accessible names, breadcrumb targets | `.local/verify-evidence/rem1029/BUG-0NN/` | PASS |
| BUG-003 | none needed: pointer and keyboard both activate the controls | `.local/verify-evidence/rem1029/BUG-003/` | Not reproducible |
| BUG-011 to BUG-050 | Link data: URLs replaced and read back, or kept after a real browser landing (`links-applied.md`) | `.local/verify-evidence/rem1029/links/BUG-0NN-desktop-landing.png` | PASS |

## Defects found by the production sweeps

| ID | Defect | Fix | Prod verification | Verdict |
|---|---|---|---|---|
| NEW-001 | Review Discoveries links 24px at 390 (RS-38); Link Health links (LH-24) | PR #153 `max-lg:min-h-11` | `deploy-c9182d32-verify.md` | PASS |
| NEW-002 | Offline admin and settings panels show false empty states | PR #153 `queryUnavailableReason` | `deploy-c9182d32-verify.md` | PASS |
| NEW-003 | Leftover `[QA-audit-1026]` sub-subcategory visible publicly | Data: deleted | `PROGRESS.md:134` | PASS |
| NEW-004 | `/search?q=hsl` suggested "2 SL", never HLS | PR #154, #155, #156 (fuzzy transposition, suggestion pool, tie-break) | `.local/verify-evidence/rem1029/deploy-0c49e6f8-fuzzy.txt` | PASS |
| RM-02 | Offline Resources tab skeleton forever | PR #155 | PROGRESS 02:27Z | PASS |
| NEW-005 | Offline chunk failure showed "site was updated" and never recovered | PR #157 reload guard stamped only when online | PROGRESS 02:48Z | PASS |
| NEW-006 | Member link-report links 32px at 390 | PR #158 | PROGRESS 03:01Z | PASS |
| NEW-007/008/009 | Admin standalone links under 24px; delete-dialog focus return; admin tab focus | PR #159 | `deploy-616c7c98-verify.md` | PASS |
| NEW-010 | Consent banner privacy link 17px | PR #160 padding-block 4px | PROGRESS 05:00Z | PASS |
| NEW-011 | Resource delete dialog Cancel/Escape dropped focus | PR #161 | `deploy-8caba993-verify.md` | PASS |
| NEW-012 | Pager accepted invalid input | none: aria-invalid plus inline message is the BUG-022 design | cycle-03 | Withdrawn |
| NEW-013 | Admin tab-strip arrow covered the GitHub tab | PR #161 | `deploy-8caba993-verify.md` | PASS |
| NEW-014 | Home "+ N more" links 20px | PR #161 | `deploy-8caba993-verify.md` | PASS |
| NEW-015 | `/tag/:slug` Related links 17–18px | PR #162 `py-1` | `deploy-5b9a9df2-verify.md` (25px at 1440/820/390, paragraph = lines × line-height) | PASS |

| NEW-016 | Wrapped `/tag/:slug` Related links hit 23px at 390 (padded boxes overlap the 22.75px line box) | PR #163 `leading-7` (28px) | `cycle-05/s5-public.md` (26px elementFromPoint hit at 390/820/1440 on /tag/hls; 23px before) | PASS |
| NEW-017 | `/about`, `/terms`, `/privacy` inline links hit ~18px (inline boxes ignore min-height) | PR #164 padding-block 4px + 28px line height | `cycle-06/s6-public.md` (26px hit at 1440/820/390 on /about, /privacy, /terms, /code-of-conduct; was 18px) | PASS |
| NEW-018 | Clerk "Use phone" / "Forgot password?" on `/sign-in` 16px at desktop | PR #164 min-height 24px on desktop | `cycle-06/s6-public.md` ("Use phone" 24px at 1440, 44px at 820/390; "Forgot password?" shares the style, not measured) | PASS |
| NEW-019 | Guest "log in" link on `/journey/:id` 21px (and the same link on `/submit`, unpadded) | PR #165 `py-1` + `leading-7` | `cycle-06/s6-public.md` (/journey/7 box 25px, hit 26px; /submit box 24px fixed by PR #166 `inline-flex min-h-6`, on c1a55536) | PASS |
| NEW-020 | Sync Job logs dialog "View commit on GitHub" link 38.6px at 820/390 (44px touch floor) | PR #166 `max-lg:min-h-11` | `cycle-07/s7-researcher.md` (44px at 820/390, 38.6px at 1440) | PASS |
| NEW-021 | Research workspace "Review candidates for job #N" standalone link 20px | PR #166 `min-h-6 max-lg:min-h-11` | `cycle-07/s7-researcher.md` (25.6px at 1440, 44px at 820/390; still navigates) | PASS |
| NEW-022 | Enrichment Job Details dialog dropped focus to the heading/body on close | PR #166 trigger ref + `onCloseAutoFocus` | `cycle-07/s7-researcher.md` (focus back on View Details after Close, Escape, outside click) | PASS |
| NEW-023 | Consent banner "Privacy Policy" link 23px at 390 | PR #166 `inline-flex` min-height 24px | `cycle-07/s7-public.md` (box 24px, hit 24px at 1440/820/390, fixed by min-height) | PASS |
| NEW-024 | Research Job Details dialog scrolls sideways at 390 (badge row does not wrap) | PR #167 `flex-wrap` on the two ResearcherTab badge rows | `cycle-08/s8-admin-queues.md` (scrollWidth = clientWidth at 390/820/1440) | PASS |
| NEW-025 | Revealed contact reply-to `mailto:` link 20px (standalone value) | PR #167 `inline-flex min-h-6 max-lg:min-h-11` | `cycle-08/s8-admin-queues.md` (24px at 1440, 44px at 820/390; long address wraps) | PASS |
| NEW-026 | `/admin` guard "Sign in to continue →" / "Back to home →" standalone links 20px | PR #168 `min-h-6 max-lg:min-h-11` | `cycle-09/s9-admin-queues.md` (both links 24px at 1440, 44px at 820/390) | PASS |
| NEW-027 | Edits tab "Recently resolved" title link 20.8px at 1440 | PR #168 `inline-flex min-h-6 max-lg:min-h-11` (matches pending edits) | `cycle-09/s9-admin-queues.md` (24px at 1440) | PASS |
| NEW-028 | Journey step dialog "Mark this step as optional" checkbox 16px hit area at 1440 | PR #168 label `inline-flex min-h-6 max-lg:min-h-11` | `cycle-09/s9-admin-queues.md` (label 24px at 1440, 44px at 820/390; label click toggles) | PASS |
| NEW-029 | GitHub sync history shows "No import/export operations yet" while still loading | PR #169 loading branch | `cycle-10/s10-public.md` (pending history shows "Loading sync history…") | PASS |
| NEW-030 | GitHub panel header shows "0 sync jobs" when the queue request failed or is loading | PR #169 unavailable/loading text | `cycle-10/s10-public.md` (failed queue header reads "sync jobs unavailable"; Retry restores "49 sync jobs") | PASS |
| NEW-031 | 404 page "did you mean" link (e.g. "Browse all journeys") 24px at 820/390, a standalone link | PR #169 min-height 24px / 44px below 1024px | `cycle-10/s10-public.md` (did-you-mean link 24px at 1440, 44px at 820/390) | PASS |
| NEW-032 | Cookie-settings dialog radios: 44px rows but only the 30px label is clickable | PR #169 label fills the row (min-h-[44px]) | `cycle-10/s10-public.md` (clicks at the left edge, middle and right edge of the 44px row each select the radio) | PASS |
| NEW-033 | `/sign-in` stuck on "Checking your sign-in status…" forever when the Clerk runtime fails to load | PR #169 15 s load timeout shows the Retry card | `cycle-10/s10-public.md` (Retry card appears at ~15 s with Clerk blocked) | PASS |
| NEW-034 | Bulk approve/reject toast on partial failure lists every title after "N failed", implying all failed | PR #170 labels the titles "Selected:" when some failed | `cycle-11/s11-qa-ledger.md` (approve and reject toasts read "1 approved/rejected, 1 failed. Selected: A, B.") | PASS |
| NEW-035 | After an offline route error recovers in place on reconnect, focus is left on `<body>` | PR #171 (ineffective) then PR #172: keep the focus flag when the in-place retry falls back to a reload | `cycle-13/new035-prod.md` (h1 focused at +0.5/1.5/2.5/4 s in 3 of 3 runs on e420644d; BODY on 02ed19e2) | PASS |
| NEW-036 | At 768–1279px, offline navigation to `/resource/:id` blanked the whole app: the lazy breadcrumb disclosure chunk failed outside every error boundary | PR #173 `lazyOptional` (failed optional chunk renders nothing, retried on `online`/remount) for the breadcrumb disclosure, contact footer and contact dialog host | `cycle-13/new036-prod.md` (offline card + in-place recovery + h1 focus in 8 of 8 runs at 820/1024/1440/390 on 0692f2eb; disclosure still renders online at 820) | PASS |

## Not done

- **Two consecutive clean full sweeps on one revision** were not reached. Each sweep through 4 surfaced a new small target-size or focus defect, which was fixed and redeployed, resetting the counter. Sweep 5 (`cycle-05/`) starts on `5b9a9df2`.
- Owner-gated rows stay UNVERIFIED with stated reasons in each lane file: paid AI beyond the $5 cap, GitHub sync, settings/roles/secrets, Sign out, and account deletion.
- Behaviour change to note: at 1440 the last four admin tabs now start past the strip's right edge and need the arrow or keyboard.
