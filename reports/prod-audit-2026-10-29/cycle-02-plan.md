# Cycle-02 (sweep-2) plan

Built from `cycle-01/*.md` as they stood at 2026-10-29 21:28 local (newest file mtime) and `reports/prod-audit-2026-10-26/INVENTORY.md`. Prod revision in all cycle-01 files: c2e640a13e858a1e3f97d73bf3b2cc4d5121c9bc. `public-a11y.md`, `member.md` and `admin-content*.md` were still being written when this was generated, so regenerate before launching sweep-2.

## 0. Counts and method

- Inventory rows: 760 (all lanes). IDs with no line in any file: **0**. IDs whose only line is a "Not yet driven." placeholder: **41** (effectively missed, section 2).
- Resolved sweep-1 status: **PASS 481 / FAIL 7 / UNVERIFIED 272** (sum 760).
- 19 of the PASS rows carry a scope caveat in their status text, e.g. `PASS(1440; cancel path not driven)`; the matrix shows it.
- PARTIAL, `PARTIAL->UNVERIFIED` and `PARTIAL-1440 PASS` are counted UNVERIFIED (lead rule: PARTIAL = UNVERIFIED). SKIP lines (a11y-member-lane AX-001/004) are ignored.
- **Resolution rule (deviates from "later file wins" in one respect):** for an ID with several lines, a driven result (PASS/FAIL) beats UNVERIFIED regardless of file order; among equals the newest file (by mtime), then the later line, wins. Reason: `public-a11y.md` is the newest file but still holds "Not yet driven." placeholders for rows that `a11y-ab.md`/`a11y-member-lane.md` drove (AX-002/003/005/006/008..., SH-*). A strict "latest file wins" would have turned about 60 real PASSes back into UNVERIFIED. No ID has a PASS overridden by a later genuine FAIL; FAILs are listed in section 1.
- `a11y.md` (my blocked-browser stub, all UNVERIFIED) is excluded as superseded per the lead. `http-get-contracts.txt`, `http-write-guards.txt`, `*.notes.md` and `PROGRESS-sweep1-public.md` are not row ledgers and contribute no statuses; notes files were read for context (QA ledgers, owner grant scope, two FAIL blocks).
- Parsed ranges/slash lists in lane files (e.g. `SH-21..SH-35`, `C6-MB-075/076/077/079/080`) are expanded to each ID.

### FAILs (resolved)

