1. **A standing prohibition on product infrastructure should not be stretched to cover the session's own coordination.**
   - Principle: When the user bans a class of thing (here, crons, self-heal and ops monitors in the product), scope the ban by what it protects. Do not read it as banning the agent's own working loop. A wrongly widened ban silently disables a required behavior, and the unchecked claim then gets repeated as policy.
   - Evidence: At turn ~334 the lead said it would skip the check-in loop because of the "no crons" rule. The stop-hook reflection later forced the correction ("That rule is about product infrastructure on the site, not a session check-in while agents work"). The ~10-minute check-in job was then created and logged under Decisions.
   - Routing: `/Users/nick/.claude/plugins/cache/proofpunk-v7/proofpunk/7.0.1/skills/pp-orchestrate/SKILL.md`. Add a note to the lead-presence or check-in section: standing "no crons" or "no self-heal" rules apply to what ships in the product, and the lead's own recurring check-in is mandatory regardless.

2. **Facts that rest on a weak source must be labelled UNVERIFIED when written, not stated as fact.**
   - Principle: A commit message is a claim, not evidence of runtime state. If a brief or ledger cites a fact whose only source is prose written by someone else, write it as "unverified, probe X" and assign the probe.
   - Evidence: The lead wrote "runs on a Clerk sk_test instance" into `s4-prod.md`, based only on a commit message. The reflect pass caught it, and a `sed` replaced it with "UNVERIFIED, S4 to probe".
   - Routing: `/Users/nick/.claude/plugins/cache/proofpunk-v7/proofpunk/7.0.1/skills/pp-orchestrate/SKILL.md`. Add a rule to the brief-writing section: any fact derived from commit or PR text must carry a source tag and a probe owner.

3. **When an MCP server drops, probe it live and wait for it to reconnect before asking the user to re-authenticate.**
   - Principle: "Connection refused" can come from a transient reconnect. A live probe (config, DNS and HTTP check, then the tool-search reload) resolves it faster than escalating. Put a re-auth question to the user only after the probe shows an auth error.
   - Evidence: At turn ~1321 the lead said "Replit MCP refuses connections" and re-probed. The config was fine, DNS resolved, and replit.com returned 200. The user asked "do you need me to reauth replit?" and `/mcp reconnect` failed. Replit then "reconnected on its own" at ~1501, and the lead said "you don't need to re-auth".
   - Routing: `/Users/nick/.claude/plugins/cache/proofpunk-v7/proofpunk/7.0.1/skills/pp-unstick/SKILL.md`, "Before calling anything blocked". Add an MCP-disconnect recipe: check config, check DNS, wait for tool-search to list the tools again, retry once, and never surface a re-auth ask while the server is mid-reconnect.

4. **Identifier types that look alike are a recurring trap: resolve the ID the API expects, and record the mapping.**
   - Principle: A deployment ID and an app (repl) ID are different, though both are UUIDs. Take the ID from the system that owns it (here, the SSH user), and write the verified mapping into the evidence or skill.
   - Evidence: The lead called `get_publish_status` with `b112b7e1...`, which was the deploymentId from earlier deploy evidence, and got "No Replit app matched this ID". It then used `71ccccc7...`, the SSH user ID, which worked ("That cached ID was wrong").
   - Routing: `/Users/nick/Desktop/awesome-list-site/.claude/skills/replit-deploy/SKILL.md`. Add a line: for the Replit MCP, `replId` is the SSH user UUID. A deploymentId is returned by `publish_app` and cannot be passed back as `replId`. `search_apps` by URL returned `{"apps":[]}`.

5. **A scripted log-capture bug comes from the shell the multiplexer actually spawns, not the shell you assume.**
   - Principle: When delegating a command run inside tmux, make the shell explicit (`bash -c`, `${PIPESTATUS[0]}`). Do not assume zsh semantics or the user's login shell.
   - Evidence: The builder's `w1-build.log` ended with an empty `EXIT=`. The lead diagnosed zsh `pipestatus`, but the builder had found that tmux ran the command under `sh`. It had already reran the build under `bash -c` with `${PIPESTATUS[0]}` and got `EXIT=0`.
   - Routing: `/Users/nick/.claude/plugins/cache/proofpunk-v7/proofpunk/7.0.1/skills/pp-orchestrate/SKILL.md`, brief template. Add: "Wrap exit-code capture in `bash -c`; confirm the log has a non-empty EXIT before citing it." Also, before sending a correction, read the lane's latest file state, because the builder had already fixed it.

6. **Idle finished lanes should be shut down in the same turn their result is read.**
   - Principle: Reading a lane's report and shutting it down (or giving it the next task) are one atomic step. Idle agents hold slots and invite the user to nag.
   - Evidence: The user said "remember to shutdown idle teammates or keep them busy" at ~817. The lead then shut down s2/s5/s3/s4/w1 as each reported, and saved the rule. The ~2-lane cap meant S3 and S1 queued behind idle lanes until then.
   - Routing: `/Users/nick/.claude/plugins/cache/proofpunk-v7/proofpunk/7.0.1/skills/pp-orchestrate/SKILL.md`, "agent management" or the wave section. Add: on each idle notification, read the output file and in the same turn either send `shutdown_request` or dispatch the next brief. Idle lanes count against the concurrency cap.

