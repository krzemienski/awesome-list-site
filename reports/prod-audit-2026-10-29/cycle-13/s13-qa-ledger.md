
## s13m (member lane S2-2) writes
- 18:5x MB-003: display name "Admin User" -> "Admin User S13" -> "Admin User"; /api/auth/user re-read = baseline (UNDONE). Cancel path: no write.
- MB-037/038/039: feedback on resource 190088: helpful set+cleared, not_for_me set+restored, already_known set+restored, hide+undo. Final /api/recommendations/feedback = [] (baseline []) UNDONE.
- NOTE: one extra POST /api/recommendations?limit=3 (curl, authenticated) was sent while inspecting sources; same endpoint the page calls on load. No Refresh button clicked.
- MB-008: favorite 185551 (Audacity) removed then re-added; /api/favorites = [185551,186357] = baseline UNDONE.
- MB-009: bookmark M3U8Parser removed then Undo; bookmark states identical UNDONE.
- MB-012/013/074: API keys "[QA-audit-1029] S13 key" and "S13 key2" created and revoked (2026-10-30T22:57Z). TRACE: 2 REVOKED rows remain (not deletable). api-keys total 16 baseline -> 26 (others' keys included).
- MB-018: collection 177 '[QA-audit-1029] S13 coll A' created (OPEN: must delete)
- MB-018/019: collection B '[QA-audit-1029] S13 coll B' created (OPEN: must delete)
- MB-016..029 (/bookmarks): collections 177 (S13 coll A, renamed, archived/restored, published/unpublished) and 178 (S13 coll B, reordered) created then DELETED via UI; /api/collections = [] (baseline []). Bookmark 184847 (AMD AMA SDK): status watch-next->saved, moved to 177, tag add/remove, archive/restore, note set/cleared; final bookmark states == baseline (diff True) UNDONE.
