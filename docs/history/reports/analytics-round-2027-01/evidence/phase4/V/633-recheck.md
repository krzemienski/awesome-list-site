# PR #633, recheck: PASS at 600a5696745accdac733d0aac309010c059cc400 (main f15e7e7e merged in; head re-read before verdict)

Replaces the FAIL at fd5b78abd in 633.md. Since then the PR's own change differs by one line in parser.ts.
Captures: 633-recheck-parser.txt, 633-recheck-imports.txt.

1. Slow line. [Detail withheld: a fault that is still open.]
2. The same 20 lists, 19,992 entries: entries and unread line numbers are identical to fd5b78abd. Our own list (4,267) is also identical to the original base.
3. With #629 in, through POST /api/admin/import-github:
| Case | Answer | Queue | History | Warning |
|---|---|---|---|---|
| Preview | 200, 2 would be added | none | none | yes |
| Normal import | 200 completed, 2 added | 1 completed | 1 completed, added 2 | yes |
| Every item refused | 422 failed | 1 failed, with the errors | 1 failed | yes |
| Items and queue updates refused | 422 failed | 1 failed | 1 failed | yes |
| Repository missing | 422 failed | 1 failed | 1 failed | none, no list was read |
| Queued import | started, then completed | 1 completed, note stored | 1 completed | in the queue row |
Gates: build passes; eslint parser 8, syncService 78, as on the base; merges cleanly with main 2db9b6473.
UNVERIFIED: the preview warning in a browser (lane D).
