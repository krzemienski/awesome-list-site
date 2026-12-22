---
name: Clean workspace before Publish
description: What makes the publish build refuse the workspace, and how to leave it publishable
---
The publish build refuses a workspace that differs from GitHub main, before compiling anything.

**Why:** a publish failed on 2026-12-22 because agent test servers made Replit add port entries to `.replit`. Extra development ports are now ignored, but any other uncommitted or untracked file still stops it, including memory notes.

**How to apply:** before telling the owner something is ready to publish, commit and push memory notes, sync the workspace to origin/main, and run `bash scripts/publish-build.sh` in the workspace.
