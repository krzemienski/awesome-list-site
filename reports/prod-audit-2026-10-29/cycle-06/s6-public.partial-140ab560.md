# SWEEP 6 — public lane (S2-1), guest, https://awesome.video, rev 140ab560
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence
NEW-017 | PASS | 1440/820/390 | 140ab560 | inline links on /about, /privacy, /terms, /code-of-conduct, best-of-3 elementFromPoint, wrapped lines each measured: 26px at 1440 and 820 on every line (was 18); at 390 26px for single-line links and 43-44px for wrapped ones; identical on 3 loads; no overlapping lines
NEW-018 | PASS (partial) | 1440/820/390 | 140ab560 | Clerk "Use phone" box/hit 24/24 @1440, 44/44 @820, 44/44 @390 (was 16). "Forgot password?" only renders at the password step after an identifier is submitted (creates a Clerk sign-in attempt), so it was NOT measured
