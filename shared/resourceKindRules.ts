/** Host, word and taxonomy tables read by shared/resourceKindClassifier.ts. */

// ---------------------------------------------------------------------------
// Host tables
// ---------------------------------------------------------------------------

/** Source-code hosting: the resource is a piece of software. */
export const CODE_HOSTS = [
  "github.com",
  "gitlab.com",
  "bitbucket.org",
  "sourceforge.net",
  "codeberg.org",
  "code.videolan.org",
  "googlesource.com",
  "git.ffmpeg.org",
  "gitee.com",
  "launchpad.net",
  "sr.ht",
  "hub.docker.com",
  "huggingface.co",
];

/** Package registries: the resource is a library by construction. */
export const PACKAGE_HOSTS = [
  "npmjs.com",
  "npmjs.org",
  "pypi.org",
  "crates.io",
  "docs.rs",
  "pkg.go.dev",
  "godoc.org",
  "rubygems.org",
  "nuget.org",
  "packagist.org",
  "cocoapods.org",
  "mvnrepository.com",
  "search.maven.org",
  "central.sonatype.com",
  "hex.pm",
  "pub.dev",
  "jsdelivr.com",
  "unpkg.com",
  "swiftpackageindex.com",
];

/** App stores / extension galleries: the resource is an end-user tool. */
export const APP_STORE_HOSTS = [
  "apps.apple.com",
  "play.google.com",
  "chrome.google.com",
  "chromewebstore.google.com",
  "addons.mozilla.org",
  "microsoft.com/store",
  "apps.microsoft.com",
  "marketplace.visualstudio.com",
  "channelstore.roku.com",
  "flathub.org",
  "snapcraft.io",
];

/** Standards bodies and specification archives. */
export const SPEC_HOSTS = [
  "iso.org",
  "itu.int",
  "smpte.org",
  "ietf.org",
  "rfc-editor.org",
  "w3.org",
  "w3c.github.io",
  "whatwg.org",
  "ebu.ch",
  "tech.ebu.ch",
  "etsi.org",
  "atsc.org",
  "dvb.org",
  "scte.org",
  "3gpp.org",
  "cta.tech",
  "aomedia.org",
  "aomediacodec.github.io",
  "mpeg.org",
  "mpeg.chiariglione.org",
  "mpegstandards.org",
  "vesa.org",
  "dashif.org",
  "svta.org",
  "ultrahdforum.org",
  "hdmi.org",
  "aes.org",
  "ansi.org",
  "mpegla.com",
  "jvet-experts.org",
  "vqeg.org",
  "streamingvideoalliance.org",
  "cablelabs.com",
  "hbbtv.org",
  "dolby.com/technologies",
  "ieee.org",
];

/** Event / meetup hosts. */
export const EVENT_HOSTS = [
  "meetup.com",
  "demuxed.com",
  "nabshow.com",
  "ibc.org",
  "eventbrite.com",
  "lu.ma",
  "sessionize.com",
  "mile-high.video",
  "fosdem.org",
  "streamingmedia.com/conferences",
  "streamingmediaconference.com",
  "videotechconf.com",
  "vdc.vidpro.org",
];

/** Article / video / paper hosts: written or recorded material, not artifacts. */
export const ARTICLE_HOSTS = [
  "medium.com",
  "netflixtechblog.com",
  "wikipedia.org",
  "youtube.com",
  "youtu.be",
  "vimeo.com",
  "arxiv.org",
  "dev.to",
  "hackernoon.com",
  "substack.com",
  "streaminglearningcenter.com",
  "streamingmedia.com",
  "tvtechnology.com",
  "slideshare.net",
  "speakerdeck.com",
  "researchgate.net",
  "ieeexplore.ieee.org",
  "dl.acm.org",
  "sciencedirect.com",
  "springer.com",
  "docs.google.com",
  "stackoverflow.com",
  "reddit.com",
  "news.ycombinator.com",
  "quora.com",
  "towardsdatascience.com",
  "freecodecamp.org",
  "coursera.org",
  "udemy.com",
  "edx.org",
  "oreilly.com",
  "amazon.com/dp",
  "amazon.com/gp/product",
  "packtpub.com",
  "manning.com",
  "smashingmagazine.com",
  "css-tricks.com",
  "html5rocks.com",
  "web.dev",
  "infoq.com",
  "theverge.com",
  "techcrunch.com",
  "videonuze.com",
  "fierce-network.com",
  "broadbandtvnews.com",
  "rapidtvnews.com",
  "csimagazine.com",
  "ottverse.com",
  "probe.dev/resources",
  "gist.github.com",
];

