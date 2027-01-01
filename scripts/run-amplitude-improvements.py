#!/usr/bin/env python3
"""Launch the same approval-first Amplitude workflow in Codex or Claude Code."""

import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess


REPO = Path(__file__).resolve().parents[1]
PROMPT = REPO / "docs/prompts/amplitude-improvements.md"
MODELS = {"astra": "gpt-6.2-astra", "opus": "claude-opus-5-5"}

# These are the skills relevant to this task, in order of use.
ENGINEERING = {
    "plan": "Plan discovery, then sequence approved actions",
    "orchestrate": "Assign independent lanes, ownership and handoffs",
    "scout": "Trace production behavior to its owning code",
    "cook": "Implement approved actions",
    "test": "Verify the original interaction and failure cases",
    "code-review": "Review the approved change",
}
AMPLITUDE = (
    "discover-analytics-patterns", "taxonomy", "tracking-plan-audit",
    "discover-opportunities", "analyze-chart", "compare-user-journeys",
    "replay-ux-audit", "debug-replay", "diagnose-errors",
    "diff-intake", "discover-event-surfaces", "instrument-events",
    "analyze-experiment", "create-chart", "create-dashboard",
)
PROJECT = ("user-trace-remediation", "defect-loop", "review-pr", "replit-deploy",
           "qa-lane", "public-cache-freshness")


def plugin_roots(plugin_id):
    """Honor this checkout's installed plugin record before its user installation."""
    registry = Path.home() / ".claude/plugins/installed_plugins.json"
    if not registry.is_file():
        return []
    records = json.loads(registry.read_text())["plugins"].get(plugin_id, [])
    project = [r for r in records if r.get("projectPath") == str(REPO)]
    user = [r for r in records if r.get("scope") == "user"]
    return [Path(r["installPath"]) / "skills" for r in project + user]


def locate(candidates):
    for directory in candidates:
        entry = directory / "SKILL.md"
        if entry.is_file() and os.access(entry, os.R_OK):
            return entry.resolve()
    return None


def skill_line(label, source):
    return f"- {label}: {source or 'no readable local file; check the active runtime catalog'}"


def skill_inventory():
    shared = Path.home() / ".agents/skills"
    engineering = plugin_roots("ak-engineer@agentkit-local")
    amplitude = plugin_roots("amplitude@anthropic-plugin-directory")
    embedded = []
    lines = ["## Shared workflow skill inventory", "",
             "Use the relevant skills at their phase. Invoke the active runtime's matching skill,",
             "or read the listed SKILL.md directly with its adjacent references. For a reader",
             "size limit, use bounded file reads and continue until the instructions are complete.",
             "Use a read-only shell command if the file reader cannot perform bounded reads. These paths",
             "establish local availability. Verify MCP connectivity, authorization and native",
             "delegation in the running session. Report a missing capability and use the",
             "workflow's documented fallback. Discovery is read-only. Present the approval",
             "slate before implementing, releasing, or creating shared charts.", ""]
    for name, purpose in ENGINEERING.items():
        dirs = [root / f"ak-{name}" for root in engineering]
        source = locate(dirs + [shared / f"ak{name}"])
        lines.append(skill_line(f"ak:{name} ({purpose})", source))
        if source and name in ("plan", "orchestrate"):
            embedded.append(f"### ak:{name}\n\n{source.read_text().rstrip()}")
    lines.append(skill_line("agent-browser", locate([shared / "agent-browser"])))
    lines.append(skill_line("end-user-validation", locate([shared / "end-user-validation",
                            Path.home() / ".claude/skills/end-user-validation"])))
    for name in AMPLITUDE:
        lines.append(skill_line(f"Amplitude / {name}", locate([root / name for root in amplitude]
                                + [shared / name, Path.home() / ".claude/skills" / name])))
    for name in PROJECT:
        lines.append(skill_line(name, locate([REPO / ".claude/skills" / name,
                                              REPO / ".agents/skills" / name])))
    lines.append("Sequential Thinking: discover the MCP tool exposed in this session.")
    return "\n".join(lines), embedded


def client(engine):
    if engine == "opus":
        binary = shutil.which("claude")
        ##message = "Executable path: " + cmd_path
        if binary:
            return binary
        raise SystemExit("Claude Code is missing from PATH.")
    # Older Homebrew installations can shadow a plugin-capable Codex on PATH.
    for directory in dict.fromkeys(os.get_exec_path()):
        binary = shutil.which("codex", path=directory)
        if binary and subprocess.run([binary, "help", "plugin"], stdin=subprocess.DEVNULL,
                                     stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0:
            return binary
    raise SystemExit("A plugin-capable Codex CLI is required on PATH.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("engine", choices=MODELS, nargs="?", default="astra")
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument("--skills", action="store_true", help="list task skills for both engines")
    actions.add_argument("--print", dest="preview", action="store_true",
                         help="print the full prompt and skill inventory without starting a client")
    args = parser.parse_args()
    inventory, embedded = skill_inventory()
    if args.skills:
        print(inventory)
        return
    prompt = PROMPT.read_text().rstrip() + "\n\n" + inventory
    if embedded:
        prompt += ("\n\n## Installed planning and orchestration instructions\n\n"
                   "Use these workflow references within the approval boundary above. "
                   "Resolve relative references beside each listed SKILL.md.\n\n"
                   + "\n\n".join(embedded))
    if args.preview:
        print(prompt)
        return
    os.chdir(REPO)
    binary = client(args.engine)
    # Both clients inherit the terminal so the operator can approve the slate in-session.
    os.execv(binary, [binary, "--dangerously-skip-permissions", "--model", MODELS[args.engine], prompt])


if __name__ == "__main__":
    main()
