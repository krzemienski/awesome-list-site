---
name: Link checks
description: How to read link-check results and what to do in parallel while a check runs
---
archive.org refuses connections from our servers, so its copies always look dead and would be hidden after a second scan. Open them with the web-fetch tool, then mark them as fine in link health.
**Why:** On 2026-12-22 every remaining "broken" link was a working archive.org copy.
**How to apply:** Mark any new archive.org address as fine when you save it. Before pointing a link at a new address, expect some to be listed already: archive as a duplicate and repoint journey steps first.

Do not sit through a long check on one line of work. The owner: "Why are you not doing things in tandem right now?"
**Why:** 111 moved links waited while a scan ran; three helpers finished them in about ten minutes.
**How to apply:** Split independent research across helpers, keep the production writes in one place, and recheck their findings.
