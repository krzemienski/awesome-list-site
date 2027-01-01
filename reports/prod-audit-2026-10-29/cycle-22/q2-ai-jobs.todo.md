# q2-ai-jobs todo: UNVERIFIED rows to drive with MOCK-BRIEF.md (widths 1440, 820, 390 unless noted)
| ID | how | note |
|---|---|---|
| EN-04 | mock enrichment jobs [] | |
| EN-18 | mock the coverage/count call so zero resources match the filter; open Start Enrichment, then Cancel (never confirm) | |
| EN-21 | mock an active job 999990 pending then processing (progress polling) | |
| EN-22 | job 999990 active: open Cancel | |
| EN-23 | Cancel dialog: Keep running | |
| EN-24 | confirm cancel: DELETE /api/enrichment/jobs/999990 guarded + mocked 200 | |
| EN-25 | same, mocked 500 | failure copy |
| RS-18 | mock an active researcher job 999990; Follow run #999990 | |
| RS-25 | delay GET researcher job detail 8 s; open ?jobId=108 | loading frame |
| RS-28 | job 999990 running: phase timeline + meters | |
| RS-29 | open Cancel run | |
| RS-30 | dismiss / keep run | |
| RS-31 | confirm cancel: DELETE /api/researcher/jobs/999990 guarded + mocked | |
| RS-32 | job 999990: let polls return good data, then make job/events/discoveries polls fail | |
| RS-39 | mock pending discoveries ids 999990-999992; Approve (POST .../999990/approve guarded + mocked) | |
| RS-40 | Reject, edit reason, Cancel | |
| RS-41 | confirm Reject (guarded + mocked) | |
| RS-49 | Approve All, then Cancel | |
| RS-50 | confirm Approve All: POST /api/researcher/discoveries/approve-all guarded + mocked (the mocked list holds only fake ids; the real queue is empty) | read back the real pending queue after |
| RS-53 | NO mock: keyboard walk of launch form (no launch), run view #108, discoveries, history at 820 and 390 | |
| GH-03 | mock GitHub config 'not configured' (success, no repository) | |
| GH-14 | delay + mock no-activity sync status | |
| GH-21 | mock sync jobs [] | |
| RW-03 | mock research workspace jobs [] | |
