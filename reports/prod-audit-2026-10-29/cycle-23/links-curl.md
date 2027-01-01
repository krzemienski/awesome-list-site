# Cycle 23 — BUG-011..BUG-050 outbound links, curl half (read-only)

Run 2026-11-07, 14:58Z–15:00Z, production revision 60e07dcf. Resource data from `GET https://awesome.video/api/resources/<id>`. Link checks used `curl -sIL --max-time 25` with a Chrome 130 macOS user-agent. Every 403 from HEAD was retried once with GET. No cookies, no writes. This file is curl evidence only; it does not claim any browser landing or PASS.

Final URL: for rows 011–030 the HEAD pass had no `-w`, so "same" means no `Location` header appeared and the final URL equals the current URL. Rows 031–050 print the final URL explicitly in the transcript.

## Verdict counts

| curl verdict | rows |
|---|---|
| 2xx-final | 29 |
| 403-bot (HEAD 403 and GET 403) | 11 |
| 4xx / 5xx / network error (final) | 0 |

Rows that are not 2xx-final: BUG-011, 015, 038, 039, 040, 041, 042, 043, 044, 045, 050. All are 403 on both HEAD and GET, so curl cannot say anything about their content.

## Results

| finding | id | title | current url | statuses | final url | UTC | curl verdict | note |
|---|---|---|---|---|---|---|---|---|
| BUG-011 | 186098 | Building native video Pins | https://medium.com/pinterest-engineering/building-native-video-pins-7ff89ad3ec33 | HEAD 403; GET 403 | same | 14:58:45Z / 15:00:26Z | 403-bot | Medium blocks curl |
| BUG-012 | 185162 | Canon Video Forums | https://community.usa.canon.com/s/topic/0TOPg000000nweOOAQ/video | 200 | same | 14:58:46Z | 2xx-final | Canon Community SPA shell; content only in browser |
| BUG-013 | 188737 | CTA-5004: Common Media Client Data (CMCD) Specification | https://shop.cta.tech/products/cta-5004-b | 200 | same | 14:58:47Z | 2xx-final | Shop product page, not the PDF |
| BUG-014 | 188738 | CTA-5006: Common Media Server Data (CMSD) Specification | https://shop.cta.tech/products/cta-5006 | 103, 200 | same | 14:58:48Z | 2xx-final | Early-hints 103 then 200 |
| BUG-015 | 188947 | DAZN Engineering Blog | https://medium.com/dazn-tech | HEAD 403; GET 403 | same | 14:58:49Z / 15:00:27Z | 403-bot | Medium blocks curl |
| BUG-016 | 189162 | DCVC-RT: Towards Practical Real-Time Neural Video Compression | https://github.com/microsoft/DCVC/tree/main/DCVC-family/DCVC-RT | 200 | same | 14:58:50Z | 2xx-final | |
| BUG-017 | 188966 | EBU ADM Guidelines — BW64 and ADM reference | https://adm.ebu.io/guidelines/reference/excursions/bw64_and_adm.html | 200 | same | 14:58:51Z | 2xx-final | |
| BUG-018 | 189138 | HEVC Format Range Extensions (RExt) — Fraunhofer HHI | https://www.hhi.fraunhofer.de/en/departments/vca/research-groups/video-coding-technologies/research-topics/past-research-topics/cross-component-prediction-in-hevc-range-extensions.html | 200 | same | 14:58:52Z | 2xx-final | **Possible mismatch**: URL slug is cross-component prediction, a single RExt tool, not RExt overall |
| BUG-019 | 186028 | High Dynamic Range Television and Hybrid Log-Gamma - BBC R&D | https://www.bbc.co.uk/rd/projects/high-dynamic-range | 200 | same | 14:58:53Z | 2xx-final | |
| BUG-020 | 185748 | HLS and Fragmented MP4 | https://developer.apple.com/documentation/http-live-streaming/about-the-common-media-application-format-with-http-live-streaming-hls | 200 (HTTP/1.1) | same | 14:58:55Z | 2xx-final | Apple CMAF-with-HLS doc; adjacent to the title, not identical |
| BUG-021 | 186816 | JVET VVC Test Model (VTM) Reference Software | https://vcgit.hhi.fraunhofer.de/jvet/VVCSoftware_VTM/-/releases | first HEAD: no response in 25 s; retry HEAD 200 (HTTP/1.1) | same | 14:58:56Z (no response) / 15:00:06Z (200) | 2xx-final | **Flaky host**: first attempt returned nothing within the 25 s limit (exit code not captured under zsh); retry returned 200 in about 1 s |
| BUG-022 | 189190 | JVET VVC Trac — Conformance Bitstream Tracker | https://www.hhi.fraunhofer.de/en/departments/vca/technologies-and-solutions/h266-vvc.html | 200 | same | 14:59:21Z | 2xx-final | **Mismatch (BUG-030 class)**: title is the Trac conformance tracker, destination is HHI's general H.266/VVC page |
| BUG-023 | 185408 | Kaltura HTML5 Video Player | https://corp.kaltura.com/developer-suite/player-studio/ | 200 | same | 14:59:22Z | 2xx-final | |
| BUG-024 | 185146 | Kaltura Mobile Video SDK | https://developer.kaltura.com/player/web/getting-started-web | 301 → /player/web/getting-started-web/, 200 | https://developer.kaltura.com/player/web/getting-started-web/ | 14:59:22Z | 2xx-final | **Mismatch**: title says Mobile SDK, URL is the Web player getting-started page |
| BUG-025 | 189072 | MAF SDK — Metrological Application Framework Documentation | https://www.comcasttechnologysolutions.com/metrological | 200 | same | 14:59:23Z | 2xx-final | Product page, not SDK documentation (title says Documentation) |
| BUG-026 | 186011 | MPEG point cloud compression | https://www.mpeg.org/standards/MPEG-I/9/ | 200 (HTTP/1.1) | same | 14:59:23Z | 2xx-final | |
| BUG-027 | 185901 | multicoreware / x265 / wiki / Home — Bitbucket | https://bitbucket.org/multicoreware/x265_git/src/master/ | 200 | same | 14:59:24Z | 2xx-final | **Mismatch**: title says wiki Home, URL is the repo source browser (`src/master/`) |
| BUG-028 | 188850 | PeerTube Administration — Transcoding Configuration | https://docs.joinpeertube.org/admin/configuration | 200 | same | 14:59:25Z | 2xx-final | |
| BUG-029 | 189116 | Policy-Based S3-to-Tape Archiving with Ceph and PoINT Archival Gateway | https://www.point.de/en/products/point-archival-gateway/tiering-to-tape-for-on-prem-object-storage/ | 200 (HTTP/1.1) | same | 14:59:26Z | 2xx-final | Title names a Ceph+PoINT article; destination is a PoINT product page |
| BUG-030 | 185213 | Sendbird Live | https://sendbird.com/solutions/chat-for-live-streaming | 200 | same | 14:59:27Z | 2xx-final | **Possible mismatch (BUG-030 class)**: title is "Sendbird Live" (live-video product); URL is the "chat for live streaming" solution page. Judge in browser |
| BUG-031 | 185984 | The Market Significance of Apple's Adopting HEVC: Here's What I Think | https://www.linkedin.com/pulse/market-significance-apples-adopting-hevc-heres-what-i-jan-ozer | 200 | same | 14:59:41Z | 2xx-final | LinkedIn may serve a login-wall body with 200 |
| BUG-032 | 185184 | Vantage Transcode by Telestream | https://www.telestream.com/vantage/ | 200 | same | 14:59:42Z | 2xx-final | |
| BUG-033 | 186622 | VideoHelp | https://www.videohelp.com/ | 200 (HTTP/1.1) | same | 14:59:43Z (read #1) | 2xx-final | Read #1 of 2; read #2 due >= 15:59:43Z |
| BUG-034 | 185114 | VideoHelp Forum | https://forum.videohelp.com/ | 200 (HTTP/1.1) | same | 14:59:44Z (read #1) | 2xx-final | Read #1 of 2; read #2 due >= 15:59:44Z |
| BUG-035 | 185387 | Vitrium Security | https://www.vitrium.com/ | 200 | same | 14:59:45Z | 2xx-final | |
| BUG-036 | 189493 | x264/x265/SVT-HEVC/SVT-AV1 shootout thread | https://forum.videohelp.com/threads/408074-x264-x265-svt-hevc-svt-av1-shootout | 200 (HTTP/1.1) | same | 14:59:46Z (read #1) | 2xx-final | Read #1 of 2; read #2 due >= 15:59:46Z |
| BUG-037 | 189556 | XiphWiki | https://xiph.org/doc/ | 200 | same | 14:59:47Z | 2xx-final | **Mismatch**: title is XiphWiki, destination is xiph.org documentation index, not the wiki |
| BUG-038 | 185062 | Adobe Media Encoder | https://www.adobe.com/products/media-encoder.html | HEAD 403; GET 403 | same | 14:59:48Z / 15:00:27Z | 403-bot | |
| BUG-039 | 184873 | Bitmovin | https://bitmovin.com/ | HEAD 403; GET 403 | same | 14:59:49Z / 15:00:27Z | 403-bot | |
| BUG-040 | 185927 | Can FFmpeg extract closed caption data | https://stackoverflow.com/questions/3169910/can-ffmpeg-extract-closed-caption-data | HEAD 403; GET 403 | same | 14:59:50Z / 15:00:28Z | 403-bot | |
| BUG-041 | 185777 | ISO/IEC 23009-1:2019 | https://www.iso.org/standard/75485.html | HEAD 403; GET 403 | same | 14:59:51Z / 15:00:28Z | 403-bot | |
| BUG-042 | 189226 | A Low-Complexity Perceptual Video Quality Metric for SVT-AV1 | https://dl.acm.org/doi/10.1145/3715675.3715850 | HEAD 403; GET 403 | same | 14:59:52Z / 15:00:28Z | 403-bot | |
| BUG-043 | 184762 | Bitmovin Native Player SDKs | https://bitmovin.com/demos/native-sdks | HEAD 403; GET 403 | same | 14:59:53Z / 15:00:28Z | 403-bot | |
| BUG-044 | 186395 | Bitmovin Tech Blog | https://bitmovin.com/blog/ | HEAD 403; GET 403 | same | 14:59:54Z / 15:00:29Z | 403-bot | |
| BUG-045 | 186049 | Circles of Confusion | https://tech.ebu.ch/publicaions/circles-of-confusion | HEAD 403; GET 403 | same | 14:59:55Z / 15:00:29Z | 403-bot | **Typo still in production**: `publicaions`. The corrected `https://tech.ebu.ch/publications/circles-of-confusion` also returns 403 to curl (15:00:40Z), so curl cannot tell which spelling resolves. Browser lane must decide; the stored URL still has the typo |
| BUG-046 | 189107 | Codec Wiki (wiki.x266.mov) | https://wiki.x266.mov/ | 301 → https://codecs.wiki/, 200 | https://codecs.wiki/ | 14:59:56Z | 2xx-final | Host moved; the stored URL redirects. Title still names the old host |
| BUG-047 | 185046 | FreeWheel Ad Management Platform | https://www.freewheel.com/ | 200 | same | 14:59:57Z | 2xx-final | |
| BUG-048 | 184890 | Haivision SRT Gateway | https://www.haivision.com/products/srt-secure-reliable-transport/ | 200 | same | 14:59:59Z | 2xx-final | Title says SRT Gateway; URL is the generic SRT page |
| BUG-049 | 184939 | HyBid SDK | https://verve.com/blog/open-source-modular-sdk/ | 200 | same | 15:00:00Z | 2xx-final | Blog post about the open-source SDK |
| BUG-050 | 185863 | Digital Rights Management (DRM) – Everything you need to know | https://bitmovin.com/digital-rights-management-everything-to-know/ | HEAD 403; GET 403 | same | 15:00:01Z / 15:00:29Z | 403-bot | |

