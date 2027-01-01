# NEW-035 production probe (focus after offline in-place recovery)

Revision: {"revision":"e420644d909d75a4eb48697bc52b2777f08e3e28"} (https://awesome.video/api/version)
Probe: /tmp/s3pub/s12step1.sh (session prefix changed to fx35p<n>), guest, /tag/hls, offline click on a resource card, back online. Reads at +0.5/1.5/2.5/4 s.

Each run: offline card "Couldn't load this page — you appear to be offline" shown at /resource/190342.

| Run | +0.5 | +1.5 | +2.5 | +4 | h1 present |
|---|---|---|---|---|---|
| 1 | H1 "MediaMTX — Zero-Dependency Rea…" | H1 same | H1 same | H1 same | yes |
| 2 | H1 same | H1 same | H1 same | H1 same | yes |
| 3 | H1 same | H1 same | H1 same | H1 same | yes |

(Waits in the script are 500/1000/1000/1500 ms between reads, i.e. cumulative +0.5/1.5/2.5/4 s.)

Verdict: PASS. activeElement is the recovered page's h1 on all 3 runs (was BODY on 02ed19e2).