export const ARTICLE_PATH_PATTERN =
  /\/([a-z0-9-]*blog[a-z0-9-]*|articles?|news|posts?|insights|learn|learning|resources\/blog|tutorials?|guides?|whitepapers?|white-papers?|case-stud(y|ies)|webinars?|podcasts?|stories|press|talks?)(\/|$|\?)|[?&]v=/;

// ---------------------------------------------------------------------------
// Word tables (matched on lowercased text with word boundaries)
// ---------------------------------------------------------------------------

export const LIBRARY_WORDS =
  /\b(librar(y|ies)|lib|sdks?|frameworks?|bindings?|wrappers? (for|around)|api (client|wrapper)|client librar(y|ies)|modules?|packages?|crates?|gem|npm|pypi|plugins?|add-?ons?|components?|toolkits?|parsers?|muxers?|demuxers?|decoder librar(y|ies)|headers?-only|header only|implementation in|implemented in|written in (pure )?(rust|go|golang|c\+\+|c|java|kotlin|swift|python|javascript|typescript)|for (node(\.js)?|python|rust|go|golang|java|kotlin|swift|react|vue|angular|flutter|dart|unity|\.net|c#|ruby|php|elixir|javascript|typescript|ios|android)|(node(\.js)?|python|rust|go|golang|java|kotlin|swift|ruby|php|elixir|javascript|typescript|c\+\+|c#|\.net) (library|module|package|implementation|port|bindings?|client|wrapper|sdk))\b/g;

export const TOOL_WORDS =
  /\b(tools?|cli|command[- ]line|utilit(y|ies)|apps?|applications?|gui|desktop|editors?|players?|servers?|services?|platforms?|converters?|analy[sz]ers?|viewers?|inspectors?|monitors?|dashboards?|extensions?|scripts?|daemons?|proxy|proxies|recorders?|downloaders?|encoders?|transcoders?|generators?|validators?|checkers?|testers?|benchmarks?|simulators?|studio|suite|software|online|web ?app|saas|solutions?|products?|appliances?|cloud)\b/g;

export const EVENT_WORDS =
  /\b(conferences?|summits?|meetups?|expo|festival|symposium|hackathon|devcon|user group|annual (event|gathering)|community (call|meeting|event)s?|workshop series)\b/;

export const SPEC_TITLE_PATTERN =
  /\b(rfc ?\d{3,5}|draft-ietf-|iso\/iec|iec (tr|ts)? ?\d{4,5}|iso \d{4,5}|itu-t|itu-r|h\.26[1-6] ?(spec|standard|recommendation)|smpte (st|rp|eg|rdd)? ?\d|etsi (ts|en|tr)|scte[- ]\d|atsc a\/\d|ebu tech|cta-\d|specifications?|recommendation itu|standard (document|specification))\b/;

/** Material left behind by an event: watched, read or listened to, not attended. */
export const RECORDED_WORDS =
  /\b(podcasts?|webinars?|proceedings|recordings?|video archive|talk archive|conference talks|talks archive|session notes|recap|technical papers|paper index|transcript)\b/;

/** An event's own programme or invitation stays an event wherever it is filed. */
export const PROGRAMME_WORDS = /\b(schedule|agenda|calendar|events|call for (papers|speakers))\b/;

export const RECORDED_HOSTS = [
  "youtube.com",
  "youtu.be",
  "vimeo.com",
  "video.fosdem.org",
  "dl.acm.org",
  "dblp.org",
  "podcasts.apple.com",
  "simplecast.com",
];

/** One talk on an event site ("/2025/schedule/event/…"), as opposed to its programme. */
export const TALK_PAGE_PATTERN = /\/schedule\/event\/|\/videos\/play\//;
/** The page of one published standard on a standards body's site. */
export const SPEC_DOCUMENT_PATTERN = /^\/(rec|standard)\//;

/** Places where people talk: forums, chat, mailing lists. No kind of their own. */
export const COMMUNITY_WORDS =
  /\b(forums?|slacks?|discord|discourse|irc|subreddit|reddit|mailing lists?|google groups|communit(y|ies))\b|^r\//;

export const COMMUNITY_HOST_PATTERN = /^(forums?|discuss|discourse|community|groups)\.|(^|\.)(reddit\.com|creativecow\.net|dvinfo\.net|slack\.com|discord\.(gg|com))$/;

export const PROTOCOL_WORDS =
  /\b(protocols?|rtmp|rtsp|rtp|rtcp|srt|rist|webrtc|whip|whep|quic|moq|media over quic|hls|http live streaming|mpeg-dash|dash|cmaf|ll-hls|low[- ]latency hls|mpeg-ts|transport streams?|sdp|icecast|ndi|st ?2110|zixi)\b/;

/** Words that make a community page a how-to rather than a place to talk. */
export const GUIDE_TITLE_WORDS = /\b(guides?|tutorials?|explained|how to)\b/;

/** A repository whose content is writing, not code that accompanies a paper. */
export const WRITTEN_REPOSITORY_WORDS =
  /\b(guides?|tutorials?|courses?|books?|handbook|documentation|docs|wiki|cheat ?sheets?|notes|primer|awesome|(curated|comprehensive) (list|collection)|lists? of|collection of (links|resources|articles|papers)|case stud(y|ies))\b/;

export const TEST_MEDIA_WORDS = /\b(datasets?|test (streams?|media|sequences?|content|vectors?|patterns?)|sample (streams?|videos?|media))\b/;

export const LEARNING_WORDS =
  /\b(tutorials?|guides?|introduction|intro to|how to|how-to|explained|primer|course|courses|book|books|lessons?|learn|learning|handbook|cheat ?sheet|overview|deep dive|walkthrough|case stud(y|ies)|whitepapers?|white paper|blog|articles?|podcasts?|webinars?|talks?|presentation|slides|paper|thesis|survey|history of|comparison|vs\.?|versus|benchmark results|best practices|lessons learned)\b/;

// ---------------------------------------------------------------------------
// Taxonomy hints (normalised names; matched as substrings of the joined path)
// ---------------------------------------------------------------------------

export const EVENT_BRANCHES = ["events & conferences"];

export const COMMUNITY_BRANCHES = ["community groups", "online forums"];

export const RECORDED_BRANCHES = ["webinars & conference talks", "podcasts"];

export const STANDARDS_BRANCHES = [
  "standards & industry",
  "specs & standards",
  "standards",
  "specifications",
  "best practices & guidelines",
  "standards bodies",
  "industry forums",
  "official specs",
];

export const PROTOCOL_BRANCHES = ["protocols & transport", "transport protocols", "adaptive streaming"];

export const LEARNING_BRANCHES = [
  "intro & learning",
  "learning resources",
  "books & courses",
  "tutorials",
  "case studies",
  "whitepapers",
  "guides",
  "documentation",
  "research projects & academic resources",
  "comparative analysis",
  // Recorded talks and community writing are material ABOUT the field, not
  // events or communities themselves.
  "webinars & conference talks",
  "podcasts & webinars",
  "community blogs & forums",
  "community & collaboration platforms",
];

export const LIBRARY_BRANCHES = [
  "api libraries & sdks",
  "frameworks & ui components",
  "manifest parsers",
  "parsers & generators",
  "web players",
  "embedded players",
];

export const TOOL_BRANCHES = [
  "tools",
  "utilities",
  "encoding & codecs",
  "media tools",
  "general tools",
  "players & clients",
  "infrastructure & delivery",
  "servers",
  "solutions",
  "platforms",
  "players",
  "editing suites",
  "browser extensions",
  "automation",
  "drm",
  "cdn",
  "cloud",
  "analytics",
  "monitoring",
  "transcoding",
  "acceleration",
  "packaging",
  "encoder",
  "codecs",
  "sample streams",
  "test content",
  "ads & qoe",
  "quality",
  "audio",
  "subtitles",
  "metadata",
];