## Flags for the lead

- Title/destination mismatches (judgment from titles and URL slugs only; curl never saw page content): BUG-022, 024, 027, 037 are the clearest. Weaker: 018, 020, 025, 029, 030, 048.
- BUG-045 still has `publicaions` in production.
- BUG-046 only works through a 301 to codecs.wiki.
- BUG-021's host did not answer the first request within 25 s, then answered 200 on retry.
- Eleven rows are bot-blocked: the browser lane is the only evidence for those.
- BUG-033/034/036 answered 200, not 503, on read #1.

## Transcript

Resource reads (`curl -sS https://awesome.video/api/resources/<id>`, id/title/url only): see the table. BUG-011 read at 14:58:15Z, BUG-033 read at 14:58:31Z.

HEAD pass, rows 011–030 (status and location lines only; `-w` not used):

```
BUG-011 14:58:45Z  HTTP/2 403
BUG-012 14:58:46Z  HTTP/2 200
BUG-013 14:58:47Z  HTTP/2 200
BUG-014 14:58:48Z  HTTP/2 103 / HTTP/2 200
BUG-015 14:58:49Z  HTTP/2 403
BUG-016 14:58:50Z  HTTP/2 200
BUG-017 14:58:51Z  HTTP/2 200
BUG-018 14:58:52Z  HTTP/2 200
BUG-019 14:58:53Z  HTTP/2 200
BUG-020 14:58:55Z  HTTP/1.1 200 OK
BUG-021 14:58:56Z  (no output within --max-time 25; next call started 14:59:21Z)
BUG-022 14:59:21Z  HTTP/2 200
BUG-023 14:59:22Z  HTTP/2 200
BUG-024 14:59:22Z  HTTP/2 301 / location: /player/web/getting-started-web/ / HTTP/2 200
BUG-025 14:59:23Z  HTTP/2 200
BUG-026 14:59:23Z  HTTP/1.1 200 OK
BUG-027 14:59:24Z  HTTP/2 200
BUG-028 14:59:25Z  HTTP/2 200
BUG-029 14:59:26Z  HTTP/1.1 200 OK
BUG-030 14:59:27Z  HTTP/2 200
```

