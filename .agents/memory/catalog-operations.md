---
name: Catalog operations
description: Owner requirements for review cadence and production completion
---
Contribution reviews must happen “every single day,” not just Wednesdays, and be available to trigger manually.
**Why:** The owner corrected the original weekly cadence.
**How to apply:** Use daily scheduling, including weekends, for website submissions, edits and GitHub contribution review.

Full enrichment and README synchronization must be verified in production.
**Why:** The owner reports that catalog enrichment has never run to completion.
**How to apply:** Reconcile the entire current approved catalog against persisted enrichment and the actual upstream README. A successful sample, existing tags or an open PR alone does not prove completion.

Look up run IDs and results autonomously. Keep approval decisions in the admin panel, not CI jobs.
**Why:** The owner corrected a request to manually report a Researcher job ID and specified the admin panel for approvals.
**How to apply:** Use authorized history reads to identify matching runs before asking for input. A scheduled wake-up is not approval.

Check releases and admin behavior independently before asking the owner for verification.
**Why:** The owner expects Git history and available admin browser testing to be used instead of asking them to check the app.
**How to apply:** Compare the live revision to Git history and try the authorized audit browser. A signed-out browser or missing local QA directory does not block independent admin API reads. Use the documented owner API login with curl's internal secret substitution and in-memory cookies; curl's `:json` escapes the value but needs surrounding JSON quotes. Never use this session for paid work or browser checks.

Enrichment: “It should always run everything.” Agents “should be able to work till completion and enrich every single item” with the Researcher's kind of view, started from the production admin panel.
**Why:** Runs defaulted to stopping after ten items.
**How to apply:** Default to the whole approved catalog. A run that needs restarting for each group is a defect.
