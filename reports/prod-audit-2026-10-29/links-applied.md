# Link edits applied on production (2026-10-30)

| Finding | Resource | Before (read) | After (read back) | Result |
|---|---|---|---|---|
| BUG-012 | 185162 | https://community.usa.canon.com/t5/Video/ct-p/videosolutions | https://community.usa.canon.com/s/topic/0TOPg000000nweOOAQ/video | PUT 200 OK |
| BUG-013 | 188737 | https://cdn.cta.tech/cta/media/media/resources/standards/pdfs/cta-5004-final.pdf | https://shop.cta.tech/products/cta-5004-b | PUT 200 OK |
| BUG-014 | 188738 | https://cdn.cta.tech/cta/media/media/resources/standards/pdfs/cta-5006-final.pdf | https://shop.cta.tech/products/cta-5006 | PUT 200 OK |
| BUG-016 | 189162 | https://dcvccodec.github.io/ | https://github.com/microsoft/DCVC/tree/main/DCVC-family/DCVC-RT | PUT 200 OK |
| BUG-017 | 188966 | https://adm.ebu.io/reference/excursions/bw64_and_adm.html | https://adm.ebu.io/guidelines/reference/excursions/bw64_and_adm.html | PUT 200 OK |
| BUG-018 | 189138 | https://hevc.hhi.fraunhofer.de/rext | https://www.hhi.fraunhofer.de/en/departments/vca/research-groups/video-coding-technologies/research-topics/past-research-topics/cross-component-prediction-in-hevc-range-extensions.html | PUT 200 OK |
| BUG-020 | 185748 | https://hlsbook.net/hls-fragmented-mp4/ | https://developer.apple.com/documentation/http-live-streaming/about-the-common-media-application-format-with-http-live-streaming-hls | PUT 200 OK |
| ~~BUG-021~~ | 186816 | https://jvet.hhi.fraunhofer.de/ | https://jvet.hhi.fraunhofer.de/ | PUT 409 {"message":"Another resource already uses this URL (id 185453: \"Versatile Video MISMATCH |
| BUG-022 | 189190 | https://jvet.hhi.fraunhofer.de/trac/vvc/ | https://www.hhi.fraunhofer.de/en/departments/vca/technologies-and-solutions/h266-vvc.html | PUT 200 OK |
| BUG-023 | 185408 | https://player.kaltura.com/ | https://corp.kaltura.com/developer-suite/player-studio/ | PUT 200 OK |
| BUG-024 | 185146 | https://site.kaltura.com/Kaltura_Mobile_Video_SDK_Page.html | https://developer.kaltura.com/player/web/getting-started-web | PUT 200 OK |
| BUG-025 | 189072 | https://mafsdk.tv | (skipped) | before≠plan |
| BUG-026 | 186011 | https://mpeg-pcc.org | (skipped) | before≠plan |
| ~~BUG-027~~ | 185901 | https://bitbucket.org/multicoreware/x265_git/wiki/Home | https://bitbucket.org/multicoreware/x265_git/wiki/Home | PUT 409 {"message":"Another resource already uses this URL (id 185994: \"x265 Documentat MISMATCH |
| BUG-029 | 189116 | https://point-blog.de/2025/04/integrating-ibm-storage-ceph-with-point-archival-gateway-for-policy-based-s3-to-tape-archiving/ | https://www.point.de/en/products/point-archival-gateway/tiering-to-tape-for-on-prem-object-storage/ | PUT 200 OK |
| BUG-030 | 185213 | https://www.tribuneindia.com/news/impact-feature/top-10-live-streaming-apis-sdks-for-mobile-and-web-apps-590709 | https://sendbird.com/solutions/chat-for-live-streaming | PUT 200 OK |
| BUG-032 | 185184 | https://www.telestream.net/vantage/transcode.htm | https://www.telestream.com/vantage/ | PUT 200 OK |
| BUG-035 | 185387 | https://www.vitrium.com/drm-for/technology-and-manufacturing | https://www.vitrium.com/ | PUT 200 OK |
| BUG-037 | 189556 | https://wiki.xiph.org | (skipped) | before≠plan |

## Second pass (trailing-slash skips and URL-uniqueness conflicts)

BUG-021 and BUG-027's planned URLs already belonged to resources 185453 (VVC Test Model) and 185994 (x265 Documentation), so the API refused them (409). They got same-publisher pages that return 200 instead.

| Finding | Resource | Before (read) | After (read back) | Result |
|---|---|---|---|---|
| BUG-021 | 186816 | https://jvet.hhi.fraunhofer.de/ | https://vcgit.hhi.fraunhofer.de/jvet/VVCSoftware_VTM/-/releases | PUT 200 OK |
| BUG-025 | 189072 | https://mafsdk.tv | https://www.comcasttechnologysolutions.com/metrological | PUT 200 OK |
| BUG-026 | 186011 | https://mpeg-pcc.org | https://www.mpeg.org/standards/MPEG-I/9/ | PUT 200 OK |
| BUG-027 | 185901 | https://bitbucket.org/multicoreware/x265_git/wiki/Home | https://bitbucket.org/multicoreware/x265_git/src/master/ | PUT 200 OK |
| BUG-037 | 189556 | https://wiki.xiph.org | https://wiki.xiph.org | PUT 409 MISMATCH {"message":"Another resource already uses this URL (id 185015: \"Xiph.Org Founda |
| BUG-037 (retry) | 189556 | https://wiki.xiph.org | https://xiph.org/doc/ | PUT 200 OK (xiph.org/ belongs to 185015 Xiph.Org Foundation) |
