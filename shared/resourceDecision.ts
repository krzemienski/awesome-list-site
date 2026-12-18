interface DecisionInput {
  url: string;
  title: string;
  description?: string | null;
  format?: string;
  level?: string;
  topic?: string | null;
}

// Presentation only: a destination never changes an unclassified catalog facet.
export function resourceDecision({ url, title, description, format, level, topic }: DecisionInput) {
  let destination: URL;
  try {
    destination = new URL(url);
  } catch {
    return { label: "Open resource", host: "", purpose: "" };
  }
  const host = destination.hostname.replace(/^www\./, "");
  const path = destination.pathname;
  const repository = host === "github.com" ? "GitHub" : host === "gitlab.com" ? "GitLab" : "";
  const video = format === "Video"
    || (host === "youtu.be" && /^\/[\w-]{11}$/.test(path))
    || (/^(m\.)?youtube\.com$/.test(host) && path === "/watch" && !!destination.searchParams.get("v"))
    || (host === "vimeo.com" && /^\/\d+\/?$/.test(path));
  const guide = /\bguide\b/i.test(title) && (
    format === "Article" || /guide/i.test(path) || /\bguide\s+(to|for|on)\b/i.test(title)
  );
  const label = repository ? `View on ${repository}` : video ? "Watch the video"
    : guide ? "Read the guide" : `Open on ${host}`;

  const guideTopic = guide ? (/\bguide (?:to|on|for) (.+)$/i.exec(title)?.[1]
    ?? /(?:^|: )([^:]+) guide$/i.exec(title)?.[1]) : undefined;
  const subject = guideTopic ?? topic?.trim();
  const audience = level === "Beginner" ? "beginners " : level === "Advanced" ? "advanced users "
    : level === "Intermediate" ? "intermediate users " : "";
  const activity = repository ? "working with" : video ? "learning about"
    : guide ? "learning about" : format === "Specification" ? "checking requirements for"
    : format === "Course" ? "studying" : "exploring";
  const summary = subject && subject.length <= 64 && !/^(other|general|uncategorized|tutorials & case studies|webinars & conference talks|events & conferences)$/i.test(subject)
    ? `${audience}${activity} ${subject}.` : "";
  // Only use explicit instructional phrases, never a loose "for ..." match.
  const instruction = /\b(?:explains|explaining|teaches|shows|covers) (how to [^,;:!?]{5,65}?)(?=[,;:!?]|\.(?:\s|$)|$)/i.exec(description ?? "")?.[1];
  const starter = /^(.{3,60}) starter kit$/i.exec(title)?.[1];
  const purpose = instruction ? `${audience}learning ${instruction}.`
    : starter ? `${audience}getting started with ${starter}.` : summary;
  return { label, host, purpose };
}
