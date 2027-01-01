# Production verify: deploy 5b9a9df2 (PR #162, NEW-015)

`/api/version` returned `5b9a9df22d1c6e9d8cc00afdaeb4b69feb86dfd9` before and after. Page: /tag/streaming (Related: #HLS, #Open Source, #RTMP, Protocols & Transport, "All related topics"). Evidence: `.local/verify-evidence/rem1029/deploy-5b9a9df2/tag-1440/820/390.png`.

- **Link height at 1440: PASS.** All 5 links 25px (`getBoundingClientRect`); `elementFromPoint` at each centre returns the link.
- **Link height at 390: PASS.** All 5 links 25px, all hit.
- **Link height at 820: PASS.** Four links 25px and hit. "All related topics" wraps across two lines here, so its single bounding box is 47.8px tall and its centre falls in the gap between lines (elementFromPoint MISS on that box); its two line fragments are each 25px tall (16x25 and 90x25) and each hits. Not a defect: each clickable fragment is at least 24px.
- **Line and paragraph height unchanged: PASS.** Computed line-height 22.75px; the paragraph is 22.8px (1 line) at 1440 and 45.5px (2 lines) at 820 and 390, i.e. exactly lines x line-height, so the padding did not add to the line box. No horizontal overflow (1434/1434, 814/814, 384/384). I had no pre-fix build to diff against, so "unchanged" rests on that line arithmetic.