HEAD pass, rows 031–050 (`-w 'FINAL %{http_code} %{url_effective}'`):

```
BUG-031 14:59:41Z  HTTP/2 200            FINAL 200 https://www.linkedin.com/pulse/market-significance-apples-adopting-hevc-heres-what-i-jan-ozer
BUG-032 14:59:42Z  HTTP/2 200            FINAL 200 https://www.telestream.com/vantage/
BUG-033 14:59:43Z  HTTP/1.1 200 OK       FINAL 200 https://www.videohelp.com/
BUG-034 14:59:44Z  HTTP/1.1 200 OK       FINAL 200 https://forum.videohelp.com/
BUG-035 14:59:45Z  HTTP/2 200            FINAL 200 https://www.vitrium.com/
BUG-036 14:59:46Z  HTTP/1.1 200 OK       FINAL 200 https://forum.videohelp.com/threads/408074-x264-x265-svt-hevc-svt-av1-shootout
BUG-037 14:59:47Z  HTTP/2 200            FINAL 200 https://xiph.org/doc/
BUG-038 14:59:48Z  HTTP/2 403            FINAL 403 https://www.adobe.com/products/media-encoder.html
BUG-039 14:59:49Z  HTTP/2 403            FINAL 403 https://bitmovin.com/
BUG-040 14:59:50Z  HTTP/2 403            FINAL 403 https://stackoverflow.com/questions/3169910/can-ffmpeg-extract-closed-caption-data
BUG-041 14:59:51Z  HTTP/2 403            FINAL 403 https://www.iso.org/standard/75485.html
BUG-042 14:59:52Z  HTTP/2 403            FINAL 403 https://dl.acm.org/doi/10.1145/3715675.3715850
BUG-043 14:59:53Z  HTTP/2 403            FINAL 403 https://bitmovin.com/demos/native-sdks
BUG-044 14:59:54Z  HTTP/2 403            FINAL 403 https://bitmovin.com/blog/
BUG-045 14:59:55Z  HTTP/2 403            FINAL 403 https://tech.ebu.ch/publicaions/circles-of-confusion
BUG-046 14:59:56Z  HTTP/2 301 / location: https://codecs.wiki/ / HTTP/2 200   FINAL 200 https://codecs.wiki/
BUG-047 14:59:57Z  HTTP/2 200            FINAL 200 https://www.freewheel.com/
BUG-048 14:59:59Z  HTTP/2 200            FINAL 200 https://www.haivision.com/products/srt-secure-reliable-transport/
BUG-049 15:00:00Z  HTTP/2 200            FINAL 200 https://verve.com/blog/open-source-modular-sdk/
BUG-050 15:00:01Z  HTTP/2 403            FINAL 403 https://bitmovin.com/digital-rights-management-everything-to-know/
```

