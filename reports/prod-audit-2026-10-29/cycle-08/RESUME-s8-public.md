# s3-public lane resume notes (sweep 8, rev 3e7c640f)
- Output file: cycle-08/s8-public.md (append rows `ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence`). Rows so far: AX-012, PS-057, PS-012, AX-011, AX-013 (UNVERIFIED), PS-020, PS-060.
- Main job: /tmp/s3pub/master13.sh -> /tmp/s3pub/master13.out (version-gated on 3e7c640f; stops on change). Write rows from its output in batches of ~10; rerun rows that hit blank pages with gated scripts (lib.sh helpers go/ev/ab, S=session name).
- Helpers: /tmp/s3pub/lib.sh, probe js files (small.js, inl2.js, li.js, cb.js, ctr.js, rel2.js ...). Never open /logout or click Sign out; no server writes; guest only.
- Known UNVERIFIED reasons: PC-007/027/035/056/060/065, AX-009/015/016/017/018 (account/screen reader/touch), PC-020 (Allow analytics), PC-032, PS-021, PS-058.
- Earlier sweeps: 0 FAIL on c1a55536 (cycle-07). MD/CSV export confirmed working on 3e7c640f (harness artifact).
- Rows written through master13.out script c5 (PC-001/003/004/011/013/014/015/016/017/018/019/021/022/025/027/028/029/030/031/034/036). NOT yet written: everything after script c5 (t4 onward: taxonomy, tag, resource, search, advanced, a11y) and reruns for PC-002/005/006/009/010/012/023/026/037. master13.sh is still running; read /tmp/s3pub/master13.out from the "##### t4" marker.
