# Checkpoint 2026-11-03T01:12Z

Charter: production researcher on awesome.video runs Sonnet (orchestrator) and Haiku (scouts), then the audit/fix/redeploy loop continues toward two consecutive clean production passes. Owner asked for Sonnet+Haiku on 2026-11-02. Paid researcher runs at most one per pass, with cost logged. Never sign out the owner session.

- PR #174 merged as d4af2a16. ANTHROPIC_MODEL changed from cc/claude-opus-5 to cc/claude-sonnet-5 in .replit userenv.shared. Scouts already run on the haiku tier (FLOW_TIERS.researchScout).
- Replit workspace was reset with --keep past the empty publish commit 654dad08 to d4af2a16. Build exit 0, stamped d4af2a16. No npm install or db:push was needed, because the deps/schema diff was empty.
- publish_app on replId 71ccccc7-37f7-4f07-a880-5973ae4aa911 returned pending. Background poll bqjeljvae watches /api/version.
- Deploy evidence: e2e-evidence/replit-deploy/ (latest timestamp dir).
- Open: NEW-037, optional contact chunks never retry while online (client/src/lib/lazy-optional.tsx). Clean sweeps 0/2.
- Flag for owner: the workspace holds an untracked, git-ignored dotenv file (dated Jul 31, VITE_* site keys only) that publish snapshots include.
- Next safe action: confirm LIVE == d4af2a16, read the researcher config as admin, run a visitor smoke at 1440 and 390, then fix NEW-037.