7. **Before starting a lane that needs an external connector, surface the auth action first and queue the lane.**
   - Principle: Put the one human-only step (an OAuth link) at the top of the first status message. Run the other lanes in the meantime, and confirm the connector is bound to the right project and key before dispatching analysis.
   - Evidence: At turn ~334 the status message led with "One action for you: connect PostHog". After connecting (~454-493), the lead checked project 109428 and confirmed the site's key matched it. It also found that exception autocapture and dead clicks were off, so S3 was briefed on what data could exist.
   - Routing: `/Users/nick/.claude/plugins/cache/proofpunk-v7/proofpunk/7.0.1/skills/pp-orchestrate/SKILL.md`, preflight. Add a connector-binding check (project ID, key and capture settings) before dispatching any analytics lane.

8. **A user's mid-turn scope drop becomes a standing rule: remove it from the run and save it to project memory.**
   - Principle: "Don't worry ever about X" is permanent. Strip X from the current finish lines and briefs, and persist it as a project rule so later runs and subagents do not re-add it.
   - Evidence: The tool result at turn 502 carried "dont wworry ever about cf.awesome.video". The lead wrote `ignore-cf-awesome-video.md` to project memory (turn 519) and scrubbed the finish lines, the S4 notes and the decision list.
   - Routing: `/Users/nick/.claude/plugins/cache/proofpunk-v7/proofpunk/7.0.1/skills/pp-orchestrate/SKILL.md`, "user messages mid-run". Add: persist scope drops to project memory and grep the run files and queued briefs for the dropped item.

9. **An outward-effect guard hook that blocks "once per session" is satisfied by loading the named skill and rerunning the identical command. It is not an obstacle to route around.**
   - Principle: Treat a PreToolUse block that names a skill as a procedural gate. Load the skill, confirm the exact target and scope are covered by prior user authorization, then retry unchanged. Do not alter the command to dodge the hook.
   - Evidence: `gh api .../pulls/335/merge -X PUT` was blocked at turn 1111 ("Load and follow the megapowers safe-effects skill... blocks once per session"). The lead loaded `megapowers:safe-effects` and then merged #335 as `bfd08f7a`.
   - Routing: `/Users/nick/claude-account-plugins/plugins/megapowers/skills/safe-effects/SKILL.md`. Add a note that merging a PR the lead itself opened and reviewed under a standing merge directive counts as pre-authorized only if the directive names merging. Otherwise ask.

10. **Reflection and stop-hook skill demands must be handled before status reporting, and a reflection pass should be allowed to change the lead's stated plan.**
    - Principle: When a stop hook demands a review skill, run it fully. Its findings (here, two false claims) outrank what the lead just told the user, so lead the next message with the corrections.
    - Evidence: The stop hook fired at turn 337 (`/reflexion:reflect`). The lead's next message (419) opened with "The reflection caught two errors in my last update, and both are now fixed".
    - Routing: `/Users/nick/.claude/plugins/cache/context-engineering-kit/reflexion/3.0.0/skills/reflect/SKILL.md`. Add an output requirement: list each corrected claim with the file or job that now holds the fix.

11. **The user pre-authorized `/pstack:reflect` and `/pstack:figure-it-out` as the always-on defaults, so wire them into the loop from the start.**
    - Principle: When the user's invocation args name skills ("ensure to properly reflect always... never blocked always figure-it-out"), treat that as a standing procedure for the rest of the run. Run them at lane boundaries, not only when prompted.
    - Evidence: At turn 1643 the user ran `/pstack:poteto-mode ensure to properly /pstack:reflect always and then remember you are never blocked always /pstack:figure-it-out`. The lead then loaded reflect (1668) and figure-it-out (1680), and spawned `reflect-judgment` (1760).
    - Routing: tune description: `/Users/nick/.claude/plugins/cache/pstack-claude/pstack/0.9.132/skills/poteto-mode/SKILL.md`. Make it explicit that skills named in the args are standing for the whole run.

12. **The lead should read the code behind a defect before briefing the fixer, and should keep fix lanes in their own worktree.**
    - Principle: A brief that points at the exact file region (here the capacity-503 path) removes a discovery turn from the fixer. The brief must also pin the worktree path, and must say not to `cd` to the main checkout.
    - Evidence: At 1587-1597 the lead grepped `server/og-middleware.ts` and `publicCache MAX_IN_FLIGHT` while the deploy poll ran in the background. It then dispatched `fix-f503` into `.claude/worktrees/fix-f503` with the exact path (1607). The environment update reminded it that the stash stack is shared across worktrees.
    - Routing: `/Users/nick/.claude/plugins/cache/proofpunk-v7/proofpunk/7.0.1/skills/pp-orchestrate/SKILL.md`, builder-brief template. Add: "Name the worktree path and forbid bare `git stash`. Use WIP commits."
