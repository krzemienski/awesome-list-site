---
name: Domain expiry and traffic gaps
description: How a lapsed domain registration looks in the data, and what to check first when traffic drops to zero
---
When visitors, Google and named crawlers all drop to near zero together while availability still reads 100%, check the domain registration (public RDAP record) before the code.

**Why:** awesome.video lapsed on December 12, 2026 and was unreachable by name until December 18. The app stayed healthy, so no server error or alert showed it. Domain renewal is at the registrar and only the owner can control it.

**How to apply:** compare RDAP expiry and last-changed times with hourly request counts. The yearly expiry date is December 12. Exclude December 12-18, 2026 from before-and-after comparisons. Google visits were still recovering on December 22.