BUG-021 retry (`curl -sSIL`, errors shown):

```
15:00:06Z  HTTP/1.1 200 OK
FINAL 200 https://vcgit.hhi.fraunhofer.de/jvet/VVCSoftware_VTM/-/releases
```

GET follow-ups for every HEAD 403 (`curl -sSL -o /dev/null -w '%{http_code} %{url_effective}'`):

```
BUG-011 15:00:26Z  403 https://medium.com/pinterest-engineering/building-native-video-pins-7ff89ad3ec33
BUG-015 15:00:27Z  403 https://medium.com/dazn-tech
BUG-038 15:00:27Z  403 https://www.adobe.com/products/media-encoder.html
BUG-039 15:00:27Z  403 https://bitmovin.com/
BUG-040 15:00:28Z  403 https://stackoverflow.com/questions/3169910/can-ffmpeg-extract-closed-caption-data
BUG-041 15:00:28Z  403 https://www.iso.org/standard/75485.html
BUG-042 15:00:28Z  403 https://dl.acm.org/doi/10.1145/3715675.3715850
BUG-043 15:00:28Z  403 https://bitmovin.com/demos/native-sdks
BUG-044 15:00:29Z  403 https://bitmovin.com/blog/
BUG-045 15:00:29Z  403 https://tech.ebu.ch/publicaions/circles-of-confusion
BUG-050 15:00:29Z  403 https://bitmovin.com/digital-rights-management-everything-to-know/
```

