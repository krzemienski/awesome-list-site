import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { agentEvents, researchJobs } from "@shared/schema";
import { db } from "../db";
import { openSearchGaps } from "./searchGaps";

export function normalize(query: string) {
  return query.trim().toLowerCase().replace(/\s+/g, " ");
}

export async function campaignHistory() {
  const [events, results, runs, outcomes, gaps, tried, visitorSearches] = await Promise.all([
    db
      .select({ summary: agentEvents.summary })
      .from(agentEvents)
      .where(
        and(
          eq(agentEvents.jobType, "research"),
          eq(agentEvents.eventType, "tool_call"),
          inArray(agentEvents.targetActor, ["WebSearch", "search_primary_sources"]),
        ),
      )
      .orderBy(desc(agentEvents.id))
      .limit(100),
    db
      .select({ summary: agentEvents.summary })
      .from(agentEvents)
      .where(
        and(
          eq(agentEvents.jobType, "research"),
          eq(agentEvents.eventType, "tool_result"),
          eq(agentEvents.actor, "search_primary_sources"),
        ),
      )
      .orderBy(desc(agentEvents.id))
      .limit(100),
    db
      .select({
        status: researchJobs.status,
        duplicates: researchJobs.duplicatesSkipped,
        saved: researchJobs.totalDiscoveries,
        scope: researchJobs.categoryFocus,
      })
      .from(researchJobs)
      .where(sql`${researchJobs.status} not in ('pending','processing')`)
      .orderBy(desc(researchJobs.id))
      .limit(6),
    db.execute<{
      status: string;
      lead: string;
    }>(sql`select status, left(split_part(url,'?',1),150) lead from (
      select status,url,row_number() over(partition by status order by id desc) as rank from research_discoveries
      where url like 'https://github.com/%') d where rank <= 6`),
    db.execute<{
      category: string;
      topic: string;
      n: number;
    }>(sql`select c.name category, coalesce(s.name,c.name) topic, count(r.id)::int n
      from categories c left join subcategories s on s.category_id=c.id
      left join resources r on r.status='approved' and r.category=c.name and (s.id is null or r.subcategory=s.name)
      group by c.name,s.name order by n,c.name,s.name`),
    db.execute<{ category: string; topic: string; dry: number }>(sql`
      select c->>'category' category, c->>'topic' topic, count(*)::int dry
      from (select resolved_config->'progress'->'coverage' coverage from research_jobs
        where status not in ('pending','processing') and jsonb_typeof(resolved_config->'progress'->'coverage')='array'
        order by id desc limit 12) j, jsonb_array_elements(j.coverage) c
      where (c->>'searches')::int > 0 and (c->>'saved')::int = 0 group by 1,2`),
    openSearchGaps(),
  ]);
  const queries = new Set<string>();
  for (const e of events) {
    try {
      const q = (JSON.parse(e.summary ?? "") as { query?: unknown }).query;
      if (typeof q === "string") queries.add(normalize(q));
    } catch {
      /* legacy truncated event */
    }
  }
  const empty = new Set<string>();
  for (const { summary } of results) {
    const m = /^(.*): (\d+) hits, (\d+) duplicates$/.exec(summary ?? "");
    if (m && m[2] === m[3]) empty.add(normalize(m[1]));
  }
  // Fewest entries first, but a topic recent runs searched without a find
  // waits behind the ones nobody has tried. Topics visitors searched for and did
  // not find go first, until three recent runs looked and found nothing.
  const dry = new Map(tried.rows.map((t) => [`${t.category}/${t.topic}`, t.dry]));
  const dryRuns = (g: { category: string; topic: string }) =>
    dry.get(`${g.category}/${g.topic}`) ?? 0;
  const topics: { category: string; topic: string; n: number; visitorSearches?: string[] }[] =
    gaps.rows.map((g) => {
      const searches = visitorSearches.get(`${g.category}/${g.topic}`);
      return searches ? { ...g, visitorSearches: searches } : g;
    });
  const turn = (g: (typeof topics)[number]) =>
    g.visitorSearches && dryRuns(g) < 3 ? -1 : dryRuns(g);
  const ordered = topics.sort((a, b) => turn(a) - turn(b) || a.n - b.n);
  return { queries, empty, runs, outcomes: outcomes.rows, gaps: ordered };
}

export type History = Awaited<ReturnType<typeof campaignHistory>>;
export function assignments(history: History, focus: string[], round: number) {
  const groups = new Map<string, History["gaps"]>();
  for (const gap of history.gaps) {
    if (!groups.has(gap.category)) groups.set(gap.category, []);
    groups.get(gap.category)!.push(gap);
  }
  const names = focus.length ? focus : [...groups.keys()];
  const offset = focus.length ? round : round * 2;
  return names.slice(0, 2).map((_, i) => {
    const category = names[(offset + i) % names.length];
    const topics = groups.get(category);
    if (!topics) throw new Error("Selected category no longer exists.");
    const index = focus.length ? round : Math.floor((offset + i) / names.length);
    return topics[index % topics.length];
  });
}

/** GitHub requires every word to match. Keep the first plain words only. */
export function broaden(query: string) {
  const words = query
    .replace(/\b(?:in|language|stars|pushed|sort):\S+/gi, " ")
    .replace(/\btopic:/gi, " ")
    .replace(/["()]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return words.length < 2
    ? null
    : `${words.slice(0, words.length > 3 ? 3 : 2).join(" ")} in:name,description,readme`;
}
