# S2-4 admin resources, categories, subcategories, sub-subcategories (cycle 10, sweep 10)
Revision: bca1971ff6a71c35f (full hash read from /api/version at start; re-read before each batch)
Method: agent-browser own sessions s10a-*, owner cookie from /tmp/s8-cookie (never printed), in-page fetch wrappers, real clicks and keys. QA rows [QA-audit-1029] S10 … only for writes (ledger s10-qa-ledger.md). Every row driven fresh on this revision.
Format: ID | PASS/FAIL/UNVERIFIED | widths | rev | evidence

## Batch 1 (RM read-only and dialog rows; writes blocked by a wrapper where a dialog was opened)
RM-01 | PASS | 1440,820,390 | bca1971f | real /admin#resources: "Resources (25 of 3,827) … ★ 8 featured on the home page", 25 rows, columns ID/Title/Category/Status/Tags/Featured; no h-overflow at 820/390
RM-02 | PASS | 1440 | bca1971f | INJECTED 500 on /api/admin/resources?: "Couldn't load resources … retry to load it again." + Retry 44px; wrapper off, real click Retry restores 25 rows
RM-03 | PASS | 1440 | bca1971f | browser offline, real click "Go to page 2": stays "Page 1 of 154" with "You're offline. Page 2 will load when your connection returns — still showing page 1." + "Stay on page 1" 44px + Retry 44px; Stay on page 1 clears the banner (input 1); back online, page 2 loads (input 2)
RM-04 | PASS | 1440 | bca1971f | INJECTED {resources:[],total:0}: "Resources (0 of 0) … ★ 0 featured on the home page", "No resources yet.", "0 resources"
RM-05 | PASS | 1440,820,390 | bca1971f | real search "zzzqq-nomatch-xyz": "No resources match "zzzqq-nomatch-xyz". Clear filters", the inline button is min-h-6 text link 76x24 at 1440/820/390 (inline text link in a sentence, 24px floor); 0 rows
RM-06 | PASS | 1440,820,390 | bca1971f | rows show ID, title, category, status chip, tags, star (44x44), View (50x44), Edit/Delete (44x44); row checkbox 32x32 with a 44x44 ::after hit area; no h-overflow at 820/390
RM-07 | PASS | 1440 | bca1971f | header "Search…" (44px) real keys "libsvtav1": GET ?search=libsvtav1&status=approved → 1 row
RM-08 | PASS | 1440 | bca1971f | "Show filters and tools" → "Hide filters and tools"; reveals Search by title or URL, category, status, sort, rows-per-page, Featured only and page controls, all 44px
RM-09 | PASS | 1440 | bca1971f | filter search "mediamtx": ?sort=newest&search=mediamtx&status=approved → 10 rows
RM-10 | PASS | 1440 | bca1971f | category select lists All Categories + 9 categories (44px each); Media Tools: ?category=Media+Tools → only Media Tools rows; All Categories restores (6 distinct categories on the page)
RM-11 | PASS | 1440 | bca1971f | status select: Pending → PENDING rows (18, status=pending), Rejected → REJECTED (25), Withdrawn → WITHDRAWN (25), All Status mixes PENDING/APPROVED/WITHDRAWN (no status param), Approved → APPROVED
RM-12 | PASS | 1440 | bca1971f | sort options Newest first/Oldest first/Title A–Z/Title Z–A (44px); Newest first: first rows cdl_convert, PyTorchVideoCompression, MediaMTX…
RM-13 | PASS | 1440 | bca1971f | Oldest first: ?sort=oldest, first rows 184739 MPEG Standards Documentation, 184740 Versatile Video Coding (VVC), 184741 Publicly Available MPEG Stan…
RM-14 | PASS | 1440 | bca1971f | Title A–Z: ?sort=name-asc, first rows 190060 100-4K (BVI-1004K) Test Sequence, 185020 100ms: RTMP vs WebRTC vs HLS, 189810 151st MPEG Meeting Report
RM-15 | PASS | 1440 | bca1971f | Title Z–A: ?sort=name-desc, first rows 189878 µStreamer (ustreamer), 185531 µPlayer: Lightweight Video Player, 184905 µPlayer
RM-16 | PASS | 1440 | bca1971f | "★ Featured only" 44px: aria-pressed false→true, GET …&featured=true; second click returns to false
RM-17 | PASS | 1440 | bca1971f | typing "mediamtx" applies GET ?search=mediamtx (10 rows); Enter in the field makes no extra request and keeps the 10 rows
RM-18 | PASS | 1440,820,390 | bca1971f | icon button "Clear filters" appears with an active filter: 50x44 at 1440/820, 258x44 at 390; real click empties the input and restores 25 rows
RM-19 | PASS | 1440,820,390 | bca1971f | header "Select all resources on this page" (32x32 with a 44x44 ::after hit area at all widths): 26 checked (25 rows + header); bar buttons Approve/Reject/Delete/Clear Selection 44px; second click clears to 0
RM-20 | PASS | 1440 | bca1971f | row checkbox "Select cdl_convert" aria-checked true; header becomes "mixed"
RM-21 | PASS | 1440 | bca1971f | "Clear Selection" (44px) leaves 0 rows checked
RM-22 | PASS | 1440 | bca1971f | bar Approve opens "Approve 1 resource? This publishes the selected resource to the live catalog immediately. You can still edit or remove it afterwards." Cancel/Approve 1 44px
RM-23 | PASS | 1440 | bca1971f | Cancel closes the approve dialog, focus returns to "Approve", write-blocking wrapper recorded 0 mutations
RM-25 | PASS | 1440 | bca1971f | bar Reject opens "Reject Selected Resource — You are about to reject 1 resource. Please provide a reason (minimum 10 characters)." "0/10 characters minimum"; Cancel/Confirm Rejection (disabled)/Close 44px
RM-26 | PASS | 1440 | bca1971f | "ab": Confirm Rejection stays disabled; after " a valid reason here" it is enabled
RM-27 | PASS | 1440 | bca1971f | Cancel closes the reject dialog, focus returns to "Reject", 0 mutations
RM-29 | PASS | 1440 | bca1971f | bar Delete opens "Delete 1 resource? This permanently deletes the selected resource from the catalog, including any bookmarks, favorites, and journey references pointing at it. This cannot be undone." naming cdl_convert; Cancel/Delete 44px
RM-30 | PASS | 1440 | bca1971f | Cancel closes, 0 mutations (wrapper-blocked), focus returns to the bar's Delete button
RM-33 | PASS | 1440 | bca1971f | "View cdl_convert" (50x44 link, href /resource/190396); real click lands /resource/190396, h1 "cdl_convert"
RM-34 | PASS | 1440 | bca1971f | "Edit cdl_convert" opens "Edit Resource #190396 — Make changes to the resource below. Click save when done."; fields edit-title/url/category/status/subcategory/subsubcategory/kind/format/provider/skill-level 44px, description 96px, featured switch 24px
RM-35 | PASS | 1440 | bca1971f | row Delete opens "Delete Resource — Are you sure you want to delete "cdl_convert"? This action cannot be undone." Cancel/Delete 44px
RM-36 | PASS | 1440 | bca1971f | Cancel closes, 0 mutations, focus returns to "Delete cdl_convert"
RM-39 | PASS | 1440 | bca1971f | "25 / page" select lists 25/50/100 (44px): 50 → limit=50 and 50 rows, 100 → limit=100 and 100 rows, back to 25 rows
RM-40 | PASS | 1440,820,390 | bca1971f | paginator "Previous (44) | Page 1, current page (32) | Go to page 2 | Go to page 154 | Next (44)" at 1440: Next → page=2 (input 2), Previous → input 1, Go to page 154 → page=154; at 820/390 numbered links and page input are 44x44 / 45x44 / 64x44
RM-41 | PASS | 1440 | bca1971f | "Page number, 1 to 154" input: 7 + Enter → GET ?page=7
RM-42 | PASS | 1440 | bca1971f | 9 then blur → ?page=9; 0 clamps to 1 and 9999 to 154 (input shows the clamped value); "abc" sets aria-invalid with "Enter a whole number between 1 and 154."
RM-43 | PASS | 1440 | bca1971f | ?create=1 opens "Add New Resource" and ?resourceId=190396 opens "Edit Resource #190396" (both one-shot by design: ResourceManager.tsx:907-937 strips the param after opening, so a reload shows the plain list); ?status=rejected shows "Resources (25 of 147)" REJECTED rows and ?page=3 shows page input 3, both kept after reload