BUG-045 corrected-spelling probe (HEAD, read-only):

```
15:00:40Z  HTTP/2 403   FINAL 403 https://tech.ebu.ch/publications/circles-of-confusion
```

## VideoHelp read #2

Read #1 was 200 at 14:59:43Z, 14:59:44Z and 14:59:46Z. Read #2 below came 71 minutes later (16:10:48Z vs 14:59:43Z), past the 60-minute minimum. Each was a single `curl -sIL --max-time 25` with the same Chrome UA, filtered to status and Location lines.

| finding | url | read #2 UTC | status | final |
|---|---|---|---|---|
| BUG-033 | https://www.videohelp.com/ | 16:10:48Z | HTTP/1.1 200 OK | same |
| BUG-034 | https://forum.videohelp.com/ | 16:10:50Z | HTTP/1.1 200 OK | same |
| BUG-036 | https://forum.videohelp.com/threads/408074-x264-x265-svt-hevc-svt-av1-shootout | 16:10:51Z | HTTP/1.1 200 OK | same |

Transcript:
```
16:10:48Z
HTTP/1.1 200 OK
16:10:50Z
HTTP/1.1 200 OK
16:10:51Z
HTTP/1.1 200 OK
```
Curl half of the 503 rule is satisfied for all three: 200 on two reads 71 minutes apart, no 503. The browser landing (needed for PASS) is still pending.
