# Prove the #320 fixes on production (PRs #351 and #352, deploy 2a6eafa1)
Goal (owner brief): zero known production defects. A fix counts as done only when it is proven on the live SHA in a real browser.
Precondition: `curl -s https://awesome.video/api/version` returns 2a6eafa1…. Record the SHA at the start and at the end.
Repro recipes and pre-fix numbers: /Users/nick/Desktop/awesome-list-site/audit/20261108T1819Z/probe-320.md. Read it first.

Rules:
- Never read .env.
- Never click any Sign out control.
- No production writes, except your own localStorage draft for D9 and one preferences reset for D9 (see below).
- Credentials are in ~/.cache/awesome-audit/{audit-admin.env, member.env}. Read the password once with the Read tool and pass it only as the fill value. Never echo it, write it down or repeat it.
- No /tmp scripts.
- Use only your own isolated chrome-devtools pages.
- Use emulate for 390x844 (mobile, DPR 3) and resize_page for 1280.
- Put evidence in /Users/nick/Desktop/awesome-list-site/e2e-evidence/20261108T1819Z/prove-320/.
- Append one row per check to /Users/nick/Desktop/awesome-list-site/audit/20261108T1819Z/matrix-fixes.tsv. Columns: id, check, width, sha, PASS|FAIL, evidence, note.

## Admin (audit admin)
- **D10a.**
  1. On /admin#audit with no resource filter applied, block the audit-logs request: use network emulation if it supports URL blocking. If it doesn't, use a navigate_page initScript that rejects fetches to /api/admin/audit-logs.
  2. Expect: the error banner shows NO "Your filter is still applied".
  3. Apply a resource-id filter, then block again.
  4. Expect: the note shows.
- **D10b.**
  1. Load /admin#export fresh with a buffered layout-shift observer installed via initScript.
  2. Expect: no counted shift (hadRecentInput false) from the link-check card area. The pre-fix value was 0.1005, with the cards moving y 379 to 619.
  3. Report each entry and its source node.
  4. Do this at 1280 and at 390.
- **D13.** If the pending-edits queue has an item, read the class on the diff span. If the queue is empty, record "code-only".

## Member (audit member)
- **D9.**
  1. In the member page, set localStorage `awesome-video-onboarding-draft-v1` to a VALID draft: {userId: <the member's user id, read from /api/auth/user>, values: the member's current values, or the defaults with all five keys, step: 2, revision: null}.
  2. Load /onboarding and confirm it opens at step 2. This shows the draft is accepted.
  3. Go to /settings and use "Reset preferences". This is a real reset of the member's learning preferences; they are already null, at revision 69, so it is net-zero.
  4. Load /onboarding again. Expect step 1, with the draft key removed from localStorage.
  5. Then set a MALFORMED draft (values: {}) and load /onboarding. Expect the page to render normally, not the error boundary, and the key to be removed.
- **M-2.**
  1. On /settings, block /api/user/preferences.
  2. Expect: the Home layout control has neither option selected, is disabled, and shows "We couldn't load your saved home layout…".
  3. Unblock, reload, and expect the saved layout to be selected again.
  4. Do this at 1280 and at 390.

## Visitor (signed out)
- **D11a.**
  1. Use Slow 4G with the API held, via an initScript that delays fetches to /api/awesome-list/listing by 4 s.
  2. Open a category with a SHORT name and one with a LONG name (one that wraps to 2 lines at 390). Pick them from /categories.
  3. While loading: no blank band. Measure the gap between the bottom of the last header skeleton row and the first card skeleton.
  4. When content lands: counted CLS from a buffered observer, at 1280 and at 390. Expect < 0.1.
  5. Report each shift entry with its node and rect if any appear.
- **D11b.** Go home, then do an SPA navigation to a resource with the /related fetch delayed 4 s. Expect three visible skeleton bars under "More like this" (height > 0) at 1280 and at 390.

Report PASS/FAIL per row with evidence paths, the SHA at the start and the end, and anything UNVERIFIED with the reason. If D11a counts CLS ≥ 0.1 at 390, give the loaded header's measured height for the short and the long category. That number sizes the follow-up fix.
