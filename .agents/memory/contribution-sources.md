---
name: Canonical contribution sources
description: How to interpret the awesome-video upstream backlog
---
Treat the canonical default-branch README as published content and open proposals as separate evidence.

**Why:** The upstream default was `master` despite the app's `main` fallback, and most open proposals edited `contents.json`, sometimes without a GitHub patch. The production sync flags included records with no matching README URL.

**How to apply:** Resolve the upstream branch dynamically, check both contribution formats, and report link matches separately from exact content matches.
