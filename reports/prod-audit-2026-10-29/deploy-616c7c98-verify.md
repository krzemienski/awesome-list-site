# Production verify: deploy 616c7c98 (PR #159)

`/api/version` returned `616c7c98a97d3da955d777d294c661e60f0811cc` before and after the checks. Owner session in agent-browser; evidence in `.local/verify-evidence/rem1029/deploy-616c7c98/`.

- **AP-18: PASS.** QA pending resource 190403, Resource Details URL link: 24px at 1440, 44px at 390. AP-18-1440.png, AP-18-390.png
- **ED-06: PASS.** QA edit on resource 190404, edit-row title link: 24px at 1440; 83px at 390 (the title wraps onto several lines, so it is taller than 44px). ED-10-1440.png shows the row context.
- **ED-10: PASS.** Edit Details URL link: 24px at 1440, 44px at 390. ED-10-1440.png, ED-10-390.png
- **US-22: PASS.** Cancel on the user delete dialog: `document.activeElement` is the same Delete button that opened it ("Delete user k•••@gmail.com (user_3LNNopG…)"), computed visibility `visible`. Escape does the same. No DELETE, PUT or PATCH was sent. US-22.png
- **SH-06: PASS.** One deliberately wrong password at /sign-in?admin: "Incorrect password." shown, `document.activeElement` is `#admin-password` (INPUT), the typed value is kept. Used once only. SH-06.png

QA cleanup: resources 190403 and 190404 deleted; both return 404 on re-read; no `[QA-audit-1029]` row remains in the pending queue and the edit queue is empty. Never used /logout.
