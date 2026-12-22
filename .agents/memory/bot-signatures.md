---
name: Bot signatures in visitor data
description: How to separate silent bots from people in Replit Analytics, and how to test analytics without polluting live projects
---
Bots here look like ordinary browsers; exact system + screen pairs reveal them. The rule and SQL are in `docs/ANALYTICS.md` ("Audience estimates").

**Why:** a user-agent rule counted thousands of silent bots as people and made traffic changes meaningless.

**How to apply:** use the documented rule on both periods and report the uncertain group. Re-check "nobody came from another site or acted" before adding a screen size. China/Singapore visitors that never act still inflate the people group.

Local analytics checks: agent-browser `network route --abort` does not block vendor SDK requests, so events reach live projects. Launch Chrome with newline-separated `--args` including `--host-resolver-rules=MAP *.* ~NOTFOUND` and confirm a vendor fetch fails before granting consent.
Privacy scrubbing must keep PostHog's `token` property: without it PostHog answers 400 "missing event name", which misleads.
