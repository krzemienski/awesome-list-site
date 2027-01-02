import type { ListingLevel } from "./seo-content";

/**
 * Hand-written guides for the topics people search for most. The listing API
 * and the crawler HTML both read them from here, so the two can't disagree.
 * Picks are matched by resource URL inside the topic's own approved resources:
 * one that leaves the catalog simply stops being listed.
 */
interface TopicGuideSource {
  /** Title core without the brand, at most 44 characters. */
  title: string;
  /** Search description, at most 160 characters. */
  description: string;
  heading: string;
  body: string;
  picks: { url: string; why: string }[];
}

export interface TopicGuide {
  title: string;
  description: string;
  heading: string;
  body: string;
  picks: { id: number; title: string; why: string }[];
}

export interface GuideResource { id: number; title: string; url: string }

const GUIDES: Record<string, TopicGuideSource> = {
  "subcategory/drm-testing-validation-tools": {
    title: "DRM Testing Tools: Widevine & PlayReady",
    description: "Test Widevine, PlayReady and FairPlay playback with public streams, license servers, EME loggers and PSSH decoders. See what to check first.",
    heading: "Where to start with DRM testing",
    body: "DRM problems are easiest to find one layer at a time. Confirm that the browser or device supports the DRM system, decode the PSSH box to check the key IDs, then watch the license request. Begin with public test streams and license servers: if those play and yours don't, the fault is in your packaging or license setup.",
    picks: [
      { url: "https://github.com/Axinom/public-test-vectors", why: "Known-good encrypted streams with working license servers" },
      { url: "https://learn.microsoft.com/en-us/playready/advanced/testservers/playready-test-servers", why: "A public PlayReady license server with adjustable rights" },
      { url: "https://developer.chrome.com/blog/eme-logger", why: "Seeing every license request and key status in Chrome" },
      { url: "https://github.com/avikekkk/DRMSense", why: "Checking which DRM systems and codecs a browser supports" },
      { url: "https://github.com/emarsden/pssh-box-wasm", why: "Reading the key IDs and encryption scheme in a PSSH box" },
      { url: "https://developer.apple.com/library/archive/technotes/tn2454/_index.html", why: "Working out why FairPlay playback fails" },
    ],
  },
  "subcategory/test-content-sample-streams": {
    title: "Sample Video Files & Test Streams",
    description: "Free sample videos and test streams for players, encoders and displays: short MP4 clips, live DASH and HLS, 4K HDR footage and raw sequences.",
    heading: "Which test video to use",
    body: "Choose test media by the fault you are looking for. Short MP4 clips are enough for uploads and basic playback. Adaptive players need streams with several quality levels, and live players need one that keeps running. Codec work needs uncompressed or high-bit-depth sources, because compressed clips already contain artifacts. Check the license before you publish anything made from a clip.",
    picks: [
      { url: "https://github.com/shotstack/test-media", why: "CC0 clips from SD to 4K for quick tests" },
      { url: "https://github.com/chthomos/video-media-samples", why: "Big Buck Bunny at 480p, 1080p and 1080p60" },
      { url: "https://livesim2.dashif.org/", why: "Live DASH and HLS streams that never end" },
      { url: "https://media.xiph.org/video/derf/", why: "Uncompressed sequences used in codec research" },
      { url: "https://svt.github.io/en/content/", why: "Lossless 4K footage in HDR and SDR" },
      { url: "https://github.com/haasn/hdr-tests", why: "HDR and Dolby Vision edge cases" },
    ],
  },
  "subcategory/desktop-players": {
    title: "Desktop Video Players: VLC, mpv, IINA",
    description: "Compare video players for Windows, macOS and Linux, including VLC, mpv, IINA and MPC-HC, and find the right one for everyday use or film review.",
    heading: "Which desktop player to choose",
    body: "Choose by platform and by how much control you want. VLC runs almost everywhere and needs little setup. mpv is controlled from the keyboard, text files and scripts, and it is the engine inside friendlier apps such as IINA and Celluloid. Film and VFX review needs a frame-accurate player that can open image sequences.",
    picks: [
      { url: "https://github.com/videolan/vlc", why: "Playing almost anything on any system" },
      { url: "https://mpv.io/", why: "Scripting, fine control and embedding" },
      { url: "https://iina.io/", why: "A native macOS interface built on mpv" },
      { url: "https://github.com/clsid2/mpc-hc", why: "A light, classic player for Windows" },
      { url: "https://github.com/celluloid-player/celluloid", why: "A simple mpv interface for Linux" },
      { url: "https://github.com/AcademySoftwareFoundation/OpenRV", why: "Frame-accurate film and VFX review" },
    ],
  },
  "subcategory/conversion-format-tools": {
    title: "Video Converters & Remuxing Tools",
    description: "Convert, remux and repair video files. Learn when MKV to MP4 needs no re-encoding, and compare desktop apps, command-line tools and libraries.",
    heading: "Convert or remux?",
    body: "Check whether you need to convert at all. If the target device already supports the codecs, remuxing moves the same video and audio into a new container, such as MKV to MP4. It is quick and loses no quality. Re-encoding is slower and usually costs some quality, so save it for changing the codec, resolution or bitrate.",
    picks: [
      { url: "https://www.shutterencoder.com/documentation/", why: "A desktop app with professional options" },
      { url: "https://mkvtoolnix.download/", why: "Building, splitting and inspecting MKV files" },
      { url: "https://github.com/thurti/wo-video-converter", why: "Converting in the browser without uploading" },
      { url: "https://github.com/lisamelton/video_transcoding", why: "Transcoding from the command line" },
      { url: "https://github.com/senko/python-video-converter", why: "Adding conversion to a Python project" },
      { url: "https://github.com/ponchio/untrunc", why: "Repairing a recording that was cut off" },
    ],
  },
  "subcategory/vmaf-psnr-ssim-tools": {
    title: "VMAF, PSNR & SSIM Video Quality Tools",
    description: "Measure video quality with VMAF, PSNR, SSIM and XPSNR. Learn what each score tells you, and find command-line, Windows and HDR-aware tools.",
    heading: "Which quality metric to use",
    body: "PSNR is fast, but it follows what viewers see only loosely. SSIM compares structure. VMAF, developed at Netflix, was trained on viewer ratings and gives a score from 0 to 100. Compare scores only when the source, resolution and VMAF model are the same, and check the worst frames as well as the average.",
    picks: [
      { url: "https://github.com/slhck/ffmpeg-quality-metrics", why: "PSNR, SSIM and VMAF from one command" },
      { url: "https://github.com/gdavila/easyVmaf", why: "VMAF when the two videos need scaling or syncing" },
      { url: "https://github.com/fifonik/FFMetrics", why: "Graphs and batch runs on Windows" },
      { url: "https://github.com/fraunhoferhhi/xpsnr", why: "A perceptual alternative to PSNR in FFmpeg" },
      { url: "https://github.com/gfxdisp/ColorVideoVDP", why: "Judging color differences as well as detail" },
    ],
  },
  "sub-subcategory/hls": {
    title: "HLS Tools, Players & M3U8 Parsers",
    description: "Build and test HTTP Live Streaming with HLS players, M3U8 parsers, test streams and the official specs. See how HLS works and where to begin.",
    heading: "Where to start with HLS",
    body: "HLS splits video into short segments and lists them in an M3U8 playlist. A multivariant playlist points to several quality levels, and the player switches between them as the connection changes. Safari plays HLS natively, while web apps often use a JavaScript player to support other browsers. Test against known-good streams before you debug your own.",
    picks: [
      { url: "https://github.com/video-dev/hls.js", why: "Playing HLS in browsers with JavaScript" },
      { url: "https://test-streams.mux.dev/", why: "Ready-made streams for testing a player" },
      { url: "https://developer.apple.com/streaming/hls-authoring-specification-for-apple-devices.html", why: "Meeting Apple's requirements for its devices" },
      { url: "https://datatracker.ietf.org/doc/html/rfc8216", why: "Looking up what a playlist tag means" },
      { url: "https://github.com/globocom/m3u8", why: "Reading and writing playlists in Python" },
      { url: "https://github.com/Eyevinn/hls-m3u8", why: "Reading and writing playlists in Go" },
    ],
  },
  "sub-subcategory/web-players": {
    title: "HTML5 Video Players for the Web",
    description: "Compare open-source HTML5 video players, including Shaka Player, Plyr and Able Player, for streaming, DRM, custom controls and accessibility.",
    heading: "Which web player to choose",
    body: "The browser's own video element is enough for a plain MP4 or WebM file. Add a library when you need adaptive streaming, DRM, or the same controls in every browser. Some libraries handle the stream, such as Shaka Player. Others mainly provide the controls, such as Plyr and Media Chrome, and can work alongside a streaming library.",
    picks: [
      { url: "https://github.com/shaka-project/shaka-player", why: "DASH, HLS and DRM playback" },
      { url: "https://github.com/sampotts/plyr", why: "Clean controls for HTML5, YouTube and Vimeo" },
      { url: "https://github.com/muxinc/media-chrome", why: "Building your own controls in any framework" },
      { url: "https://ableplayer.github.io/ableplayer", why: "Captions, audio description and sign language" },
      { url: "https://github.com/clappr/clappr", why: "Extending a player with plugins" },
    ],
  },
  "sub-subcategory/av1": {
    title: "AV1 Encoders, Decoders & Guides",
    description: "Find AV1 encoders, decoders and guides, including SVT-AV1, libaom and rav1d. See which encoder to try first and what to check before switching.",
    heading: "Where to start with AV1",
    body: "AV1 is an open codec from the Alliance for Open Media. It can match H.264 quality at a much lower bitrate, but encoding takes more processing. SVT-AV1 is a good first encoder because it makes use of many CPU cores. Before switching, check which of your viewers' devices decode AV1 in hardware, because software decoding uses more power.",
    picks: [
      { url: "https://github.com/AOMediaCodec/SVT-AV1", why: "Fast encoding on many CPU cores" },
      { url: "https://aomedia.googlesource.com/aom", why: "The Alliance's own encoder and decoder" },
      { url: "https://github.com/BlueSwordM/svt-av1-psyex", why: "Tuning SVT-AV1 for how the picture looks" },
      { url: "https://github.com/memorysafety/rav1d", why: "Memory-safe decoding in Rust" },
      { url: "http://aomedia.org/av1-video-decoder-verification-tool/", why: "Checking a decoder against the standard" },
    ],
  },
  "sub-subcategory/smart-tvs": {
    title: "Smart TV App Development: Tizen & webOS",
    description: "Build and test video apps for Samsung Tizen, LG webOS, Hisense VIDAA and Fire TV with official samples, setup guides and debugging tools.",
    heading: "Where to start with smart TV apps",
    body: "Samsung Tizen, LG webOS and Hisense VIDAA all run web apps, so much of your HTML5 code can be shared. Playback is where they differ: platforms have their own media and DRM features, and older TVs run older browser engines. Use an emulator for layout and remote control, but test playback on real TVs early.",
    picks: [
      { url: "https://github.com/webOS-TV-app-samples/MediaPlayback", why: "An LG sample that plays DASH and HLS" },
      { url: "https://github.com/Samsung/TizenTVApps", why: "Samsung's own Tizen sample apps" },
      { url: "https://suite.st/docs/devices/vidaa/", why: "Setting up a Hisense VIDAA TV for development" },
      { url: "https://developer.amazon.com/docs/fire-tv/web-app-faq", why: "What web video can do on Fire TV" },
      { url: "https://github.com/arashghh/TVScope", why: "Testing remote control and focus in Chrome" },
    ],
  },
};

export function topicGuide(
  level: ListingLevel,
  slug: string,
  resources: GuideResource[],
): TopicGuide | undefined {
  const source = Object.hasOwn(GUIDES, `${level}/${slug}`) ? GUIDES[`${level}/${slug}`] : undefined;
  if (!source) return undefined;
  const byUrl = new Map(resources.map((resource) => [resource.url, resource]));
  const picks = source.picks.flatMap(({ url, why }) => {
    const resource = byUrl.get(url);
    return resource ? [{ id: resource.id, title: resource.title, why }] : [];
  });
  const { title, description, heading, body } = source;
  return { title, description, heading, body, picks };
}