- C6-PS-010 — public-a11y.md:81 — /search?q=hsl shows "No exact matches. Did you mean [2 SL]?" and accepting it goes to /search?q=2+SL (3 results: The State of the Video Codec Market 2025, EBU P
- RM-02 — admin-content.md:67 — never-loaded Resources tab under real Offline: skeleton 20 s, no message, no Retry (RM-02-offline-skeleton.png; NEW-002). With an injected rejection the UI does
- CAT-02 — admin-content.md:141 — real Offline emulation shows false empty "No categories match your search." with no Retry (screenshot CAT-02-offline-empty-state.png); NOTE with a rejected fetc
- SC-02 — admin-content.md:164 — real Offline emulation shows "0 second-level groupings"/"No subcategories match" with no Retry (NEW-002); with a rejected fetch the UI shows error + Retry (work
- JN-02 — admin-content.md:215 — real Offline emulation shows "No journeys yet." with no Retry (JN-02-offline-no-journeys-yet.png; NEW-002); with a rejected fetch a Retry control exists and rec
- RS-38 — admin-ops-ai.md:71 — FAIL-1: 275 discovery URL links 296x24 (<44px) at 390 touch; .local/verify-evidence/rem1029/sweep1/admin-ops/rs-390-discovery-url-targets.png
- LH-24 — admin-ops-ai.md:208 — FAIL-2: Link Health Recent failures URL links 356x28 and resource titles 54x16 at 390 touch (<44px), 37 sub-44px links; .local/verify-evidence/rem1029/sweep1/ad

Context from `admin-content.notes.md`: CAT-02, SC-02, JN-02 and RM-02 are one defect (NEW-002): real Offline emulation gives a false empty state or endless skeleton with no Retry, while an injected fetch rejection shows a proper error plus Retry. RS-38 and LH-24 are 390px target-size failures (links 24-28px high). Disclosed incident: an unchanged Save on real category "Media Tools" (id 1087) during CAT-19. `admin-taxonomy-ab.md` later re-drove CAT-19 on its own QA row with real keystrokes, so CAT-19 resolves to PASS from that file.

## 1. Coverage matrix (760 rows)

Status = resolved sweep-1 status. Source = `file:line` of the line used. Caveat shown after the status when the PASS was scoped.

| ID | Lane | Status | Source |
|---|---|---|---|
| C6-PC-001 | ux-public-core | UNVERIFIED | public-a11y.md:6 |
| C6-PC-002 | ux-public-core | PASS | public-a11y.md:7 |
| C6-PC-003 | ux-public-core | UNVERIFIED | public-a11y.md:8 |
| C6-PC-004 | ux-public-core | PASS | public-a11y.md:9 |
| C6-PC-005 | ux-public-core | UNVERIFIED | public-a11y.md:10 |
| C6-PC-006 | ux-public-core | PASS | public-a11y.md:11 |
| C6-PC-007 | ux-public-core | UNVERIFIED | public-a11y.md:12 |
| C6-PC-008 | ux-public-core | UNVERIFIED | public-a11y.md:13 |
| C6-PC-009 | ux-public-core | PASS | public-a11y.md:14 |
| C6-PC-010 | ux-public-core | PASS | public-a11y.md:15 |
| C6-PC-011 | ux-public-core | PASS | public-a11y.md:16 |
| C6-PC-012 | ux-public-core | PASS | public-a11y.md:17 |
| C6-PC-013 | ux-public-core | UNVERIFIED | public-a11y.md:18 |
| C6-PC-014 | ux-public-core | UNVERIFIED | public-a11y.md:19 |
| C6-PC-015 | ux-public-core | UNVERIFIED | public-a11y.md:20 |
| C6-PC-016 | ux-public-core | PASS | public-a11y.md:21 |
| C6-PC-017 | ux-public-core | UNVERIFIED | public-a11y.md:22 |
| C6-PC-018 | ux-public-core | UNVERIFIED | public-a11y.md:23 |
| C6-PC-019 | ux-public-core | UNVERIFIED | public-a11y.md:24 |
| C6-PC-020 | ux-public-core | PASS | public-a11y.md:25 |
| C6-PC-021 | ux-public-core | PASS | public-a11y.md:26 |
| C6-PC-022 | ux-public-core | UNVERIFIED | public-a11y.md:27 |
| C6-PC-023 | ux-public-core | UNVERIFIED | public-a11y.md:28 |
| C6-PC-024 | ux-public-core | PASS | public-a11y.md:29 |
| C6-PC-025 | ux-public-core | UNVERIFIED | public-a11y.md:30 |
| C6-PC-026 | ux-public-core | UNVERIFIED | public-a11y.md:31 |
| C6-PC-027 | ux-public-core | PASS | public-a11y.md:32 |
| C6-PC-028 | ux-public-core | PASS | public-a11y.md:33 |
| C6-PC-029 | ux-public-core | UNVERIFIED | public-a11y.md:34 |
| C6-PC-030 | ux-public-core | UNVERIFIED | public-a11y.md:35 |
| C6-PC-031 | ux-public-core | PASS | public-a11y.md:36 |
| C6-PC-032 | ux-public-core | UNVERIFIED | public-a11y.md:37 |
| C6-PC-033 | ux-public-core | UNVERIFIED | public-a11y.md:38 |
| C6-PC-034 | ux-public-core | UNVERIFIED | public-a11y.md:39 |
| C6-PC-035 | ux-public-core | UNVERIFIED | public-a11y.md:40 |
| C6-PC-036 | ux-public-core | PASS | public-a11y.md:41 |
| C6-PC-037 | ux-public-core | UNVERIFIED | public-a11y.md:42 |
| C6-PC-038 | ux-public-core | UNVERIFIED | public-a11y.md:43 |
| C6-PC-039 | ux-public-core | PASS | public-a11y.md:44 |
| C6-PC-040 | ux-public-core | UNVERIFIED | public-a11y.md:45 |
| C6-PC-041 | ux-public-core | PASS | public-a11y.md:46 |
| C6-PC-042 | ux-public-core | UNVERIFIED | public-a11y.md:47 |
| C6-PC-043 | ux-public-core | PASS | public-a11y.md:48 |
| C6-PC-044 | ux-public-core | UNVERIFIED | public-a11y.md:49 |
| C6-PC-045 | ux-public-core | PASS | public-a11y.md:50 |
| C6-PC-046 | ux-public-core | UNVERIFIED | public-a11y.md:51 |
| C6-PC-047 | ux-public-core | UNVERIFIED | public-a11y.md:52 |
| C6-PC-048 | ux-public-core | PASS | public-a11y.md:53 |
| C6-PC-049 | ux-public-core | UNVERIFIED | public-a11y.md:54 |
| C6-PC-050 | ux-public-core | UNVERIFIED | public-a11y.md:55 |
| C6-PC-051 | ux-public-core | UNVERIFIED | public-a11y.md:56 |
| C6-PC-052 | ux-public-core | UNVERIFIED | public-a11y.md:57 |
| C6-PC-053 | ux-public-core | UNVERIFIED | public-a11y.md:58 |
| C6-PC-054 | ux-public-core | UNVERIFIED | public-a11y.md:59 |
| C6-PC-055 | ux-public-core | UNVERIFIED | public-a11y.md:60 |
| C6-PC-056 | ux-public-core | UNVERIFIED | public-a11y.md:61 |
| C6-PC-057 | ux-public-core | UNVERIFIED | public-a11y.md:62 |
| C6-PC-058 | ux-public-core | UNVERIFIED | public-a11y.md:63 |
| C6-PC-059 | ux-public-core | UNVERIFIED | public-a11y.md:64 |
| C6-PC-060 | ux-public-core | UNVERIFIED | public-a11y.md:65 |
| C6-PC-061 | ux-public-core | UNVERIFIED | public-a11y.md:66 |
| C6-PC-062 | ux-public-core | UNVERIFIED | public-a11y.md:67 |
| C6-PC-063 | ux-public-core | UNVERIFIED | public-a11y.md:68 |
| C6-PC-064 | ux-public-core | UNVERIFIED | public-a11y.md:69 |
| C6-PC-065 | ux-public-core | UNVERIFIED | public-a11y.md:70 |
| C6-PC-066 | ux-public-core | PASS | public-a11y.md:71 |
| C6-PS-001 | ux-public-secondary | UNVERIFIED | public-a11y.md:72 |
| C6-PS-002 | ux-public-secondary | PASS | public-a11y.md:73 |
| C6-PS-003 | ux-public-secondary | PASS | public-a11y.md:74 |
| C6-PS-004 | ux-public-secondary | PASS | public-a11y.md:75 |
| C6-PS-005 | ux-public-secondary | UNVERIFIED | public-a11y.md:76 |
| C6-PS-006 | ux-public-secondary | PASS | public-a11y.md:77 |
| C6-PS-007 | ux-public-secondary | UNVERIFIED | public-a11y.md:78 |
| C6-PS-008 | ux-public-secondary | PASS | public-a11y.md:79 |
| C6-PS-009 | ux-public-secondary | PASS | public-a11y.md:80 |
| C6-PS-010 | ux-public-secondary | FAIL | public-a11y.md:81 |
| C6-PS-011 | ux-public-secondary | UNVERIFIED | public-a11y.md:82 |
| C6-PS-012 | ux-public-secondary | UNVERIFIED | public-a11y.md:83 |
| C6-PS-013 | ux-public-secondary | PASS | public-a11y.md:84 |
| C6-PS-014 | ux-public-secondary | PASS | public-a11y.md:85 |
| C6-PS-015 | ux-public-secondary | UNVERIFIED | public-a11y.md:86 |
| C6-PS-016 | ux-public-secondary | UNVERIFIED | public-a11y.md:87 |
| C6-PS-017 | ux-public-secondary | PASS | public-a11y.md:88 |
| C6-PS-018 | ux-public-secondary | PASS | public-a11y.md:89 |
| C6-PS-019 | ux-public-secondary | PASS | public-a11y.md:90 |
| C6-PS-020 | ux-public-secondary | PASS | public-a11y.md:91 |
| C6-PS-021 | ux-public-secondary | UNVERIFIED | public-a11y.md:92 |
| C6-PS-022 | ux-public-secondary | UNVERIFIED | public-a11y.md:93 |
| C6-PS-023 | ux-public-secondary | PASS | public-a11y.md:94 |
| C6-PS-024 | ux-public-secondary | UNVERIFIED | public-a11y.md:95 |
| C6-PS-025 | ux-public-secondary | UNVERIFIED | public-a11y.md:96 |
| C6-PS-026 | ux-public-secondary | UNVERIFIED | public-a11y.md:97 |
| C6-PS-027 | ux-public-secondary | UNVERIFIED | public-a11y.md:98 |
| C6-PS-028 | ux-public-secondary | UNVERIFIED | public-a11y.md:99 |
| C6-PS-029 | ux-public-secondary | UNVERIFIED | public-a11y.md:100 |
| C6-PS-030 | ux-public-secondary | PASS | public-a11y.md:101 |
| C6-PS-031 | ux-public-secondary | UNVERIFIED | public-a11y.md:102 |
| C6-PS-032 | ux-public-secondary | UNVERIFIED | public-a11y.md:103 |
| C6-PS-033 | ux-public-secondary | UNVERIFIED | public-a11y.md:104 |
| C6-PS-034 | ux-public-secondary | PASS | public-a11y.md:105 |
| C6-PS-035 | ux-public-secondary | UNVERIFIED | public-a11y.md:106 |
| C6-PS-036 | ux-public-secondary | UNVERIFIED | public-a11y.md:107 |
| C6-PS-037 | ux-public-secondary | UNVERIFIED | public-a11y.md:108 |
| C6-PS-038 | ux-public-secondary | UNVERIFIED | public-a11y.md:109 |
| C6-PS-039 | ux-public-secondary | UNVERIFIED | public-a11y.md:110 |
| C6-PS-040 | ux-public-secondary | UNVERIFIED | public-a11y.md:111 |
| C6-PS-041 | ux-public-secondary | PASS | public-a11y.md:112 |
| C6-PS-042 | ux-public-secondary | UNVERIFIED | public-a11y.md:113 |
| C6-PS-043 | ux-public-secondary | UNVERIFIED | public-a11y.md:114 |
| C6-PS-044 | ux-public-secondary | PASS | public-a11y.md:115 |
| C6-PS-045 | ux-public-secondary | PASS | public-a11y.md:116 |
| C6-PS-046 | ux-public-secondary | UNVERIFIED | public-a11y.md:117 |
| C6-PS-047 | ux-public-secondary | UNVERIFIED | public-a11y.md:118 |
| C6-PS-048 | ux-public-secondary | UNVERIFIED | public-a11y.md:119 |
| C6-PS-049 | ux-public-secondary | UNVERIFIED | public-a11y.md:120 |
| C6-PS-050 | ux-public-secondary | UNVERIFIED | public-a11y.md:121 |
| C6-PS-051 | ux-public-secondary | UNVERIFIED | public-a11y.md:122 |
| C6-PS-052 | ux-public-secondary | PASS | public-a11y.md:123 |
| C6-PS-053 | ux-public-secondary | PASS | public-a11y.md:124 |
| C6-PS-054 | ux-public-secondary | UNVERIFIED | public-a11y.md:125 |
| C6-PS-055 | ux-public-secondary | PASS | public-a11y.md:126 |
| C6-PS-056 | ux-public-secondary | PASS | public-a11y.md:127 |
| C6-PS-057 | ux-public-secondary | UNVERIFIED | public-a11y.md:128 |
| C6-PS-058 | ux-public-secondary | UNVERIFIED | public-a11y.md:129 |
| C6-PS-059 | ux-public-secondary | UNVERIFIED | public-a11y.md:130 |
| C6-PS-060 | ux-public-secondary | PASS | public-a11y.md:131 |
| C6-PS-061 | ux-public-secondary | PASS | public-a11y.md:132 |
| C6-PS-062 | ux-public-secondary | UNVERIFIED | public-a11y.md:133 |
| C6-PS-063 | ux-public-secondary | PASS | public-a11y.md:134 |
| C6-AX-001 | ux-a11y | PASS | public-a11y.md:135 |
| C6-AX-002 | ux-a11y | PASS | a11y-ab.md:6 |
| C6-AX-003 | ux-a11y | PASS | a11y-ab.md:7 |
| C6-AX-004 | ux-a11y | PASS | public-a11y.md:138 |
| C6-AX-005 | ux-a11y | PASS | a11y-ab.md:8 |
| C6-AX-006 | ux-a11y | PASS | a11y-ab.md:9 |
| C6-AX-007 | ux-a11y | UNVERIFIED | public-a11y.md:141 |
| C6-AX-008 | ux-a11y | PASS | a11y-ab.md:10 |
| C6-AX-009 | ux-a11y | PASS | a11y-member-lane.md:12 |
| C6-AX-010 | ux-a11y | PASS | a11y-member-lane.md:13 |
| C6-AX-011 | ux-a11y | UNVERIFIED | public-a11y.md:145 |
| C6-AX-012 | ux-a11y | PASS | a11y-member-lane.md:15 |
| C6-AX-013 | ux-a11y | PASS | a11y-member-lane.md:16 |
| C6-AX-014 | ux-a11y | UNVERIFIED | public-a11y.md:148 |
| C6-AX-015 | ux-a11y | UNVERIFIED | public-a11y.md:149 |
| C6-AX-016 | ux-a11y | UNVERIFIED | public-a11y.md:150 |
| C6-AX-017 | ux-a11y | UNVERIFIED | public-a11y.md:151 |
| C6-AX-018 | ux-a11y | UNVERIFIED | public-a11y.md:152 |
| C6-AX-019 | ux-a11y | UNVERIFIED | public-a11y.md:153 |
| C6-MB-001 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-002 | ux-member | PASS | member.md:152 |
| C6-MB-003 | ux-member | PASS (1440; cancel path not driven) | member.md:8 |
| C6-MB-004 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-005 | ux-member | PASS | member.md:9 |
| C6-MB-006 | ux-member | PASS (1440) | member.md:10 |
| C6-MB-007 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-008 | ux-member | PASS (1440; error/empty states not driven) | member.md:24 |
| C6-MB-009 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-010 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-011 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-012 | ux-member | PASS | member.md:170 |
| C6-MB-013 | ux-member | PASS | member.md:171 |
| C6-MB-014 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-015 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-016 | ux-member | PASS (1440; Archived/Done cards not each driven) | member.md:11 |
| C6-MB-017 | ux-member | PASS | member.md:114 |
| C6-MB-018 | ux-member | PASS (1440) | member.md:13 |
| C6-MB-019 | ux-member | PASS (1440) | member.md:14 |
| C6-MB-020 | ux-member | PASS (1440) | member.md:15 |
| C6-MB-021 | ux-member | PASS (1440) | member.md:16 |
| C6-MB-022 | ux-member | PASS (1440) | member.md:17 |
| C6-MB-023 | ux-member | PASS | member.md:91 |
| C6-MB-024 | ux-member | PASS | member.md:81 |
| C6-MB-025 | ux-member | PASS (1440) | member.md:18 |
| C6-MB-026 | ux-member | PASS (1440) | member.md:19 |
| C6-MB-027 | ux-member | PASS (1440) | member.md:20 |
| C6-MB-028 | ux-member | PASS (1440) | member.md:21 |
| C6-MB-029 | ux-member | PASS (1440; cancel path not driven) | member.md:22 |
| C6-MB-030 | ux-member | UNVERIFIED | member.md:153 |
| C6-MB-031 | ux-member | PASS | member.md:92 |
| C6-MB-032 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-033 | ux-member | UNVERIFIED | member.md:98 |
| C6-MB-034 | ux-member | UNVERIFIED | member.md:98 |
| C6-MB-035 | ux-member | PASS | member.md:181 |
| C6-MB-036 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-037 | ux-member | PASS | member.md:175 |
| C6-MB-038 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-039 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-040 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-041 | ux-member | PASS (1440) | member.md:29 |
| C6-MB-042 | ux-member | UNVERIFIED | member.md:155 |
| C6-MB-043 | ux-member | PASS | member.md:179 |
| C6-MB-044 | ux-member | UNVERIFIED | member.md:156 |
| C6-MB-045 | ux-member | PASS | member.md:176 |
| C6-MB-046 | ux-member | PASS | member.md:177 |
| C6-MB-047 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-048 | ux-member | PASS | member.md:178 |
| C6-MB-049 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-050 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-051 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-052 | ux-member | UNVERIFIED | member.md:158 |
| C6-MB-053 | ux-member | PASS (1440) | member.md:26 |
| C6-MB-054 | ux-member | UNVERIFIED | member.md:27 |
| C6-MB-055 | ux-member | UNVERIFIED | member.md:159 |
| C6-MB-056 | ux-member | UNVERIFIED | member.md:160 |
| C6-MB-057 | ux-member | UNVERIFIED | member.md:109 |
| C6-MB-058 | ux-member | PASS (390) | member.md:83 |
| C6-MB-059 | ux-member | PASS (1440; guest half not driven) | member.md:36 |
| C6-MB-060 | ux-member | UNVERIFIED | member.md:106 |
| C6-MB-061 | ux-member | UNVERIFIED | member.md:106 |
| C6-MB-062 | ux-member | PASS | member.md:107 |
| C6-MB-063 | ux-member | UNVERIFIED | member.md:161 |
| C6-MB-064 | ux-member | UNVERIFIED | member.md:162 |
| C6-MB-065 | ux-member | UNVERIFIED | member.md:163 |
| C6-MB-066 | ux-member | UNVERIFIED | member.md:164 |
| C6-MB-067 | ux-member | UNVERIFIED PARTIAL | member.md:103 |
| C6-MB-068 | ux-member | UNVERIFIED PARTIAL | member.md:103 |
| C6-MB-069 | ux-member | UNVERIFIED PARTIAL | member.md:103 |
| C6-MB-070 | ux-member | UNVERIFIED | member.md:165 |
| C6-MB-071 | ux-member | UNVERIFIED | member.md:166 |
| C6-MB-072 | ux-member | UNVERIFIED | member.md:105 |
| C6-MB-073 | ux-member | UNVERIFIED | member.md:105 |
| C6-MB-074 | ux-member | PASS | member.md:172 |
| C6-MB-075 | ux-member | PASS (in-page injection) | member.md:93 |
| C6-MB-076 | ux-member | PASS | member.md:94 |
| C6-MB-077 | ux-member | UNVERIFIED | member.md:87 |
| C6-MB-078 | ux-member | PASS | member.md:145 |
| C6-MB-079 | ux-member | UNVERIFIED | member.md:87 |
| C6-MB-080 | ux-member | PASS | member.md:95 |
| C6-MB-081 | ux-member | UNVERIFIED | member.md:167 |
| SH-01 | ux-a11y | PASS | public-a11y.md:154 |
| SH-02 | ux-a11y | PASS | public-a11y.md:155 |
| SH-03 | ux-a11y | PASS | public-a11y.md:156 |
| SH-04 | ux-a11y | UNVERIFIED | public-a11y.md:157 |
| SH-05 | ux-a11y | UNVERIFIED | public-a11y.md:158 |
| SH-06 | ux-a11y | UNVERIFIED | public-a11y.md:159 |
| SH-07 | ux-a11y | UNVERIFIED | public-a11y.md:160 |
| SH-08 | ux-a11y | UNVERIFIED | public-a11y.md:161 |
| SH-09 | ux-a11y | UNVERIFIED | public-a11y.md:162 |
| SH-10 | ux-a11y | UNVERIFIED | public-a11y.md:163 |
| SH-11 | ux-a11y | UNVERIFIED | public-a11y.md:164 |
| SH-12 | ux-a11y | UNVERIFIED | public-a11y.md:165 |
| SH-13 | ux-a11y | UNVERIFIED | public-a11y.md:166 |
| SH-14 | ux-a11y | UNVERIFIED | public-a11y.md:167 |
| SH-15 | ux-a11y | PASS | public-a11y.md:168 |
| SH-16 | ux-a11y | PASS | a11y-member-lane.md:30 |
| SH-17 | ux-a11y | PASS | public-a11y.md:170 |
| SH-18 | ux-a11y | PASS | public-a11y.md:171 |
| SH-19 | ux-a11y | PASS | public-a11y.md:172 |
| SH-20 | ux-a11y | PASS | public-a11y.md:173 |
| SH-21 | ux-a11y | PASS | public-a11y.md:174 |
| SH-22 | ux-a11y | PASS | public-a11y.md:175 |
| SH-23 | ux-a11y | PASS | public-a11y.md:176 |
| SH-24 | ux-a11y | PASS | public-a11y.md:177 |
| SH-25 | ux-a11y | PASS | public-a11y.md:178 |
| SH-26 | ux-a11y | PASS | public-a11y.md:179 |
| SH-27 | ux-a11y | PASS | public-a11y.md:180 |
| SH-28 | ux-a11y | PASS | public-a11y.md:181 |
| SH-29 | ux-a11y | PASS | public-a11y.md:182 |
| SH-30 | ux-a11y | PASS | public-a11y.md:183 |
| SH-31 | ux-a11y | PASS | public-a11y.md:184 |
| SH-32 | ux-a11y | PASS | public-a11y.md:185 |
| SH-33 | ux-a11y | PASS | public-a11y.md:186 |
| SH-34 | ux-a11y | PASS | public-a11y.md:187 |
| SH-35 | ux-a11y | PASS | public-a11y.md:188 |
| SH-36 | ux-a11y | PASS | public-a11y.md:189 |
| SH-37 | ux-a11y | PASS | public-a11y.md:190 |
| SH-38 | ux-a11y | PASS | public-a11y.md:191 |
| SH-39 | ux-a11y | PASS | public-a11y.md:192 |
| SH-40 | ux-a11y | PASS | public-a11y.md:193 |
| SH-41 | ux-a11y | PASS | public-a11y.md:194 |
| SH-42 | ux-a11y | PASS | public-a11y.md:195 |
| SH-43 | ux-a11y | PASS | a11y-member-lane.md:54 |
| SH-44 | ux-a11y | UNVERIFIED | public-a11y.md:197 |
| OV-01 | ux-admin-content | PASS | admin-content.md:4 |
| OV-02 | ux-admin-content | PASS | admin-content.md:5 |
| OV-03 | ux-admin-content | PASS | admin-content.md:6 |
| OV-04 | ux-admin-content | PASS | admin-content.md:7 |
| OV-05 | ux-admin-content | PASS | admin-content.md:8 |
| OV-06 | ux-admin-content | PASS | admin-content.md:9 |
| OV-07 | ux-admin-content | PASS | admin-content.md:10 |
| OV-08 | ux-admin-content | UNVERIFIED | admin-content.md:11 |
| OV-09 | ux-admin-content | PASS | admin-content.md:12 |
| OV-10 | ux-admin-content | PASS | admin-content.md:13 |
| OV-11 | ux-admin-content | PASS | admin-content.md:14 |
| OV-12 | ux-admin-content | PASS | admin-content.md:15 |
| OV-13 | ux-admin-content | PASS | admin-content.md:16 |
| OV-14 | ux-admin-content | UNVERIFIED | admin-content.md:17 |
| OV-15 | ux-admin-content | PASS | admin-content.md:18 |
| AP-01 | ux-admin-content | PASS | admin-content.md:19 |
| AP-02 | ux-admin-content | PASS | admin-content.md:20 |
| AP-03 | ux-admin-content | PASS | admin-content.md:21 |
| AP-04 | ux-admin-content | PASS | admin-content.md:22 |
| AP-05 | ux-admin-content | PASS | admin-content.md:23 |
| AP-06 | ux-admin-content | PASS | admin-content.md:24 |
| AP-07 | ux-admin-content | PASS | admin-content.md:25 |
| AP-08 | ux-admin-content | PASS | admin-content.md:26 |
| AP-09 | ux-admin-content | PASS | admin-content.md:27 |
| AP-10 | ux-admin-content | PASS | admin-content.md:28 |
| AP-11 | ux-admin-content | PASS | admin-content.md:29 |
| AP-12 | ux-admin-content | PASS | admin-content.md:30 |
| AP-13 | ux-admin-content | PASS | admin-content.md:31 |
| AP-14 | ux-admin-content | PASS | admin-content.md:32 |
| AP-15 | ux-admin-content | UNVERIFIED | admin-content.md:33 |
| AP-16 | ux-admin-content | PASS | admin-content.md:34 |
| AP-17 | ux-admin-content | PASS | admin-content.md:35 |
| AP-18 | ux-admin-content | UNVERIFIED | admin-content.md:36 |
| AP-19 | ux-admin-content | UNVERIFIED | admin-content.md:37 |
| AP-20 | ux-admin-content | PASS | admin-content.md:38 |
| AP-21 | ux-admin-content | PASS | admin-content.md:39 |
| AP-22 | ux-admin-content | PASS | admin-content.md:40 |
| AP-23 | ux-admin-content | PASS | admin-content.md:41 |
| AP-24 | ux-admin-content | PASS | admin-content.md:42 |
| AP-25 | ux-admin-content | PASS | admin-content.md:43 |
| ED-01 | ux-admin-content | PASS | admin-content.md:44 |
| ED-02 | ux-admin-content | PASS | admin-content.md:45 |
| ED-03 | ux-admin-content | PASS | admin-content.md:46 |
| ED-04 | ux-admin-content | UNVERIFIED | admin-content.md:47 |
| ED-05 | ux-admin-content | PASS | admin-content.md:48 |
| ED-06 | ux-admin-content | PASS | admin-content.md:49 |
| ED-07 | ux-admin-content | PASS | admin-content.md:50 |
| ED-08 | ux-admin-content | PASS | admin-content.md:51 |
| ED-09 | ux-admin-content | PASS | admin-content.md:52 |
| ED-10 | ux-admin-content | PASS | admin-content.md:53 |
| ED-11 | ux-admin-content | PASS | admin-content.md:54 |
| ED-12 | ux-admin-content | PASS | admin-content.md:55 |
| ED-13 | ux-admin-content | PASS | admin-content.md:56 |
| ED-14 | ux-admin-content | PASS | admin-content.md:57 |
| ED-15 | ux-admin-content | PASS | admin-content.md:58 |
| ED-16 | ux-admin-content | PASS | admin-content.md:59 |
| ED-17 | ux-admin-content | PASS | admin-content.md:60 |
| ED-18 | ux-admin-content | PASS | admin-content.md:61 |
| ED-19 | ux-admin-content | PASS | admin-content.md:62 |
| ED-20 | ux-admin-content | PASS | admin-content.md:63 |
| ED-21 | ux-admin-content | UNVERIFIED | admin-content.md:64 |
| ED-22 | ux-admin-content | PASS | admin-content.md:65 |
| RM-01 | ux-admin-content | PASS | admin-content.md:66 |
| RM-02 | ux-admin-content | FAIL | admin-content.md:67 |
| RM-03 | ux-admin-content | UNVERIFIED | admin-content.md:68 |
| RM-04 | ux-admin-content | PASS | admin-content.md:69 |
| RM-05 | ux-admin-content | PASS | admin-content.md:70 |
| RM-06 | ux-admin-content | PASS | admin-resources.md:6 |
| RM-07 | ux-admin-content | PASS | admin-content.md:72 |
| RM-08 | ux-admin-content | PASS | admin-content.md:73 |
| RM-09 | ux-admin-content | PASS | admin-content.md:74 |
| RM-10 | ux-admin-content | PASS | admin-content.md:75 |
| RM-11 | ux-admin-content | PASS | admin-content.md:76 |
| RM-12 | ux-admin-content | PASS | admin-content.md:77 |
| RM-13 | ux-admin-content | PASS | admin-content.md:78 |
| RM-14 | ux-admin-content | PASS | admin-content.md:79 |
| RM-15 | ux-admin-content | PASS | admin-content.md:80 |
| RM-16 | ux-admin-content | PASS | admin-content.md:81 |
| RM-17 | ux-admin-content | PASS | admin-content.md:82 |
| RM-18 | ux-admin-content | PASS | admin-content.md:83 |
| RM-19 | ux-admin-content | PASS | admin-content.md:84 |
| RM-20 | ux-admin-content | PASS | admin-content.md:85 |
| RM-21 | ux-admin-content | PASS | admin-content.md:86 |
| RM-22 | ux-admin-content | PASS | admin-content.md:87 |
| RM-23 | ux-admin-content | PASS | admin-content.md:88 |
| RM-24 | ux-admin-content | PASS | admin-resources.md:7 |
| RM-25 | ux-admin-content | PASS | admin-content.md:90 |
| RM-26 | ux-admin-content | PASS | admin-content.md:91 |
| RM-27 | ux-admin-content | PASS | admin-content.md:92 |
| RM-28 | ux-admin-content | PASS | admin-resources.md:8 |
| RM-29 | ux-admin-content | PASS | admin-content.md:94 |
| RM-30 | ux-admin-content | PASS | admin-content.md:95 |
| RM-31 | ux-admin-content | PASS | admin-resources.md:9 |
| RM-32 | ux-admin-content | PASS | admin-resources.md:10 |
| RM-33 | ux-admin-content | PASS | admin-content.md:98 |
| RM-34 | ux-admin-content | PASS | admin-content.md:99 |
| RM-35 | ux-admin-content | PASS | admin-content.md:100 |
| RM-36 | ux-admin-content | PASS | admin-content.md:101 |
| RM-37 | ux-admin-content | PASS | admin-content.md:102 |
| RM-38 | ux-admin-content | PASS | admin-resources.md:11 |
| RM-39 | ux-admin-content | PASS | admin-content.md:104 |
| RM-40 | ux-admin-content | PASS | admin-content.md:105 |
| RM-41 | ux-admin-content | PASS | admin-content.md:106 |
| RM-42 | ux-admin-content | PASS | admin-content.md:107 |
| RM-43 | ux-admin-content | PASS | admin-content.md:108 |
| RM-44 | ux-admin-content | PASS | admin-content.md:109 |
| RM-45 | ux-admin-content | PASS | admin-content.md:110 |
| RM-46 | ux-admin-content | PASS | admin-content.md:111 |
| RM-47 | ux-admin-content | PASS | admin-content.md:112 |
| RM-48 | ux-admin-content | PASS | admin-content.md:113 |
| RM-49 | ux-admin-content | PASS | admin-content.md:114 |
| RM-50 | ux-admin-content | PASS | admin-content.md:115 |
| RM-51 | ux-admin-content | PASS | admin-content.md:116 |
| RM-52 | ux-admin-content | PASS | admin-content.md:117 |
| RM-53 | ux-admin-content | PASS | admin-content.md:118 |
| RM-54 | ux-admin-content | PASS | admin-content.md:119 |
| RM-55 | ux-admin-content | PASS | admin-content.md:120 |
| RM-56 | ux-admin-content | PASS | admin-content.md:121 |
| RM-57 | ux-admin-content | PASS | admin-content.md:122 |
| RM-58 | ux-admin-content | PASS | admin-content.md:123 |
| RM-59 | ux-admin-content | PASS | admin-content.md:124 |
| RM-60 | ux-admin-content | PASS | admin-content.md:125 |
| RM-61 | ux-admin-content | PASS | admin-content.md:126 |
| RM-62 | ux-admin-content | PASS | admin-content.md:127 |
| RM-63 | ux-admin-content | PASS | admin-content.md:128 |
| RM-64 | ux-admin-content | PASS | admin-content.md:129 |
| RM-65 | ux-admin-content | PASS | admin-content.md:130 |
| RM-66 | ux-admin-content | PASS | admin-content.md:131 |
| RM-67 | ux-admin-content | PASS | admin-content.md:132 |
| RM-68 | ux-admin-content | PASS | admin-content.md:133 |
| RM-69 | ux-admin-content | PASS | admin-content.md:134 |
| RM-70 | ux-admin-content | PASS | admin-content.md:135 |
| RM-71 | ux-admin-content | PASS | admin-content.md:136 |
| RM-72 | ux-admin-content | PASS | admin-content.md:137 |
| RM-73 | ux-admin-content | PASS | admin-resources.md:26 |
| RM-74 | ux-admin-content | PASS | admin-resources.md:27 |
| CAT-01 | ux-admin-content | PASS | admin-content.md:140 |
| CAT-02 | ux-admin-content | FAIL | admin-content.md:141 |
| CAT-03 | ux-admin-content | PASS | admin-content.md:142 |
| CAT-04 | ux-admin-content | PASS | admin-content.md:143 |
| CAT-05 | ux-admin-content | PASS | admin-content.md:144 |
| CAT-06 | ux-admin-content | PASS | admin-taxonomy-ab.md:11 |
| CAT-07 | ux-admin-content | PASS | admin-content.md:146 |
| CAT-08 | ux-admin-content | PASS | admin-content.md:147 |
| CAT-09 | ux-admin-content | PASS | admin-content.md:148 |
| CAT-10 | ux-admin-content | PASS | admin-taxonomy-ab.md:2 |
| CAT-11 | ux-admin-content | PASS | admin-taxonomy-ab.md:3 |
| CAT-12 | ux-admin-content | PASS | admin-content.md:151 |
| CAT-13 | ux-admin-content | PASS | admin-taxonomy-ab.md:5 |
| CAT-14 | ux-admin-content | PASS | admin-content.md:153 |
| CAT-15 | ux-admin-content | PASS | admin-taxonomy-ab.md:6 |
| CAT-16 | ux-admin-content | PASS | admin-taxonomy-ab.md:7 |
| CAT-17 | ux-admin-content | PASS | admin-taxonomy-ab.md:8 |
| CAT-18 | ux-admin-content | PASS | admin-taxonomy-ab.md:9 |
| CAT-19 | ux-admin-content | PASS | admin-taxonomy-ab.md:10 |
| CAT-20 | ux-admin-content | PASS | admin-taxonomy-ab.md:12 |
| CAT-21 | ux-admin-content | PASS | admin-taxonomy-ab.md:13 |
| CAT-22 | ux-admin-content | PASS | admin-taxonomy-ab.md:14 |
| CAT-23 | ux-admin-content | PASS | admin-taxonomy-ab.md:15 |
| SC-01 | ux-admin-content | PASS | admin-content.md:163 |
| SC-02 | ux-admin-content | FAIL | admin-content.md:164 |
| SC-03 | ux-admin-content | UNVERIFIED | admin-content.md:165 |
| SC-04 | ux-admin-content | PASS | admin-content.md:166 |
| SC-05 | ux-admin-content | UNVERIFIED | admin-content.md:167 |
| SC-06 | ux-admin-content | UNVERIFIED | admin-content.md:168 |
| SC-07 | ux-admin-content | UNVERIFIED | admin-content.md:169 |
| SC-08 | ux-admin-content | PASS | admin-content.md:170 |
| SC-09 | ux-admin-content | UNVERIFIED | admin-content.md:171 |
| SC-10 | ux-admin-content | UNVERIFIED | admin-content.md:172 |
| SC-11 | ux-admin-content | UNVERIFIED | admin-content.md:173 |
| SC-12 | ux-admin-content | UNVERIFIED | admin-content.md:174 |
| SC-13 | ux-admin-content | PASS | admin-content.md:175 |
| SC-14 | ux-admin-content | PASS | admin-content.md:176 |
| SC-15 | ux-admin-content | UNVERIFIED | admin-content.md:177 |
| SC-16 | ux-admin-content | UNVERIFIED | admin-content.md:178 |
| SC-17 | ux-admin-content | UNVERIFIED | admin-content.md:179 |
| SC-18 | ux-admin-content | UNVERIFIED | admin-content.md:180 |
| SC-19 | ux-admin-content | UNVERIFIED | admin-content.md:181 |
| SC-20 | ux-admin-content | UNVERIFIED | admin-content.md:182 |
| SC-21 | ux-admin-content | UNVERIFIED | admin-content.md:183 |
| SC-22 | ux-admin-content | UNVERIFIED | admin-content.md:184 |
| SC-23 | ux-admin-content | UNVERIFIED | admin-content.md:185 |
| SC-24 | ux-admin-content | PASS | admin-content.md:186 |
| SC-25 | ux-admin-content | UNVERIFIED | admin-content.md:187 |
| SSC-01 | ux-admin-content | PASS | admin-content.md:188 |
| SSC-02 | ux-admin-content | PASS | admin-content.md:189 |
| SSC-03 | ux-admin-content | UNVERIFIED | admin-content.md:190 |
| SSC-04 | ux-admin-content | PASS | admin-content.md:191 |
| SSC-05 | ux-admin-content | UNVERIFIED | admin-content.md:192 |
| SSC-06 | ux-admin-content | UNVERIFIED | admin-content.md:193 |
| SSC-07 | ux-admin-content | UNVERIFIED | admin-content.md:194 |
| SSC-08 | ux-admin-content | UNVERIFIED | admin-content.md:195 |
| SSC-09 | ux-admin-content | UNVERIFIED | admin-content.md:196 |
| SSC-10 | ux-admin-content | UNVERIFIED | admin-content.md:197 |
| SSC-11 | ux-admin-content | UNVERIFIED | admin-content.md:198 |
| SSC-12 | ux-admin-content | UNVERIFIED | admin-content.md:199 |
| SSC-13 | ux-admin-content | UNVERIFIED | admin-content.md:200 |
| SSC-14 | ux-admin-content | UNVERIFIED | admin-content.md:201 |
| SSC-15 | ux-admin-content | UNVERIFIED | admin-content.md:202 |
| SSC-16 | ux-admin-content | UNVERIFIED | admin-content.md:203 |
| SSC-17 | ux-admin-content | UNVERIFIED | admin-content.md:204 |
| SSC-18 | ux-admin-content | UNVERIFIED | admin-content.md:205 |
| SSC-19 | ux-admin-content | UNVERIFIED | admin-content.md:206 |
| SSC-20 | ux-admin-content | UNVERIFIED | admin-content.md:207 |
| SSC-21 | ux-admin-content | UNVERIFIED | admin-content.md:208 |
| SSC-22 | ux-admin-content | UNVERIFIED | admin-content.md:209 |
| SSC-23 | ux-admin-content | UNVERIFIED | admin-content.md:210 |
| SSC-24 | ux-admin-content | UNVERIFIED | admin-content.md:211 |
| SSC-25 | ux-admin-content | UNVERIFIED | admin-content.md:212 |
| SSC-26 | ux-admin-content | UNVERIFIED | admin-content.md:213 |
| JN-01 | ux-admin-content | PASS | admin-content.md:214 |
| JN-02 | ux-admin-content | FAIL | admin-content.md:215 |
| JN-03 | ux-admin-content | UNVERIFIED | admin-content.md:216 |
| JN-04 | ux-admin-content | PASS | admin-content.md:217 |
| JN-05 | ux-admin-content | PASS | admin-content.md:218 |
| JN-06 | ux-admin-content | PASS | admin-content.md:219 |
| JN-07 | ux-admin-content | PASS | admin-content.md:220 |
| JN-08 | ux-admin-content | UNVERIFIED | admin-content.md:221 |
| JN-09 | ux-admin-content | UNVERIFIED | admin-content.md:222 |
| JN-10 | ux-admin-content | PASS | admin-content.md:223 |
| JN-11 | ux-admin-content | PASS | admin-content.md:224 |
| JN-12 | ux-admin-content | PASS | admin-content.md:225 |
| JN-13 | ux-admin-content | UNVERIFIED | admin-content.md:226 |
| JN-14 | ux-admin-content | PASS | admin-content.md:227 |
| JN-15 | ux-admin-content | PASS | admin-content.md:228 |
| JN-16 | ux-admin-content | PASS | admin-content.md:229 |
| JN-17 | ux-admin-content | PASS | admin-content.md:230 |
| JN-18 | ux-admin-content | UNVERIFIED | admin-content.md:231 |
| JN-19 | ux-admin-content | PASS | admin-content.md:232 |
| JN-20 | ux-admin-content | PASS | admin-content.md:233 |
| JN-21 | ux-admin-content | UNVERIFIED | admin-content.md:234 |
| JN-22 | ux-admin-content | PASS | admin-content.md:235 |
| JN-23 | ux-admin-content | PASS | admin-content.md:236 |
| JN-24 | ux-admin-content | UNVERIFIED | admin-content.md:237 |
| JN-25 | ux-admin-content | UNVERIFIED | admin-content.md:238 |
| JN-26 | ux-admin-content | PASS | admin-content.md:239 |
| JN-27 | ux-admin-content | PASS | admin-content.md:240 |
| JN-28 | ux-admin-content | UNVERIFIED | admin-content.md:241 |
| JN-29 | ux-admin-content | UNVERIFIED | admin-content.md:242 |
| EN-01 | ux-admin-ai | PASS | admin-ops-ai.md:3 |
| EN-02 | ux-admin-ai | PASS | admin-ops-ai.md:4 |
| EN-03 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:5 |
| EN-04 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:6 |
| EN-05 | ux-admin-ai | PASS | admin-ops-ai.md:7 |
| EN-06 | ux-admin-ai | PASS | admin-ops-ai.md:8 |
| EN-07 | ux-admin-ai | PASS | admin-ops-ai.md:9 |
| EN-08 | ux-admin-ai | PASS | admin-ops-ai.md:10 |
| EN-09 | ux-admin-ai | PASS | admin-ops-ai.md:11 |
| EN-10 | ux-admin-ai | PASS | admin-ops-ai.md:12 |
| EN-11 | ux-admin-ai | PASS | admin-ops-ai.md:13 |
| EN-12 | ux-admin-ai | PASS | admin-ops-ai.md:14 |
| EN-13 | ux-admin-ai | PASS | admin-ops-ai.md:15 |
| EN-14 | ux-admin-ai | PASS | admin-ops-ai.md:16 |
| EN-15 | ux-admin-ai | PASS | admin-ops-ai.md:17 |
| EN-16 | ux-admin-ai | PASS | admin-ops-ai.md:18 |
| EN-17 | ux-admin-ai | PASS | admin-ops-ai.md:19 |
| EN-18 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:20 |
| EN-19 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:21 |
| EN-20 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:22 |
| EN-21 | ux-admin-ai | PASS | admin-ops-ai.md:23 |
| EN-22 | ux-admin-ai | PASS | admin-ops-ai.md:24 |
| EN-23 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:25 |
| EN-24 | ux-admin-ai | PASS | admin-ops-ai.md:26 |
| EN-25 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:27 |
| EN-26 | ux-admin-ai | PASS | admin-ops-ai.md:28 |
| EN-27 | ux-admin-ai | PASS | admin-ops-ai.md:29 |
| EN-28 | ux-admin-ai | PASS | admin-ops-ai.md:30 |
| EN-29 | ux-admin-ai | PASS | admin-ops-ai.md:31 |
| EN-30 | ux-admin-ai | PASS | admin-ops-ai.md:32 |
| EN-31 | ux-admin-ai | PASS | admin-ops-ai.md:33 |
| RS-01 | ux-admin-ai | PASS | admin-ops-ai.md:34 |
| RS-02 | ux-admin-ai | PASS | admin-ops-ai.md:35 |
| RS-03 | ux-admin-ai | PASS | admin-ops-ai.md:36 |
| RS-04 | ux-admin-ai | PASS | admin-ops-ai.md:37 |
| RS-05 | ux-admin-ai | PASS | admin-ops-ai.md:38 |
| RS-06 | ux-admin-ai | PASS | admin-ops-ai.md:39 |
| RS-07 | ux-admin-ai | PASS | admin-ops-ai.md:40 |
| RS-08 | ux-admin-ai | PASS | admin-ops-ai.md:41 |
| RS-09 | ux-admin-ai | PASS | admin-ops-ai.md:42 |
| RS-10 | ux-admin-ai | PASS | admin-ops-ai.md:43 |
| RS-11 | ux-admin-ai | PASS | admin-ops-ai.md:44 |
| RS-12 | ux-admin-ai | PASS | admin-ops-ai.md:45 |
| RS-13 | ux-admin-ai | PASS | admin-ops-ai.md:46 |
| RS-14 | ux-admin-ai | PASS | admin-ops-ai.md:47 |
| RS-15 | ux-admin-ai | PASS | admin-ops-ai.md:48 |
| RS-16 | ux-admin-ai | PASS | admin-ops-ai.md:49 |
| RS-17 | ux-admin-ai | PASS | admin-ops-ai.md:50 |
| RS-18 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:51 |
| RS-19 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:52 |
| RS-20 | ux-admin-ai | PASS | admin-ops-ai.md:53 |
| RS-21 | ux-admin-ai | PASS | admin-ops-ai.md:54 |
| RS-22 | ux-admin-ai | PASS | admin-ops-ai.md:55 |
| RS-23 | ux-admin-ai | PASS | admin-ops-ai.md:56 |
| RS-24 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:57 |
| RS-25 | ux-admin-ai | PASS | admin-ops-ai.md:58 |
| RS-26 | ux-admin-ai | PASS | admin-ops-ai.md:59 |
| RS-27 | ux-admin-ai | PASS | admin-ops-ai.md:60 |
| RS-28 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:61 |
| RS-29 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:62 |
| RS-30 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:63 |
| RS-31 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:64 |
| RS-32 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:65 |
| RS-33 | ux-admin-ai | PASS | admin-ops-ai.md:66 |
| RS-34 | ux-admin-ai | PASS | admin-ops-ai.md:67 |
| RS-35 | ux-admin-ai | PASS | admin-ops-ai.md:68 |
| RS-36 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:69 |
| RS-37 | ux-admin-ai | PASS | admin-ops-ai.md:70 |
| RS-38 | ux-admin-ai | FAIL | admin-ops-ai.md:71 |
| RS-39 | ux-admin-ai | PASS | admin-ops-ai.md:72 |
| RS-40 | ux-admin-ai | PASS | admin-ops-ai.md:73 |
| RS-41 | ux-admin-ai | PASS | admin-ops-ai.md:74 |
| RS-42 | ux-admin-ai | PASS | admin-ops-ai.md:75 |
| RS-43 | ux-admin-ai | PASS | admin-ops-ai.md:76 |
| RS-44 | ux-admin-ai | PASS | admin-ops-ai.md:77 |
| RS-45 | ux-admin-ai | PASS | admin-ops-ai.md:78 |
| RS-46 | ux-admin-ai | PASS | admin-ops-ai.md:79 |
| RS-47 | ux-admin-ai | PASS | admin-ops-ai.md:80 |
| RS-48 | ux-admin-ai | PASS | admin-ops-ai.md:81 |
| RS-49 | ux-admin-ai | PASS | admin-ops-ai.md:82 |
| RS-50 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:83 |
| RS-51 | ux-admin-ai | PASS | admin-ops-ai.md:84 |
| RS-52 | ux-admin-ai | PASS | admin-ops-ai.md:85 |
| RS-53 | ux-admin-ai | PASS | admin-ops-ai.md:86 |
| GH-01 | ux-admin-ai | PASS | admin-ops-ai.md:87 |
| GH-02 | ux-admin-ai | PASS | admin-ops-ai.md:88 |
| GH-03 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:89 |
| GH-04 | ux-admin-ai | PASS | admin-ops-ai.md:90 |
| GH-05 | ux-admin-ai | PASS | admin-ops-ai.md:91 |
| GH-06 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:92 |
| GH-07 | ux-admin-ai | PASS | admin-ops-ai.md:93 |
| GH-08 | ux-admin-ai | PASS | admin-ops-ai.md:94 |
| GH-09 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:95 |
| GH-10 | ux-admin-ai | PASS | admin-ops-ai.md:96 |
| GH-11 | ux-admin-ai | PASS | admin-ops-ai.md:97 |
| GH-12 | ux-admin-ai | PASS | admin-ops-ai.md:98 |
| GH-13 | ux-admin-ai | PASS | admin-ops-ai.md:99 |
| GH-14 | ux-admin-ai | PASS | admin-ops-ai.md:100 |
| GH-15 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:101 |
| GH-16 | ux-admin-ai | PASS | admin-ops-ai.md:102 |
| GH-17 | ux-admin-ai | PASS | admin-ops-ai.md:103 |
| GH-18 | ux-admin-ai | PASS | admin-ops-ai.md:104 |
| GH-19 | ux-admin-ai | PASS | admin-ops-ai.md:105 |
| GH-20 | ux-admin-ai | PASS | admin-ops-ai.md:106 |
| GH-21 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:107 |
| GH-22 | ux-admin-ai | PASS | admin-ops-ai.md:108 |
| GH-23 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:109 |
| RW-01 | ux-admin-ai | PASS | admin-ops-ai.md:110 |
| RW-02 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:111 |
| RW-03 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:112 |
| RW-04 | ux-admin-ai | PASS | admin-ops-ai.md:113 |
| RW-05 | ux-admin-ai | PASS | admin-ops-ai.md:114 |
| RW-06 | ux-admin-ai | PASS | admin-ops-ai.md:115 |
| RW-07 | ux-admin-ai | UNVERIFIED | admin-ops-ai.md:116 |
| RW-08 | ux-admin-ai | PASS | admin-ops-ai.md:117 |
| RW-09 | ux-admin-ai | PASS | admin-ops-ai.md:118 |
| EX-01 | ux-admin-ops | PASS | admin-ops-ai.md:119 |
| EX-02 | ux-admin-ops | PASS | admin-ops-ai.md:120 |
| EX-03 | ux-admin-ops | PASS | admin-ops-ai.md:121 |
| EX-04 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:122 |
| EX-05 | ux-admin-ops | PASS | admin-ops-ai.md:123 |
| EX-06 | ux-admin-ops | PASS | admin-ops-ai.md:124 |
| EX-07 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:125 |
| EX-08 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:126 |
| EX-09 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:127 |
| EX-10 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:128 |
| EX-11 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:129 |
| EX-12 | ux-admin-ops | PASS | admin-ops-ai.md:130 |
| EX-13 | ux-admin-ops | PASS | admin-ops-ai.md:131 |
| EX-14 | ux-admin-ops | PASS | admin-ops-ai.md:132 |
| EX-15 | ux-admin-ops | PASS | admin-ops-ai.md:133 |
| EX-16 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:134 |
| EX-17 | ux-admin-ops | PASS | admin-ops-ai.md:135 |
| EX-18 | ux-admin-ops | PASS | admin-ops-ai.md:136 |
| EX-19 | ux-admin-ops | PASS | admin-ops-ai.md:137 |
| EX-20 | ux-admin-ops | PASS | admin-ops-ai.md:138 |
| EX-21 | ux-admin-ops | PASS | admin-ops-ai.md:139 |
| EX-22 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:140 |
| EX-23 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:141 |
| EX-24 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:142 |
| EX-25 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:143 |
| EX-26 | ux-admin-ops | PASS | admin-ops-ai.md:144 |
| EX-27 | ux-admin-ops | PASS | admin-ops-ai.md:145 |
| DB-01 | ux-admin-ops | PASS | admin-ops-ai.md:146 |
| DB-02 | ux-admin-ops | PASS | admin-ops-ai.md:147 |
| DB-03 | ux-admin-ops | PASS | admin-ops-ai.md:148 |
| DB-04 | ux-admin-ops | PASS | admin-ops-ai.md:149 |
| DB-05 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:150 |
| DB-06 | ux-admin-ops | PASS | admin-ops-ai.md:151 |
| DB-07 | ux-admin-ops | PASS | admin-ops-ai.md:152 |
| DB-08 | ux-admin-ops | PASS | admin-ops-ai.md:153 |
| DB-09 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:154 |
| DB-10 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:155 |
| DB-11 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:156 |
| DB-12 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:157 |
| DB-13 | ux-admin-ops | PASS | admin-ops-ai.md:158 |
| DB-14 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:159 |
| US-01 | ux-admin-ops | PASS | admin-ops-ai.md:160 |
| US-02 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:161 |
| US-03 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:162 |
| US-04 | ux-admin-ops | PASS | admin-ops-ai.md:163 |
| US-05 | ux-admin-ops | PASS | admin-ops-ai.md:164 |
| US-06 | ux-admin-ops | PASS | admin-ops-ai.md:165 |
| US-07 | ux-admin-ops | PASS | admin-ops-ai.md:166 |
| US-08 | ux-admin-ops | PASS | admin-ops-ai.md:167 |
| US-09 | ux-admin-ops | PASS | admin-ops-ai.md:168 |
| US-10 | ux-admin-ops | PASS | admin-ops-ai.md:169 |
| US-11 | ux-admin-ops | PASS | admin-ops-ai.md:170 |
| US-12 | ux-admin-ops | PASS | admin-ops-ai.md:171 |
| US-13 | ux-admin-ops | PASS | admin-ops-ai.md:172 |
| US-14 | ux-admin-ops | PASS | admin-ops-ai.md:173 |
| US-15 | ux-admin-ops | PASS | admin-ops-ai.md:174 |
| US-16 | ux-admin-ops | PASS | admin-ops-ai.md:175 |
| US-17 | ux-admin-ops | PASS | admin-ops-ai.md:176 |
| US-18 | ux-admin-ops | PASS | admin-ops-ai.md:177 |
| US-19 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:178 |
| US-20 | ux-admin-ops | PASS | admin-ops-ai.md:179 |
| US-21 | ux-admin-ops | PASS | admin-ops-ai.md:180 |
| US-22 | ux-admin-ops | PASS | admin-ops-ai.md:181 |
| US-23 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:182 |
| US-24 | ux-admin-ops | PASS | admin-ops-ai.md:183 |
| US-25 | ux-admin-ops | PASS | admin-ops-ai.md:184 |
| LH-01 | ux-admin-ops | PASS | admin-ops-ai.md:185 |
| LH-02 | ux-admin-ops | PASS | admin-ops-ai.md:186 |
| LH-03 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:187 |
| LH-04 | ux-admin-ops | PASS | admin-ops-ai.md:188 |
| LH-05 | ux-admin-ops | PASS | admin-ops-ai.md:189 |
| LH-06 | ux-admin-ops | PASS | admin-ops-ai.md:190 |
| LH-07 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:191 |
| LH-08 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:192 |
| LH-09 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:193 |
| LH-10 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:194 |
| LH-11 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:195 |
| LH-12 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:196 |
| LH-13 | ux-admin-ops | PASS | admin-ops-ai.md:197 |
| LH-14 | ux-admin-ops | PASS | admin-ops-ai.md:198 |
| LH-15 | ux-admin-ops | PASS | admin-ops-ai.md:199 |
| LH-16 | ux-admin-ops | PASS | admin-ops-ai.md:200 |
| LH-17 | ux-admin-ops | PASS | admin-ops-ai.md:201 |
| LH-18 | ux-admin-ops | PASS | admin-ops-ai.md:202 |
| LH-19 | ux-admin-ops | PASS | admin-ops-ai.md:203 |
| LH-20 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:204 |
| LH-21 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:205 |
| LH-22 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:206 |
| LH-23 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:207 |
| LH-24 | ux-admin-ops | FAIL | admin-ops-ai.md:208 |
| LH-25 | ux-admin-ops | PASS | admin-ops-ai.md:209 |
| LH-26 | ux-admin-ops | PASS | admin-ops-ai.md:210 |
| LH-27 | ux-admin-ops | PASS | admin-ops-ai.md:211 |
| LH-28 | ux-admin-ops | PASS | admin-ops-ai.md:212 |
| LH-29 | ux-admin-ops | PASS | admin-ops-ai.md:213 |
| LH-30 | ux-admin-ops | PASS | admin-ops-ai.md:214 |
| LH-31 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:215 |
| LH-32 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:216 |
| DG-01 | ux-admin-ops | PASS | admin-ops-ai.md:217 |
| DG-02 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:218 |
| DG-03 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:219 |
| DG-04 | ux-admin-ops | PASS | admin-ops-ai.md:220 |
| DG-05 | ux-admin-ops | PASS | admin-ops-ai.md:221 |
| DG-06 | ux-admin-ops | PASS | admin-ops-ai.md:222 |
| DG-07 | ux-admin-ops | PASS | admin-ops-ai.md:223 |
| AU-01 | ux-admin-ops | PASS | admin-ops-ai.md:224 |
| AU-02 | ux-admin-ops | PASS | admin-ops-ai.md:225 |
| AU-03 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:226 |
| AU-04 | ux-admin-ops | PASS | admin-ops-ai.md:227 |
| AU-05 | ux-admin-ops | PASS | admin-ops-ai.md:228 |
| AU-06 | ux-admin-ops | PASS | admin-ops-ai.md:229 |
| AU-07 | ux-admin-ops | PASS | admin-ops-ai.md:230 |
| AU-08 | ux-admin-ops | PASS | admin-ops-ai.md:231 |
| AU-09 | ux-admin-ops | PASS | admin-ops-ai.md:232 |
| AU-10 | ux-admin-ops | PASS | admin-ops-ai.md:233 |
| AU-11 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:234 |
| AU-12 | ux-admin-ops | PASS | admin-ops-ai.md:235 |
| AU-13 | ux-admin-ops | PASS | admin-ops-ai.md:236 |
| AU-14 | ux-admin-ops | PASS | admin-ops-ai.md:237 |
| AU-15 | ux-admin-ops | PASS | admin-ops-ai.md:238 |
| AU-16 | ux-admin-ops | PASS | admin-ops-ai.md:239 |
| AU-17 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:240 |
| AU-18 | ux-admin-ops | PASS | admin-ops-ai.md:241 |
| AU-19 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:242 |
| AU-20 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:243 |
| AU-21 | ux-admin-ops | UNVERIFIED | admin-ops-ai.md:244 |
| AU-22 | ux-admin-ops | PASS | admin-ops-ai.md:245 |
| AU-23 | ux-admin-ops | PASS | admin-ops-ai.md:246 |
| AU-24 | ux-admin-ops | PASS | admin-ops-ai.md:247 |
| AU-25 | ux-admin-ops | PASS | admin-ops-ai.md:248 |
| AU-26 | ux-admin-ops | PASS | admin-ops-ai.md:249 |
| AU-27 | ux-admin-ops | PASS | admin-ops-ai.md:250 |

## 2. Rows with no line in any file

No inventory ID is absent from every file (0 missed). That is because `public-a11y.md` pre-lists every PC/PS/AX/SH row. The effectively-missed rows are the placeholders below, never driven by any lane:

- **ux-public-core** (19): C6-PC-007, C6-PC-014, C6-PC-017, C6-PC-025..026, C6-PC-030, C6-PC-032..035, C6-PC-038, C6-PC-049, C6-PC-051..053, C6-PC-059..060, C6-PC-062, C6-PC-065
- **ux-public-secondary** (15): C6-PS-016, C6-PS-026, C6-PS-028, C6-PS-031..033, C6-PS-035..038, C6-PS-046..047, C6-PS-049, C6-PS-058, C6-PS-062
- **ux-a11y** (7): C6-AX-011, C6-AX-014..019

Placeholder total: 41. Admin lanes have no pure-placeholder rows; their unknowns are explicit "not exercised in this pass (time)" lines, counted under not-driven.

## 3. UNVERIFIED rows by reason

Classified by keyword on the evidence text of the resolved line, with per-ID overrides from the MB "see reasons" line in member.md. Judgement calls are listed in the notes below. Category `forced-state` is an addition to your five: rows needing a signed-out / non-admin / expired session or a forced API failure that the sweep could not produce. Fold it into not-driven or no-data if you prefer.

### owner-gated (grant now given; QA rows / own submissions / reversible writes only, per the grant text in admin-content.notes.md) — 49

- ux-public-core (1): C6-PC-064
- ux-public-secondary (3): C6-PS-048, C6-PS-050, C6-PS-054
- ux-member (27): C6-MB-004, C6-MB-011, C6-MB-014..015, C6-MB-030, C6-MB-038..039, C6-MB-042, C6-MB-044, C6-MB-052, C6-MB-054..056, C6-MB-060..061, C6-MB-063..073, C6-MB-081
- ux-a11y (5): SH-04..08
- ux-admin-content (12): SC-12, SC-19, SC-22..23, SC-25, SSC-13, SSC-20, SSC-23..24, SSC-26, JN-13, JN-25
- ux-admin-ai (1): GH-23

### paid (model/token spend; run only with small limits and explicit approval) — 20

- ux-public-secondary (1): C6-PS-012
- ux-member (2): C6-MB-007, C6-MB-040
- ux-admin-ai (5): RS-19, RS-31, RS-50, GH-06, GH-09
- ux-admin-ops (12): EX-04, EX-07, EX-11, EX-25, DB-05, DB-09, US-19, US-23, LH-07, LH-11, LH-21..22

### no-data-on-prod (empty/active/failed state does not exist on prod; seed through the real UI or report UNVERIFIED with the precondition) — 38

- ux-member (4): C6-MB-033..034, C6-MB-050..051
- ux-a11y (1): SH-13
- ux-admin-content (7): OV-08, OV-14, AP-15, AP-19, ED-04, ED-21, JN-03
- ux-admin-ai (15): EN-04, EN-18..20, EN-25, RS-18, RS-24, RS-28..30, RS-32, RS-36, GH-03, GH-15, GH-21
- ux-admin-ops (11): DB-10..12, DB-14, LH-03, LH-08..10, LH-20, LH-23, LH-31

### needs-real-device (screen reader, real coarse pointer) — 4

- ux-public-core (1): C6-PC-003
- ux-member (2): C6-MB-077, C6-MB-079
- ux-a11y (1): SH-44

### forced-state (signed-out / non-admin / expired session, or forced API failure) — 44

- ux-public-core (6): C6-PC-046, C6-PC-050, C6-PC-054, C6-PC-057..058, C6-PC-061
- ux-public-secondary (4): C6-PS-011, C6-PS-021, C6-PS-029, C6-PS-051
- ux-member (4): C6-MB-001, C6-MB-032, C6-MB-049, C6-MB-057
- ux-a11y (5): SH-09..12, SH-14
- ux-admin-content (3): RM-03, JN-08, JN-18
- ux-admin-ai (4): EN-03, RW-02..03, RW-07
- ux-admin-ops (18): EX-08..10, EX-16, EX-22..24, US-02..03, LH-12, DG-02..03, AU-03, AU-11, AU-17, AU-19..21

### not-driven (no blocker recorded; simply not reached) — 117

- ux-public-core (37): C6-PC-001, C6-PC-005, C6-PC-007..008, C6-PC-013..015, C6-PC-017..019, C6-PC-022..023, C6-PC-025..026, C6-PC-029..030, C6-PC-032..035, C6-PC-037..038, C6-PC-040, C6-PC-042, C6-PC-044, C6-PC-047, C6-PC-049, C6-PC-051..053, C6-PC-055..056, C6-PC-059..060, C6-PC-062..063, C6-PC-065
- ux-public-secondary (29): C6-PS-001, C6-PS-005, C6-PS-007, C6-PS-015..016, C6-PS-022, C6-PS-024..028, C6-PS-031..033, C6-PS-035..040, C6-PS-042..043, C6-PS-046..047, C6-PS-049, C6-PS-057..059, C6-PS-062
- ux-a11y (8): C6-AX-007, C6-AX-011, C6-AX-014..019
- ux-member (4): C6-MB-009..010, C6-MB-036, C6-MB-047
- ux-admin-content (37): AP-18, SC-03, SC-05..07, SC-09..11, SC-15..18, SC-20..21, SSC-03, SSC-05..12, SSC-14..19, SSC-21..22, SSC-25, JN-09, JN-21, JN-24, JN-28..29
- ux-admin-ai (1): EN-23
- ux-admin-ops (1): LH-32

### unclassified (review by hand) — 0

(none)

Category totals: owner-gated 49, paid 20, no-data 38, needs-real-device 4, forced-state 44, not-driven 117, unclassified 0 = 272 (UNVERIFIED 272).

## 4. Proposed sweep-2 lanes

Six lanes by surface; every ID in exactly one lane (checked: 760 unique). "Open" = rows not PASS today (FAIL + UNVERIFIED), the real sweep-2 workload.

| Lane | Rows | Open | Contents |
|---|---|---|---|
| S2-1 public browse + guest a11y | 119 | 68 | C6-AX, C6-PC, C6-PS |
| S2-2 member + learning + account/legal/auth | 110 | 66 | C6-MB, C6-PS |
| S2-3 admin shell + queues + users + journeys | 160 | 34 | AP, ED, JN, OV, SH, US |
| S2-4 admin resources + categories + subcategories + sub-subcategories | 148 | 45 | CAT, RM, SC, SSC |
| S2-5 admin enrichment + github + database + digests | 84 | 24 | DB, DG, EN, GH, RW |
| S2-6 admin researcher + audit + export + link health | 139 | 42 | AU, EX, LH, RS |

### S2-1 public browse + guest a11y — 119 rows, 68 open

Session: guest isolated context (`isolatedContext`), 1440/820/390; SH/admin not in this lane.

All IDs: C6-PC-001..066, C6-PS-001..022, C6-PS-052..063, C6-AX-001..019

Open IDs: C6-PC-001, C6-PC-003, C6-PC-005, C6-PC-007..008, C6-PC-013..015, C6-PC-017..019, C6-PC-022..023, C6-PC-025..026, C6-PC-029..030, C6-PC-032..035, C6-PC-037..038, C6-PC-040, C6-PC-042, C6-PC-044, C6-PC-046..047, C6-PC-049..065, C6-PS-001, C6-PS-005, C6-PS-007, C6-PS-010..012, C6-PS-015..016, C6-PS-021..022, C6-PS-054, C6-PS-057..059, C6-PS-062, C6-AX-007, C6-AX-011, C6-AX-014..019

### S2-2 member + learning + account/legal/auth — 110 rows, 66 open

Session: owner admin session in own tab for member/admin rows; guest isolated context for the PS-039..051 public pages; 1440/820/390.

All IDs: C6-MB-001..081, C6-PS-023..051

Open IDs: C6-MB-001, C6-MB-004, C6-MB-007, C6-MB-009..011, C6-MB-014..015, C6-MB-030, C6-MB-032..034, C6-MB-036, C6-MB-038..040, C6-MB-042, C6-MB-044, C6-MB-047, C6-MB-049..052, C6-MB-054..057, C6-MB-060..061, C6-MB-063..073, C6-MB-077, C6-MB-079, C6-MB-081, C6-PS-024..029, C6-PS-031..033, C6-PS-035..040, C6-PS-042..043, C6-PS-046..051

### S2-3 admin shell + queues + users + journeys — 160 rows, 34 open

Session: owner admin session in own tab; 1440 plus 820/390 (cycle-01 admin lanes ran 1440 only for most rows).

All IDs: SH-01..44, OV-01..15, AP-01..25, ED-01..22, US-01..25, JN-01..29

Open IDs: SH-04..14, SH-44, OV-08, OV-14, AP-15, AP-18..19, ED-04, ED-21, US-02..03, US-19, US-23, JN-02..03, JN-08..09, JN-13, JN-18, JN-21, JN-24..25, JN-28..29

### S2-4 admin resources + categories + subcategories + sub-subcategories — 148 rows, 45 open

Session: owner admin session in own tab; 1440 plus 820/390 (cycle-01 admin lanes ran 1440 only for most rows).

All IDs: RM-01..74, CAT-01..23, SC-01..25, SSC-01..26

Open IDs: RM-02..03, CAT-02, SC-02..03, SC-05..07, SC-09..12, SC-15..23, SC-25, SSC-03, SSC-05..26

### S2-5 admin enrichment + github + database + digests — 84 rows, 24 open

Session: owner admin session in own tab; 1440 plus 820/390 (cycle-01 admin lanes ran 1440 only for most rows).

All IDs: EN-01..31, GH-01..23, RW-01..09, DB-01..14, DG-01..07

Open IDs: EN-03..04, EN-18..20, EN-23, EN-25, GH-03, GH-06, GH-09, GH-15, GH-21, GH-23, RW-02..03, RW-07, DB-05, DB-09..12, DB-14, DG-02..03

### S2-6 admin researcher + audit + export + link health — 139 rows, 42 open

Session: owner admin session in own tab; 1440 plus 820/390 (cycle-01 admin lanes ran 1440 only for most rows).

All IDs: RS-01..53, AU-01..27, EX-01..27, LH-01..32

Open IDs: RS-18..19, RS-24, RS-28..32, RS-36, RS-38, RS-50, AU-03, AU-11, AU-17, AU-19..21, EX-04, EX-07..11, EX-16, EX-22..25, LH-03, LH-07..12, LH-20..24, LH-31..32

Lane notes:
- Rows per lane: S2-1 119, S2-2 110, S2-3 160, S2-4 148, S2-5 84, S2-6 139. Open rows per lane: S2-1 68, S2-2 66, S2-3 34, S2-4 45, S2-5 24, S2-6 42. Open work is uneven by nature: S2-1 and S2-2 carry the most because the public and member surfaces have the most unreached rows.
- S2-1 and S2-2 take the public/member rows; S2-3..6 take the 531 admin-surface rows (SH counts as admin shell).
- AX rows that need member/admin surfaces (AX-009, AX-010 member part, AX-011 accents on admin) run in the S2-2/S2-3 sessions and are recorded back under the AX ID.
- Admin lanes share one owner session: give each a distinct QA tag (`[QA-audit-1029-s2N]`) and never touch another lane's rows.
- S2-3 first re-reads journey 6 steps against the 13-row baseline: the admin-content ledger still shows step 264 reversal PENDING.
