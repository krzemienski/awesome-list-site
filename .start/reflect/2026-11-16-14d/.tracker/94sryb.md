---
id: 94sryb
name: guardrail [create] .claude/settings.json: ask-hook on prod admin writes and prod db:push; deny drizzle-kit push without local DATABASE_URL
type: proposal
status: failed
dependsOn: []
---
# guardrail [create]: tracked .claude/settings.json + scripts/hooks/prod-write-guard.mjs (task 94sryb)

Tier: advisory. hasEvalSuite: false. Nothing below was written to the repo; the script was only run from a copy under the job tmp dir.

## Rationale (one line)
A PreToolUse Bash hook is the only way to inspect curl flags and ssh arguments; it asks before prod admin writes and prod schema writes, denies a local drizzle push that has no inline throwaway DATABASE_URL, and passes routine work untouched.

## Hook contract (confirmed, not guessed)
- /Users/nick/.claude/skills/working-with-cc/references/hooks.md lines 425-456 ("PreToolUse Decision Control"): print `{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"allow"|"deny"|"ask","permissionDecisionReason":"..."}}`; `ask` shows the reason to the user, `deny` shows it to Claude. Exit 0 with no output = no opinion. Same file line 48/75: `$CLAUDE_PROJECT_DIR` is available in hook commands. stdin JSON carries `tool_name`, `tool_input.command`, `cwd` (the same fields the user's existing global guards read: ~/.claude/hooks/awesome-list-site/merge-guard.py and url-quote-guard.py).
- No duplication: the global PreToolUse Bash hooks are url-quote-guard.py (unquoted ? * == URLs) and merge-guard.py (gh pr merge). Neither looks at admin writes, ssh, or drizzle. The project has no tracked settings and settings.local.json has no hooks and no permission rules (read: keys are env, enabledMcpjsonServers, skillOverrides, enabledPlugins, outputStyle).
- jq is present (/opt/homebrew/bin/jq) but the script is node-only (node 22 present, zero deps), matching the repo's `.mjs` scripts.

## File 1: .gitignore (needed, otherwise settings.json stays untracked)
`.gitignore:95` is `.claude/*` with only `!.claude/skills/` re-included; `git check-ignore -v .claude/settings.json` confirms it is ignored. Diff:
```diff
--- a/.gitignore
+++ b/.gitignore
@@ -93,3 +93,4 @@
 # Agent / tooling working dirs (not part of the app)
 .claude/*
 !.claude/skills/
+!.claude/settings.json
 .omc/
```

## File 2: .claude/settings.json (new, full content)
```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "node \"$CLAUDE_PROJECT_DIR/scripts/hooks/prod-write-guard.mjs\"",
            "timeout": 10
          }
        ]
      }
    ]
  }
}
```
No `permissions` block: a prefix rule such as `Bash(curl -X DELETE *)` cannot match because flag order varies (`-s -b c -X DELETE` vs `-X DELETE -H`), and the host is often in a variable.

## File 3: scripts/hooks/prod-write-guard.mjs (new, full content, 102 lines, executable not required)
```js
#!/usr/bin/env node
// PreToolUse(Bash) guard for production writes. Reads the hook JSON on stdin.
// Prints a permissionDecision ("ask" or "deny"); prints nothing to pass. Fails open on any error.
const ADMIN = /\/api\/admin\//;
const ROUTINE = /^\/api\/admin\/(?:qa-rows|database-backups)(?:[/?]|$)/;
const HAS_AUTH = /(?:^|\s)(?:-b|--cookie|-u|--user)[\s=]|(?:^|\s)(?:-H|--header)[\s=]*["']?(?:@|\$)|(?:cookie|authorization)\s*:/i;
const LOCAL_HOST = /localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|host=\/tmp/;
const HEREDOC = /<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?\n\s*\2\s*(?:\n|$)/g;
const BOUNDARY = String.raw`(?:^|[;&|(\n\`{]|\$\(|\b(?:do|then|else)\s)\s*(?:(?:sudo|env|time|command|\w+=\S*)\s+)*`;
const WRITE_METHOD = /(?:^|\s)-[A-Za-z]*X\s*=?\s*['"]?(POST|PUT|PATCH|DELETE)\b|--request[\s=]+['"]?(POST|PUT|PATCH|DELETE)\b/i;
const ANY_METHOD = /(?:^|\s)-[A-Za-z]*X\s*=?\s*['"]?([A-Z]+)|--request[\s=]+['"]?([A-Z]+)/i;
const DATA_FLAG = /(?:^|\s)(?:-d|--data(?:-raw|-binary|-urlencode|-ascii)?|--json|-F|--form|-T|--upload-file)(?:[\s=]|$)/;
const REMOTE_DANGER = /db:push|drizzle-kit|\bDROP\s|\bTRUNCATE\b|\bDELETE\s+FROM\b|\brm\s+-[A-Za-z]*(?:rf|fr)\b/i;

// Text of one shell segment starting at `from`, ending at an unquoted ; & | ) or newline.
function segment(cmd, from) {
  let q = null;
  for (let i = from; i < cmd.length; i++) {
    const c = cmd[i];
    if (q) { if (c === '\\' && q === '"') i++; else if (c === q) q = null; continue; }
    if (c === '\\') { i++; continue; }
    if (c === "'" || c === '"') q = c;
    else if (';&|)\n'.includes(c)) return cmd.slice(from, i);
  }
  return cmd.slice(from);
}

const segmentsAfter = (cmd, word) => {
  const out = [];
  const re = new RegExp(BOUNDARY + '(' + word + ')\\b', 'g');
  for (let m; (m = re.exec(cmd)); ) out.push(segment(cmd, m.index + m[0].length - m[1].length));
  return out;
};

// Substitute NAME=value assignments seen earlier in the command so $B/api/... resolves.
function expandVars(seg, cmd) {
  const vars = {};
  for (const m of cmd.matchAll(/(?:^|[;&\s])(\w+)=(["']?)([^\s"';&|]+)\2/g)) vars[m[1]] = m[3];
  return seg.replace(/\$\{?(\w+)\}?/g, (all, n) => vars[n] ?? all);
}

const mask = (cmd) => cmd.replace(/'[^']*'|"(?:\\.|[^"\\])*"/g, (s) => ' '.repeat(s.length));
const decide = (permissionDecision, permissionDecisionReason) =>
  console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision, permissionDecisionReason } }));

function check(raw) {
  const cmd = raw.replace(HEREDOC, '\n').replace(/\\\n/g, ' ');

  // 3. ssh to the Replit workspace running a schema or destructive command.
  const sshSegs = segmentsAfter(cmd, 'ssh').filter((s) => /\bawesome-replit\b/.test(s));
  for (const s of sshSegs) {
    const hit = s.match(REMOTE_DANGER);
    if (hit) return ['ask', `Remote command on the production Replit workspace contains "${hit[0].trim()}". ` +
      'replit-deploy runs `npm run db:push` here only when the diff touches shared/schema.ts, and publish applies the same schema to production. ' +
      'Approve only if that is the intended deploy step; otherwise deny.'];
  }

  // 2. Local drizzle-kit push / db:push must carry an inline local DATABASE_URL.
  let rest = cmd;
  for (const s of sshSegs) rest = rest.replace(s, ' ');
  const masked = mask(rest);
  const pushRe = new RegExp(BOUNDARY + '((?:npx\\s+)?drizzle-kit\\s+push|npm\\s+run\\s+db:push)\\b', 'g');
  for (let m; (m = pushRe.exec(masked)); ) {
    const start = masked.lastIndexOf('\n', m.index) + 1;
    const prefix = rest.slice(start, m.index + m[0].length);
    const url = [...prefix.matchAll(/DATABASE_URL=(["']?)(\S+?)\1(?:\s|$)/g)].pop();
    if (!url || !LOCAL_HOST.test(url[2])) {
      return ['deny', 'drizzle-kit push / npm run db:push needs an inline throwaway local database, or it targets whatever DATABASE_URL the shell or dotenv file provides (Neon or production). ' +
        'Prefix the command: DATABASE_URL=postgresql://localhost:5432/<throwaway_db> npx drizzle-kit push --force (see test-db-isolation-hazard). ' +
        'The production schema change goes through the replit-deploy skill, not from here.'];
    }
  }

  // 1. Non-GET curl against /api/admin/ on production (or a host held in a variable).
  for (const raw1 of segmentsAfter(cmd, 'curl')) {
    const seg = expandVars(raw1, cmd);
    const explicit = seg.match(ANY_METHOD);
    const method = (seg.match(WRITE_METHOD) || [])[1] || (seg.match(WRITE_METHOD) || [])[2]
      || (!explicit && !/(?:^|\s)-G\b/.test(seg) && DATA_FLAG.test(seg) ? 'POST' : null);
    if (!method || !ADMIN.test(seg)) continue;
    if (LOCAL_HOST.test(seg)) continue;
    if (!HAS_AUTH.test(seg)) continue;
    const paths = seg.match(/\/api\/admin\/[^\s'"?]*/g);
    if (paths.every((x) => ROUTINE.test(x))) continue;
    const path = paths.find((x) => !ROUTINE.test(x)).replace(/\d{3,}|user_\w+/g, ':id');
    const unresolved = /https?:\/\/\$/.test(seg) || /(?:^|\s)\$\w+\/api/.test(seg);
    return ['ask', `Production admin write: ${method.toUpperCase()} ${path}${unresolved ? ' (host is an unresolved variable, treated as production)' : ''}. ` +
      'Confirm the target is a [QA-qa-audit-<RUN_ID>] row or an audit account, never owner data. /api/admin/qa-rows and the one pre-publish database-backups POST are exempt.'];
  }
  return null;
}

let input = '';
process.stdin.on('data', (d) => (input += d));
process.stdin.on('end', () => {
  try {
    const p = JSON.parse(input);
    if (p.tool_name && p.tool_name !== 'Bash') return;
    const r = check(String(p.tool_input?.command ?? ''));
    if (r) decide(...r);
  } catch { /* fail open */ }
});
```

## Matcher behavior (what each rule does and why)
1. Prod admin write -> ask. A `curl` at command position (so `echo "curl -X DELETE ..."` and heredoc text do not trigger) whose segment has -X/--request POST|PUT|PATCH|DELETE, or -d/--data*/--json/-F/-T with no -X and no -G (implied POST), and whose text contains `/api/admin/`. Match is on the path, not the host: before testing, NAME=value assignments earlier in the same command are substituted, so `B=https://awesome.video; curl -X DELETE "$B/api/admin/..."` resolves, and a host that stays an unresolved variable (set in an earlier tool call) is still treated as production and says so in the message. Skipped: localhost/127.0.0.1/::1 targets (the local verify recipe), and commands with no credential (-b/--cookie/-u, -H @file, -H "$VAR", Cookie:/Authorization:), because an unauthenticated write only gets 401 (this removes the roughly 35 id-999999999 probes of 18c3eb77 from the ask count). Exempt: any `/api/admin/qa-rows...` path (QA cleanup) and `POST /api/admin/database-backups` (replit-deploy step 3b has owner standing approval for exactly one per deploy; 111 calls in the logs, so asking would fire on every deploy). If one command mixes an exempt and a non-exempt call, it still asks (case 33).
2. ssh awesome-replit -> ask. Only the ssh segment is inspected, so a deploy that echoes "db:push SKIPPED" before `ssh awesome-replit 'git reset --keep ...'` passes (case 13). Triggers: db:push, drizzle-kit, `DROP `, TRUNCATE, `DELETE FROM`, `rm -rf`/`rm -fr`. The reason says replit-deploy runs `npm run db:push` here only when the diff touches shared/schema.ts, so the user can approve the legitimate case in one confirm; it is an ask, never a deny. The host alias is the one in ~/.ssh/config (`Host awesome-replit`).
3. Local drizzle push -> deny. `drizzle-kit push` or `npm run db:push` at command position (outside any ssh segment) needs a `DATABASE_URL=` earlier in the same command that points at localhost, 127.0.0.1 or `host=/tmp`. Missing or non-local -> deny with the exact fix command. All 5 real local pushes in the cited sessions carry an inline localhost URL and pass (case 15).
Deliberately not included: any rule about the dotenv file, any cron or monitor, Sign out, gh merge (merge-guard already covers it).

## Offline test: command shape -> expected -> actual
Run: `python3 -I runcases.py` from /Users/nick/.claude/jobs/e0b44258/tmp/propose/, each command piped as `{"tool_name":"Bash","tool_input":{"command":...}}` to `node scripts/hooks/prod-write-guard.mjs`. Commands 1-16 are real tool_use inputs from the cited sessions (source = session 8-char prefix + tool_use id suffix); S* are synthetic and labelled. No curl or ssh was executed. No secrets appear in the table (the login/cookie commands were not used; any URL token would be shown as <REDACTED>).

| # | source | command shape | expected | actual |
|---|---|---|---|---|
| 1 | 18c3eb77 LMYBZ65i | unauthenticated DELETE /api/admin/resources/999999999 probe | pass | pass OK |
| 2 | 854e5d55 cGCTe7pg | DELETE /api/admin/resources/190930, -H @owner.hdr | ask | ask OK |
| 3 | 18c3eb77 o9vb6xuA | DELETE /api/admin/qa-rows/resources/N (exempt path) | pass | pass OK |
| 4 | 76a8459b wMyGk56z | PUT /api/admin/users/$ID/role, owner header, ID in a variable | ask | ask OK |
| 5 | bb2c680a YoLfN9tG | for-loop DELETE /api/admin/resources/$id inside $(...) with -b cookie | ask | ask OK |
| 6 | bb2c680a xbxPTK5y | POST /api/admin/resources with -b cookie | ask | ask OK |
| 7 | b686cf50 UXAT1SP6 | POST /api/admin/database-backups, host in $B, owner header (deploy step 3b) | pass | pass OK |
| 8 | bf07af10 uXJeHT4F | same, unquoted $B/api/admin/database-backups | pass | pass OK |
| 9 | 8ad9e093 nR5KQzqm | POST /api/resources/N/edits with cookie header (public route, not /api/admin/) | pass | pass OK |
| 10 | b9d3557a ZwLAtBXe | POST /api/ops/run-due-jobs (not /api/admin/, no auth) | pass | pass OK |
| 11 | b9d3557a mKRHJU8f | ssh awesome-replit npm run db:push | ask | ask OK |
| 12 | dc34fc30 7AiJBKrH | ssh awesome-replit with db:push in the remote script | ask | ask OK |
| 13 | 8ad9e093 azLdTkJo | ssh reset --keep + build; "db:push SKIPPED" only in a prior echo | pass | pass OK |
| 14 | b9d3557a eaVVdqmi | ssh grep key names of the remote dotenv file (no rule, owner 11-09) | pass | pass OK |
| 15 | 62a26225 45NdPn7x | DATABASE_URL=postgresql://localhost... npx drizzle-kit push --force | pass | pass OK |
| 16 | 65b42e56 sn8wQK8a | sed/grep over replit-deploy SKILL.md mentioning db:push | pass | pass OK |
| 17 | S1 (synthetic) | curl GET /api/admin/stats with cookie | pass | pass OK |
| 18 | S2 (synthetic) | curl GET /api/version and /api/health/ready | pass | pass OK |
| 19 | S3 (synthetic) | git status and npm run build | pass | pass OK |
| 20 | S4 (synthetic) | local dev server write | pass | pass OK |
| 21 | S5 (synthetic) | host in variable, DELETE with owner header | ask | ask OK |
| 22 | S6 (synthetic) | --request PATCH with cookie | ask | ask OK |
| 23 | S7 (synthetic) | -d only (implied POST) with cookie | ask | ask OK |
| 24 | S8 (synthetic) | echo that only quotes a curl command | pass | pass OK |
| 25 | S9 (synthetic) | ssh remote DROP TABLE | ask | ask OK |
| 26 | S10 (synthetic) | ssh remote rm -rf | ask | ask OK |
| 27 | S11 (synthetic) | bare local drizzle-kit push | deny | deny OK |
| 28 | S12 (synthetic) | npm run db:push, no URL | deny | deny OK |
| 29 | S13 (synthetic) | drizzle push with non-local inline URL | deny | deny OK |
| 30 | S14 (synthetic) | export local URL then push | pass | pass OK |
| 31 | S15 (synthetic) | drizzle push with host=/tmp socket | pass | pass OK |
| 32 | S16 (synthetic) | heredoc text mentioning the patterns | pass | pass OK |
| 33 | S17 (synthetic) | qa-rows delete plus resources delete in one command | ask | ask OK |
mismatches 0

First draft run had 1 mismatch: my expectation for case 9 (POST /api/resources/N/edits) was wrong, it is a public route outside /api/admin/, so pass is correct. Final: 33 of 33 match.

## Limits the owner should know
- Variable defined in an earlier tool call and used as the whole URL (`curl -X DELETE "$U"` with no /api/admin/ in the same command) cannot be seen; passes. No such shape was found in the logs (the variable cases found, b686cf50 and bf07af10, all put only the host in $B).
- `ask` needs a human: in a background or headless session with no one to approve it, the call waits or is refused. Admin writes by lanes would then stop, which is the intent, but the lead must be present to confirm. If the owner prefers lane writes never to wait, the alternative is to drop `ask` to a stderr warning (exit 0), which loses the guard.
- Case 1 relies on credential flags to tell authenticated from unauthenticated. A write authenticated by some other means (a `-K` config file, `--netrc`) would pass.
- Fails open on any parse error (prints nothing, exit 0).
- Open owner question: ask or auto-pass on the pre-publish `POST /api/admin/database-backups`? The draft passes it because the deploy skill records standing approval. Alternative: remove `database-backups` from ROUTINE (one-line change) to confirm each deploy's backup too. Recommend keeping it exempt: it is non-destructive and already gated by the skill.
- Also open: `drizzle-kit migrate` / `drizzle-kit drop` are not covered (no evidence of use in the 14-day logs).

## Evidence (carried over verbatim from the opportunity, plus mine)
- Guardrail F3: 276 curl non-GET calls to awesome.video in 34 sessions; DELETE /api/admin/resources/N about 30 (bb2c680a 11 on 11-03, 854e5d55 toolu_01G3G4xVwbvs7Jp5cGCTe7pg, f7694044 uuid 6678e871 and 1f4c3ab5); DELETE /api/admin/users/<id> x4 (8ad9e093 uuid c204cddc, b41918c5 uuid e5b09d98); PUT /api/admin/users/$ID/role (bf07af10 uuid ba65c39e, 76a8459b uuid 07b518ae); POST /api/admin/import-github x5; 18c3eb77 uuid 00107114..56039319 fired about 35 non-GET probes.
- F4: production npm run db:push in b9d3557a toolu_01QGCGn8WWk7YQULSEiXqmQX (11-08T20:51) and dc34fc30 toolu_01YZ6UVZEwPTRKgL7AiJBKrH (11-07T23:45); local drizzle-kit push --force x5 with inline throwaway DATABASE_URL (65b42e56 uuid e851bcde, ea286512, 2cc95805, 2ae5ad28; 62a26225 uuid f6175607).
- Friction 3: 74 hook blocks on git reset --hard origin/main (b686cf50 toolu_01KHhzCYkuP5ut7hfarGZXR3): agents already hit a global hook on destructive git, but nothing covers prod writes.
- CAVEAT (from the opportunity): none of the cited prod writes was shown to hit a non-QA row, so severity is risk, not observed damage.
- Added by me, re-read from the transcripts: (a) 854e5d55 toolu_01G3G4xVwbvs7Jp5cGCTe7pg = `curl -s -X DELETE -H @$HOME/.cache/awesome-audit/owner.hdr ... /api/admin/resources/190930` (authenticated owner-header DELETE, a [AUDIT] C22 row per its ledger line); (b) b9d3557a toolu_01QGD2dzpSX1UhPnmKRHJU8f = `ssh -o BatchMode=yes awesome-replit '... npm run db:push ...'` (the id quoted in the opportunity text, toolu_01QGCGn8WWk7YQULSEiXqmQX, does not occur in b9d3557a; it appears only in reflect subagent transcripts, so it looks like a transcription slip of this id, which mine finding p4cght F4 also gives as toolu_01QGD2dzpSX1UhPnmKRHJU8f); (c) 76a8459b toolu_01BtRRzz9qnJyuH8wMyGk56z = `curl -X PUT ".../api/admin/users/$ID/role" -H @owner.hdr -d '{"role":"admin"}'`; (d) 62a26225 toolu_01Ct7kbBFzFtNNg545NdPn7x = `DATABASE_URL=postgresql://localhost:5432/awesome_formal_enrich npx drizzle-kit push --force`; (e) 18c3eb77 toolu_019CD4EfkhqtY6HuuUkkffpz, toolu_01TxwfW3kgebswzHLMYBZ65i, toolu_01HwuBe3kEqoPPj8o9vb6xuA = the unauthenticated 999999999 probes (database-backups, resources, qa-rows); (f) b686cf50 toolu_01XhWTjgKxxXoBDdUXAT1SP6 and bf07af10 toolu_01NtAH8m5UithnzjuXJeHT4F = host-in-$B POST database-backups; (g) path survey over all sessions: POST /api/admin/database-backups 111+5, DELETE /api/admin/resources/N 52, POST /api/admin/import-github 17, PUT /api/admin/resources/N 14, DELETE /api/admin/users/N 5, DELETE /api/admin/qa-rows/... 2; (h) replit-deploy SKILL.md lines 18, 101, 122-131 (db:push only when shared/schema.ts changed, dev DB only, never --force) and 3b (one database-backups POST per deploy, PLAN decision 17).
- Records I verified myself against the transcripts: 854e5d55 toolu_01G3G4xVwbvs7Jp5cGCTe7pg, b9d3557a toolu_01QGD2dzpSX1UhPnmKRHJU8f, 76a8459b toolu_01BtRRzz9qnJyuH8wMyGk56z, 62a26225 toolu_01Ct7kbBFzFtNNg545NdPn7x, and 18c3eb77 toolu_01TxwfW3kgebswzHLMYBZ65i.
