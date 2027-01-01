# EU end-user flows (IN PROGRESS, checkpoint)

Prod SHA at start: dece06ae485f5e3e381c22b577b0fa2bd80b264c (/api/version)
My page ids: 67 (isolatedContext eu-anon, emulated 390x844x3 mobile). Pages 68/69 belong to others, do not touch.
Evidence dir: /Users/nick/Desktop/awesome-list-site/e2e-evidence/20261108T1819Z/eu/flows/

| Flow | Step | Width | Result | Screenshot | What I saw |
|---|---|---|---|---|---|
| F1 | Home | 390 | PASS | f1-home-390.png | Header, type chips, stat grid aligned; 4,063 resources / 9 categories / 99 subcats; consent banner at bottom (expected); no clipping |
| F1 | Category (Encoding & Codecs) | 390 | PASS | f1-category-390.png | Title wraps, 643 resources / 17 subcats chips; subcat counts sum to 643 |
| F1 | Subcategory (Codecs) | 390 | PASS | f1-subcategory-390.png | Breadcrumb wraps to 2 lines no clip; topics 24+19+19+12=74 matches header; first card title is slug-like "av1-codec-comparison" (content note) |
| F1 | Resource detail (189859) | 390 | PASS | f1-resource-detail-390.png | Title, chips, More like this, description fine; Favorite button label reads "Favorite · account" (qualifier shortened) |
| F1 | Outbound link | 390 | PASS | f1-outbound-390.png | New tab opened github.com/googleinterns/av1-codec-comparison = card link; new tab is desktop-size (harness, not site) |
| F1 | Search "ffmpeg" dialog | 390 | PASS | f1-search-ffmpeg-390.png | 451 matches, top 15, FFmpeg highlighted, fits viewport |
| F1 | Search result -> detail (185214) | 390 | PASS | f1-search-result-detail-390.png | FFmpeg detail, Featured chip, "Open on ffmpeg.org" button, no clipping |

TODO next: F1 command palette hls, F1 filters, F1 all steps at 1280, F2-F5 (390 and 1280), end version check.
