import { createRemoteJWKSet, errors, jwtVerify } from "jose";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { resourceAuditLog as log, users } from "@shared/schema";
import { splitByDecision, type ReviewRun, type ReviewStatus } from "@shared/contribution-review";
import { db, runInTransaction } from "../db";
import { decisions, reviewQueue } from "../github/reviewQueue";
import { ReviewPaused } from "../github/reviewLimits";
import { runHeavyWork } from "../ops/heavyWork";

const event = "contribution.review";
const lease = 10 * 60_000;
const issuer = "https://token.actions.githubusercontent.com";
const repository = "krzemienski/awesome-list-site";
const githubKeys = createRemoteJWKSet(new URL(`${issuer}/.well-known/jwks`));

// Only our review workflow on main may trigger a run. The numeric ID still
// identifies this repository if its name is ever reused.
export async function authorized(token: string) {
  try {
    const { payload } = await jwtVerify(token, githubKeys, {
      issuer,
      audience: "https://awesome.video/api/jobs/contribution-review",
      algorithms: ["RS256"],
      requiredClaims: ["exp"],
    });
    return (
      payload.repository === repository &&
      payload.repository_id === "987926264" &&
      payload.ref === "refs/heads/main" &&
      payload.workflow_ref ===
        `${repository}/.github/workflows/contribution-review.yml@refs/heads/main` &&
      (payload.event_name === "schedule" || payload.event_name === "workflow_dispatch")
    );
  } catch (error) {
    // Failing to load GitHub's keys is an outage the workflow should retry, not a bad token.
    const refused =
      error instanceof errors.JOSEError &&
      !["ERR_JOSE_GENERIC", "ERR_JWKS_TIMEOUT", "ERR_JWKS_INVALID"].includes(error.code);
    if (refused) return false;
    throw error;
  }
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
  const deciders = [...new Set(actions.flatMap((row) => row.performedBy ?? []))];
  const names = new Map(
    (deciders.length
      ? await db
          .select({ id: users.id, email: users.email, first: users.firstName, last: users.lastName })
          .from(users)
          .where(inArray(users.id, deciders))
      : []
    ).map((user) => [user.id, [user.first, user.last].filter(Boolean).join(" ") || user.email]),
  );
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
    runs.find((run) => run.slot === `daily:${day}`) ??
    ((
      await db
        .select({ changes: log.changes })
        .from(log)
        .where(and(eq(log.action, event), sql`${log.changes}->>'slot'=${`daily:${day}`}`))
        .orderBy(desc(log.id))
        .limit(1)
    )[0]?.changes as ReviewRun | undefined);
  const covered = latest?.state === "complete" || latest?.state === "incomplete" ||
    (latest?.state === "running" && !expired(latest));
  return {
    day,
    next,
    overdue: process.env.NODE_ENV === "production" && !covered,
    runs,
    decisions: actions.map((row) => ({
      key: row.changes!.key as string,
      action: row.changes!.action as ReviewStatus["decisions"][number]["action"],
      reason: row.notes!,
      resourceId: row.originalResourceId ?? undefined,
      actor: names.has(row.performedBy ?? "") ? names.get(row.performedBy ?? "") ?? "An admin" : "Former admin",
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
  const slot = `daily:${day}`;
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
      if (latest?.id !== result.claim) throw new Error("Review lease superseded");
    } else {
      if (prior?.state === "complete" || prior?.state === "incomplete") return 0;
      if (prior?.state === "paused" && prior.retryAt && Date.parse(prior.retryAt) > Date.now())
        throw new ReviewPaused(new Date(prior.retryAt), "");
      if (manual) {
        const [seen] = await db
          .select({ id: log.id })
          .from(log)
          .where(
            and(
              eq(log.action, event),
              sql`(${log.changes}->>'requestId'=${manual.id} or ${log.changes}->>'slot'=${`manual:${manual.id}`})`,
            ),
          )
          .limit(1);
        if (seen) return 0;
      }
      if (latest?.changes?.state === "running" && !expired(latest.changes as ReviewRun)) {
        if (!manual) throw new Error("Retry after active review");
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
        changes: { ...run, slot, manual: !!manual, requestId: manual?.id, claim: result?.claim },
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
    const { undecided: open, decided, readme } = splitByDecision(queue.items);
    const flagged = open.filter((i) => i.recommendation === "Needs judgment").length;
    const counts = [
      `${open.length} undecided${open.length ? ` (${flagged} need judgment, ${open.length - flagged} recommendations)` : ""}`,
      `${decided} already decided`,
      ...(readme ? ["README comparison listed separately"] : []),
    ].join(" · ");
    return Boolean(
      await record(day, manual, {
        claim,
        run: {
          day,
          state: queue.warnings.length ? "incomplete" : "complete",
          at: new Date().toISOString(),
          items,
          undecided: open.length,
          summary: queue.warnings.length
            ? `${counts} · ${queue.warnings.length} comparison warnings. Inspect GitHub sync and retry. Decisions disabled.`
            : items.length
            ? counts
            : "No pending contributions",
        },
      }),
    );
  } catch (error) {
    await record(day, manual, {
      claim,
      run: {
        day,
        state: error instanceof ReviewPaused ? "paused" : "failed",
        retryAt: error instanceof ReviewPaused ? error.until.toISOString() : undefined,
        at: new Date().toISOString(),
        summary: error instanceof ReviewPaused ? error.message :
          "Contribution review failed. Check GitHub access and run again. No decisions made.",
      },
    });
    throw error;
  }
}
