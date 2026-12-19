import { POST_BOOT_DELAY_MS, deferUntilServing } from "../ops/serviceActivity";
import { createLogger } from "../lib/logger";
import { timingSafeEqual } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";
import { resourceAuditLog as log } from "@shared/schema";
import type { ReviewRun, ReviewStatus } from "@shared/contribution-review";
import { db, runInTransaction } from "../db";
import { decisions, reviewQueue } from "../github/reviewQueue";
import { runHeavyWork } from "../ops/heavyWork";

const event = "contribution.review";
const lease = 10 * 60_000;
const secret = () => process.env.CONTRIBUTION_REVIEW_SECRET ?? "";
export const configured = () => secret().length >= 32;
export function authorized(token: string) {
  const actual = Buffer.from(token),
    expected = Buffer.from(secret());
  return configured() && actual.length === expected.length && timingSafeEqual(actual, expected);
}

// Subtract nine wall-clock hours before truncating to handle DST and weekends.
async function schedule() {
  const { rows } = await db.execute<{ day: string; next: string }>(sql`
    with clock as (select date_trunc('day', (now() at time zone 'America/New_York') - interval '9 hours') + interval '9 hours' as due)
    select to_char(due,'YYYY-MM-DD') as day,
      to_char(due + interval '1 day','YYYY-MM-DD HH24:MI') as next from clock`);
  return rows[0];
}
const events = () => db.select().from(log).where(eq(log.action, event)).orderBy(desc(log.id));
const expired = (run: ReviewRun) =>
  run.state === "running" && Date.now() - Date.parse(run.at) > lease;
export async function reviewStatus(summaryOnly = false): Promise<ReviewStatus> {
  const [{ day, next }, history, actions] = await Promise.all([
    schedule(),
    events().limit(summaryOnly ? 1 : 60),
    summaryOnly ? [] : decisions().limit(25),
  ]);
  const finished = new Set<number>();
  const runs: ReviewRun[] = [];
  for (const row of history) {
    if (finished.has(row.id)) continue;
    const run = row.changes as ReviewRun & { claim?: number };
    if (run.claim) finished.add(run.claim);
    runs.push(
      expired(run)
        ? { ...run, state: "failed", summary: "Interrupted. Run again or wait for catch-up." }
        : run,
    );
  }
  const latest =
    runs.find((run) => !run.manual && run.day === day) ??
    ((
      await db
        .select({ changes: log.changes })
        .from(log)
        .where(and(eq(log.action, event), sql`${log.changes}->>'slot'=${`daily:${day}`}`))
        .orderBy(desc(log.id))
        .limit(1)
    )[0]?.changes as ReviewRun | undefined);
  const covered = latest?.state === "complete" || (latest?.state === "running" && !expired(latest));
  return {
    configured: configured(),
    next,
    overdue: (configured() || process.env.NODE_ENV === "production") && !covered,
    runs,
    decisions: actions.map((row) => ({
      key: row.changes!.key as string,
      action: row.changes!.action as ReviewStatus["decisions"][number]["action"],
      reason: row.notes!,
      resourceId: row.originalResourceId ?? undefined,
      actor: row.performedBy ?? "Former admin",
      at: row.createdAt!.toISOString(),
    })),
  };
}

interface Manual {
  actor: string;
  id: string;
}
// The audit event is the private inbox entry. Claim and finish under the same
// cross-instance lock, never holding a connection during external reads.
async function record(day: string, manual?: Manual, result?: { claim: number; run: ReviewRun }) {
  const slot = manual ? `manual:${manual.id}` : `daily:${day}`;
  return runInTransaction(async () => {
    await db.execute(sql`select pg_advisory_xact_lock(72401,1)`);
    const [latest] = await events().limit(1);
    const [last] = await db
      .select()
      .from(log)
      .where(and(eq(log.action, event), sql`${log.changes}->>'slot'=${slot}`))
      .orderBy(desc(log.id))
      .limit(1);
    const prior = last?.changes as ReviewRun | undefined;
    if (result) {
      if (latest?.id !== result.claim) return 0;
    } else {
      if (prior?.state === "complete" || (manual && prior)) return 0;
      if (latest?.changes?.state === "running" && !expired(latest.changes as ReviewRun)) {
        if (!manual && latest.changes.slot !== slot) throw new Error("Retry after active review");
        return 0;
      }
    }
    const run = result?.run ?? {
      day,
      state: "running",
      at: new Date().toISOString(),
      summary: "Reading website and GitHub contributions",
    };
    const [row] = await db
      .insert(log)
      .values({
        action: event,
        performedBy: manual?.actor,
        changes: { ...run, slot, manual: !!manual, claim: result?.claim },
        notes: run.summary,
      })
      .returning({ id: log.id });
    return row.id;
  });
}
export async function runDueReview(manual?: Manual) {
  const { day } = await schedule();
  const claim = await record(day, manual);
  if (!claim) return false;
  try {
    const queue = await runHeavyWork("github-sync", () => reviewQueue());
    const items = queue.items.map(({ key, href, recommendation, evidence }) => ({
      key,
      href,
      recommendation,
      evidence: evidence.slice(0, 10).map((e) => e.slice(0, 240)),
    }));
    const flagged = items.filter((i) => i.recommendation === "Needs judgment").length;
    return Boolean(
      await record(day, manual, {
        claim,
        run: {
          day,
          state: "complete",
          at: new Date().toISOString(),
          items,
          summary: items.length
            ? `${items.length} contributions · ${flagged} need judgment · ${items.length - flagged} recommendations`
            : "No pending contributions",
        },
      }),
    );
  } catch (error) {
    await record(day, manual, {
      claim,
      run: {
        day,
        state: "failed",
        at: new Date().toISOString(),
        summary:
          "Contribution review failed. Check GitHub access and run again. No decisions made.",
      },
    });
    throw error;
  }
}

// Best-effort backstop only. The external delivery wakes idle autoscale instances.
export function initializeReviewCatchup() {
  const tick = deferUntilServing(async () => {
    try {
      await runDueReview();
    } catch {
      createLogger("contribution-review").error("Daily review failed; see private review history.");
    }
  });
  const hour = 3600000;
  setTimeout(tick, POST_BOOT_DELAY_MS).unref();
  setTimeout(
    () => {
      tick();
      setInterval(tick, hour).unref();
    },
    hour - (Date.now() % hour),
  ).unref();
}
