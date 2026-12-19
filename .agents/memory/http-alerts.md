---
name: HTTP alert interpretation
description: Interpreting error volume alerts for this app
---
Compare application severity with the platform severity and HTTP metrics.
**Why:** A full alert window contained exclusively stderr warnings for GET 404s, classified as ERROR despite zero 5xx responses.
**How to apply:** Check all log pages in the window and compare with the preceding interval. Do not assume other spikes are harmless or downgrade unrelated warnings.
