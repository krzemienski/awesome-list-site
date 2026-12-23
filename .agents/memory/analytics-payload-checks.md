---
name: Analytics payload checks
description: How to read what analytics vendors really receive, without sending test data to them
---
- Block ingest hosts with a browser proxy auto-config file. agent-browser's `network route --abort` did not stop vendor requests.
- PostHog ignores headless user agents: set a normal Chrome user agent as well as the `navigator.webdriver` override, or a "clean" result means nothing was sent.
- Seed marker text first, then decode gzip bodies (PostHog nests a second gzip inside snapshots) and also read request headers. Confirm recordings contain masked content before trusting "clean".
- Failed uploads stay in Amplitude's local queue, so old markers reappear in later runs.

**Why:** a payload-only check missed Amplitude repeating the full page address in a header.
**How to apply:** after changing an analytics SDK version or replay setting; Amplitude upload cleaning depends on its body format.
