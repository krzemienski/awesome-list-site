---
name: Visitor error reports
description: How to read bursts of site_error events and repeated crashes that desktop checks cannot reproduce
---
- A steady burst of identical errors from one session, with no site file named, points to a browser extension that wraps `fetch`: each error report makes a request, which causes the next error.
  **Why:** thousands of errors on one resource page came from this pattern; a small test extension reproduced it on the live page.
  **How to apply:** count sessions, not events, before treating a page as broken.
- Repeated crashes on Android that current Chrome cannot reproduce are often a missing built-in in an older browser. The build translates syntax, not built-ins.
  **How to apply:** open the page in an old Chromium snapshot (91 works headless with `--dump-dom`; the browser CLI cannot drive it), and check new built-ins used in shared or public page code.
- To test an outdated tab, keep the old build, tabs and new build in one shell command: idle browser sessions reset to blank between commands.
