# C22 UNVERIFIED-row brief: in-page mocks (lanes q1, q2, q3)

Most of these rows were UNVERIFIED only because `agent-browser network route --body` is not honoured. Use an in-page fetch wrapper instead: every API call in the client goes through the global `fetch` (client/src/lib/api-fetch.ts:10), so a wrapper registered before the first navigation sees all of them.

Follow PARTIALS-BRIEF.md for everything else (output format, viewport rule, safety, harness traps). This file adds the mock method and its guards.

## Method (inline JS only; no script files anywhere, including /tmp)
1. `agent-browser open` (about:blank), set the owner cookie as in PARTIALS-BRIEF.
2. GUARD FIRST, for every write endpoint the row could fire: `agent-browser network route "https://awesome.video/api/<exact path>" --abort` (full URL, never a glob). After the first page load, prove the guard with a harmless GET to the same URL from `eval` (`fetch(url).then(()=> 'LEAK', e=> 'blocked')` must say blocked). If it does not, stop the row and SendMessage team-lead.
3. CORRECTED 01:15Z (amended 02:50Z: `agent-browser --init-script <(printf '%s' "<js>") open` — process substitution, no file on disk — is accepted and simplest): agent-browser 0.27.0 has no `addinitscript` and --init-script needs a file (banned). Open a page that has not loaded the target data (e.g. /about), `eval` the wrapper there, then `agent-browser pushstate "/admin#..."`; re-open + re-inject per mocked state, never reload the target after injecting. Wrapper like:
   `(()=>{const f=window.fetch;window.fetch=async(i,o)=>{const u=new URL(typeof i==='string'?i:i.url,location.href);const m=((o&&o.method)||'GET').toUpperCase();if(m==='GET'&&u.pathname==='/api/admin/journeys')return new Response(JSON.stringify(<body>),{status:200,headers:{'content-type':'application/json'}});return f(i,o)}})()`
   Get the real response shape first (curl -s -H @$HOME/.cache/awesome-audit/owner.hdr https://awesome.video/api/... | head -c 600, or read the server route), then change only what the state needs. Delays: return `new Promise(r=>setTimeout(()=>r(f(i,o)),8000))`. Errors: `new Response('{"message":"..."}',{status:404|409|429|500})`.
4. Open the page, drive the row, measure, screenshot. `agent-browser removeinitscript <id>` and `unroute` when done; re-open the page to confirm the real state is back.

## Write rows (confirm buttons on mocked data)
- Every entity in a mock that a write could target gets a NONEXISTENT id (999990+, or `c22-mock-<n>` for string ids), so a leaked request would 404 on a row that doesn't exist. Never put a real id in a mocked list you click a write on.
- The write endpoint is guarded by the abort route (step 2) AND answered by the wrapper. Check the request log after the click: the request must not reach the network (or show as aborted).
- After the row, read back the real state the row could have touched (list counts, the audit log top rows at /api/admin/audit) and quote it.

## Verdict labels
- `PASS (client handling, server path simulated: in-page mock)` — the rendered state matched the spec.
- FAIL only if the rendered UI is wrong for the mocked state (same FAIL bar as PARTIALS-BRIEF: visible element, raw technical text in copy, focus lost to body, target <44 at 820/390).
- UNVERIFIED only with a concrete reason the mock cannot produce (e.g. needs a real device).

## Never, even mocked
Paid or global triggers stay owner-gated unless team-lead says otherwise: enrichment start, researcher launch, link-health run, validation run, export/import to GitHub, database backup create, seed/reseed. Never sign in, sign out, or submit the owner password.
