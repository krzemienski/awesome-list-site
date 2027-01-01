---
id: 50prbk
name: skill [improve] .claude/skills/replit-deploy/SKILL.md: single-statement commands, reset --keep, sha on merge
type: proposal
status: failed
dependsOn: []
---
# Proposal 50prbk: skill [improve] .claude/skills/replit-deploy/SKILL.md
Tier: advisory (no evals/evals.json in repo). Diff vs current file; +12/-11 lines, file stays 226 lines (<500).

Rationale: remove the compound shapes the worktree-isolation check refuses on the deploy path (1 of 799 ssh/deploy-evidence Bash calls was refused, and it is the one in step 1/evidence setup), say plainly that `git reset --hard origin/main` is not the sync form, and pin the squash merge to the reviewed head.

## Diff
```diff
--- a/.claude/skills/replit-deploy/SKILL.md	2026-11-16 20:18:36
+++ b/.claude/skills/replit-deploy/SKILL.md	2026-11-16 20:18:36
@@ -42,20 +42,23 @@
 
 Save every command and its output under `e2e-evidence/replit-deploy/<UTC timestamp>/` (one file per step). The final report cites these files.
 
+One statement per Bash call, with literal paths. A worktree-isolated session refuses anything it cannot parse as plain commands ("too complex to verify"), and a refused call is a lost turn: no `TS=$(date ...); EV=...; mkdir ...` chains, no `{ ...; } > "$EV/..."` groups, no `cd` chains, no shell functions or loops. Read the timestamp once with `date -u +%Y%m%dT%H%M%SZ`, then type it into each path: `mkdir -p e2e-evidence/replit-deploy/20261116T201500Z`, then each command alone with `2>&1 | tee e2e-evidence/replit-deploy/20261116T201500Z/01-pin.txt`.
+
 ### 1. Pin the target
 
 First check whether a final pass or a timed observation window (the 2-hour no-5xx window, a 24-hour reading) is running on the live SHA. A publish voids that pass and restarts the window. If the diff since BEFORE is docs or reports only, do not publish: hold the docs PR until the next code batch, or say which window the publish resets. Merge run reports before the last code deploy, not after it.
 
+Run each line as its own call and note the printed SHAs:
 ```bash
 git fetch origin
