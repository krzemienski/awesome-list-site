# Independent check of Phase 4 pull requests

You did not write this code. The PR text and the lane's evidence are claims: test them, and try to break the fix.
Work only in your own worktree, .claude/worktrees/r27-v (create it once, detached; documented sandbox retry for git worktree). Port 5081, database r27_v_main, server log in $TMPDIR. Steps: LOCAL.md; account and safety rules: BUILD.md. Never edit, commit, push, merge, publish, or comment on GitHub, and leave other lanes' servers, worktrees and databases alone. Production: signed-out GET only.

For each PR:
1. Fetch it, record the head SHA and the base, and read the whole diff and the code around it, including callers.
2. On the base commit, reproduce the fault yourself with the real app. If you cannot, say so: the PR then fails as "not a proven bug", unless production evidence you can repeat shows it.
3. On the PR head, run `npm run build` and the production server, and repeat the same steps. Then test what the author did not: neighbors that share the code, bad input, empty and repeated states, a second run, and for UI both 390 and 1440, keyboard, and Back.
4. Check: the cause is fixed, not the symptom; nothing else changed; one bug per PR; no schema or migration change; cache invalidation where public data changes; authorization and input checks intact; no secret, email address or local path; no test, script or bypass added; docs that describe the behavior are still true; eslint (-f json) no worse than base on touched files. If client code changed, initial JS no larger by more than a few bytes.
5. Crawler HTML equals the hydrated page for any changed public page.
6. Re-read the PR's head SHA right before the verdict; if it moved, check the difference.
Verdict per PR: PASS or FAIL with the SHA, what you ran and saw, and each finding with file:line and how to reproduce it. A style preference is a note, never a FAIL. Anything you did not exercise is UNVERIFIED.
Write phase4/V/<PR>.md with captures beside it. Final message at most 2500 characters.