-TARGET=$(git rev-parse origin/main)
-BEFORE=$(curl -s https://awesome.video/api/version | jq -r .revision)   # the live SHA
-echo "TARGET=$TARGET BEFORE=$BEFORE"
-git cat-file -e "$BEFORE^{commit}" 2>/dev/null || git fetch origin "$BEFORE" \
-  || git fetch awesome-replit:workspace '+refs/heads/*:refs/remotes/replit-ws/*'
-git rev-parse "$BEFORE^{tree}" "$TARGET^{tree}"
+git rev-parse origin/main                                    # TARGET
+curl -s https://awesome.video/api/version | jq -r .revision  # BEFORE, the live SHA
+git cat-file -e <BEFORE>^{commit}                            # exit 0: present locally, skip the next two
+git fetch origin <BEFORE>
+git fetch awesome-replit:workspace '+refs/heads/*:refs/remotes/replit-ws/*'
+git rev-parse <BEFORE>^{tree} <TARGET>^{tree}
 ```
-Every later block uses `$TARGET`, `$BEFORE` and `$LIVE`. Shell variables do not survive between separate shell calls, so set them again (from the SHAs echoed here) in each new shell. A live commit from before the guard is often only in the workspace, so the last fetch pulls the workspace branches over SSH. Production is current when `$BEFORE` equals `$TARGET` or the two trees are equal; then say so and stop unless the user asked for a forced republish. If neither fetch yields a live commit that differs from TARGET, the comparison is UNVERIFIED: report it as such and never call production behind on SHAs alone.
+Later blocks write `$TARGET`, `$BEFORE` and `$LIVE`; type the literal SHA printed here instead, because shell variables do not survive between calls. A live commit from before the guard is often only in the workspace, so the last fetch pulls the workspace branches over SSH, and only when the first fetch did not find it. Production is current when `$BEFORE` equals `$TARGET` or the two trees are equal; then say so and stop unless the user asked for a forced republish. If neither fetch yields a live commit that differs from TARGET, the comparison is UNVERIFIED: report it as such and never call production behind on SHAs alone.
 
 Check GitHub CI for TARGET (`gh run list --branch main --limit 5`). A failing required check on TARGET is a stop condition: shipping it is a decision for the user.
 
@@ -75,7 +78,7 @@
 - **Dirty tree** (`git status --porcelain` not empty): someone or Replit Agent has uncommitted work there. Report the file list.
 - **Not on `main`.**
 - **Workspace-only commits** (`origin/main..HEAD` not empty): report them with `git log --stat`. They are usually Agent checkpoints; the user decides whether to push them to GitHub or drop them.
-  - The publish commit is the one exception. Every publish adds an empty "Published your App" commit (author Replit Agent) on top of the published HEAD. When origin/main already contains it (Replit sometimes pushes it), `origin/main..HEAD` is empty and the plain fast-forward below works. When it is the only workspace-only commit, `git rev-parse <it>^{tree} <it>^^{tree}` prints the same tree twice (it changes no files), and `git branch -a --contains <it>` shows it kept on `replit-agent` / `gitsafe-backup/main`, move main with `git reset --keep origin/main` instead of `--ff-only`. Anything else is still a stop.
+  - The publish commit is the one exception. Every publish adds an empty "Published your App" commit (author Replit Agent) on top of the published HEAD. When origin/main already contains it (Replit sometimes pushes it), `origin/main..HEAD` is empty and the plain fast-forward below works. When it is the only workspace-only commit, `git rev-parse <it>^{tree} <it>^^{tree}` prints the same tree twice (it changes no files), and `git branch -a --contains <it>` shows it kept on `replit-agent` / `gitsafe-backup/main`, move main with `git reset --keep origin/main` instead of `--ff-only`. Anything else is still a stop. Never `git reset --hard origin/main` here, alone or chained: a hook blocks it as discarding work, and on the workspace it would silently drop Agent checkpoints that exist nowhere else. `--keep` aborts when a local change conflicts, which is the safe failure, and the dirty-tree stop above already ran.
 
 Otherwise fast-forward only:
 ```bash
@@ -85,7 +88,7 @@
 
 After any publish, run `git fetch` (locally and in the workspace) before you branch, merge or create a worktree, because origin/main may have gained the publish commit.
 
-When `main` is checked out in another worktree, `gh pr merge` fails; merge with `gh api repos/<owner>/<repo>/pulls/<N>/merge -X PUT -f merge_method=squash --jq .sha`.
+When `main` is checked out in another worktree, `gh pr merge` fails; merge with `gh api repos/<owner>/<repo>/pulls/<N>/merge -X PUT -f merge_method=squash -f sha=<head> --jq .sha`, where `<head>` is the reviewed head from `gh pr view <N> --json headRefOid --jq .headRefOid`. GitHub answers 409 instead of merging when the branch moved after the review.
 
 If `git fetch` fails on auth, the workspace has lost its GitHub connection; stop and tell the user to reconnect it in the Git pane.
 
@@ -194,8 +197,7 @@
 Also check the www host: `curl -sSI https://www.awesome.video/` must answer one 301 whose `location` is `https://awesome.video/` (a scheme-less target loops). The redirect is a Cloudflare zone rule; fix it with the Cloudflare plugin's API, not as an owner chore.
 
 ```bash
-LIVE=$(curl -s https://awesome.video/api/version | jq -r .revision)
-echo "LIVE=$LIVE TARGET=$TARGET"                           # must be equal
+curl -s https://awesome.video/api/version | jq -r .revision   # LIVE, must equal TARGET
 curl -s -o /dev/null -w '%{http_code}\n' https://awesome.video/api/health/ready   # 200
 curl -s -o /dev/null -w '%{http_code} %{time_total}\n' https://awesome.video/      # 200
 ```
```

## Findings behind the diff (verified by me)
1. Rejected shape, record 1bcdfc9e toolu_018XjZnFnDPMyg9STAasbtVG (uuid 159136b4-a0af-4889-bc7d-251c6b414fc5): `TS=$(date -u ...); EV=e2e-evidence/replit-deploy/$TS; mkdir -p "$EV"; ... \n{ ssh ...; echo "ssh_exit=$?"; } > "$EV/00-ssh.txt" 2>&1; cat ...\n{ git fetch origin; echo "TARGET=$(git rev-parse origin/main)"; ... } > "$EV/01-pin.txt"`. Result: "This session is isolated in the worktree .../verify-skill-refresh, but this command is too complex to verify ... Split it into plain, separate commands". The skill itself never prescribes the TS/EV chain; it says "Save every command and its output under e2e-evidence/replit-deploy/<UTC timestamp>/", and the agent invented the chain. The diff adds one explicit sentence telling agents how to do that with single statements. Step 1's block (TARGET=$(...), BEFORE=$(...), `||` chain with a line continuation) and step 7's LIVE=$(...) are rewritten to one command per line with literal SHAs.
2. `git reset --hard`: the skill contains NO `reset --hard` (grep: only `reset --keep` at lines 78 and 190, `--ff-only` at 82). Record b686cf50 toolu_01KHhzCYkuP5ut7hfarGZXR3 is `cd <worktree> && sed ...; git reset -q --hard origin/main && git log ... ` from an agent resetting its own worktree, result "This git command discards uncommitted, stashed, or unmerged work ... blocks once per command". So the 74 blocks do not come from this skill's text. Change narrowed to one clause after the existing `reset --keep origin/main` instruction: never `--hard`, why (hook, and it would drop workspace-only Agent checkpoints), and what `--keep` does with local changes (aborts on conflict; the dirty-tree stop already runs first). The Agent-sync paragraph (line 190) already says `--keep`; unchanged.
3. Merge pin: skill line 88 lacked `-f sha=`; record 1bcdfc9e toolu_01UupnY82TEGTN9xQ61jeHRU used `gh api repos/krzemienski/awesome-list-site/pulls/354/merge -X PUT -f merge_method=squash -f sha=123277ad... --jq .sha` and returned 86a3e531... Added, with how to get `<head>` and the 409 behavior (GitHub's documented sha-mismatch response; not exercised by me).

## Verified records (3 of the cited, opened in the session JSONL)
- 1bcdfc9e toolu_018XjZnFnDPMyg9STAasbtVG (input and rejection text read)
- 1bcdfc9e toolu_01UupnY82TEGTN9xQ61jeHRU (merge with sha pin, result sha read)
- b686cf50 toolu_01KHhzCYkuP5ut7hfarGZXR3 (hard reset hook block read)
Corpus pass (python3 -I over all 14d transcripts): 235 Bash results contain "too complex to verify" and the command mentions git, matching the friction count.

## Caveats and open question
- The trigger is NOT fully characterized. Same constructs (cmd substitution, assignments, multiline, heredoc, loops, cd) appear in 12,154 accepted git commands; rejected ones are 28% cmdsubst, 28% assignment, 33% loops, 19% cd. Only 1 of 799 Bash calls containing `ssh awesome-replit`, `git reset --keep` or `e2e-evidence/replit-deploy` was refused, so the deploy path is a minor share of the 235; most rejections (90+ in subagent 8868e0f0 etc.) are audit lanes, outside this skill. This diff fixes only what the skill owns; a global CLAUDE.md worktree note (friction item 1's second owner) is a separate proposal.
- Step 5.3a still embeds a `probe(){...}` function plus `exit 1`. No cited rejection of it, so left unchanged (minimal diff). Option for the owner: move it to a committed `scripts/deploy-jobs-check.sh` and call `bash scripts/deploy-jobs-check.sh`, one statement; I do not recommend it without a rejection record, because a script that hides the probes is a wrapper the brief warns against.
- The 20261116T201500Z literal in the new sentence is an example timestamp.
