import { groupPendingSubmissions } from "../lib/submissionGroups";
import { createHash } from "node:crypto";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import type { Decision, QueueItem } from "@shared/contribution-review";
import { EDITABLE_RESOURCE_FIELDS, resources, resourceAuditLog } from "@shared/schema";
import {
  httpsUrlSchema,
  isReservedTestHost,
  resourceDescriptionSchema,
  resourceTitleSchema,
} from "@shared/validation";
import { db, runInTransaction, afterCommit } from "../db";
import { invalidatePublicCache } from "../cache/publicCache";
import { safeFetch } from "../ai/safeFetch";
import { AuditRepository } from "../repositories/AuditRepository";
import { ResourceRepository } from "../repositories/ResourceRepository";
import { normalizeUrlForDedup } from "./importHygiene";
import { catalog, reviewSnapshot } from "./reconcile";
import { ReviewConflict } from "./contributions";

const hash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
const conflict = () =>
  new ReviewConflict("Review changed or already handled. Refresh the preview.");
const decisionAction = "contribution.decision";
export const decisions = () =>
  db
    .select()
    .from(resourceAuditLog)
    .where(eq(resourceAuditLog.action, decisionAction))
    .orderBy(desc(resourceAuditLog.id));
async function latestDecisions(versions: string[]) {
  const field = sql<string>`${resourceAuditLog.changes}->>'version'`;
  const rows = await db
    .selectDistinctOn([field])
    .from(resourceAuditLog)
    .where(and(eq(resourceAuditLog.action, decisionAction), inArray(field, versions)))
    .orderBy(field, desc(resourceAuditLog.id));
  return new Map(rows.map((row) => [String(row.changes?.version), row]));
}

const relevant =
  /\b(video|codec|streaming|mpeg|encoding|transcoding|ffmpeg|multimedia|webrtc|hls|av1|h\.26[45]|vpx|rtmp)\b/i;
const unsafe = (url: string) =>
  !httpsUrlSchema.safeParse(url).success || isReservedTestHost(url) || !!new URL(url).port;
const visible = (value: unknown) =>
  JSON.stringify(value, null, 2).replace(
    /\p{Cf}/gu,
    (c) => `‹U+${c.codePointAt(0)?.toString(16)}›`,
  );

// No credentials, redirects, page interpretation or contributor-provided instructions.
async function checkLinks(urls: string[]) {
  const results = new Map<string, string>();
  const pending = Array.from(new Set(urls.filter((url) => !unsafe(url)))).slice(0, 60);
  await Promise.all(
    Array.from({ length: 8 }, async () => {
      while (pending.length) {
        const url = pending.shift()!;
        try {
          const response = await safeFetch(url, {
            timeout: 3000,
            maxBytes: 512 * 1024,
            followRedirects: false,
          });
          results.set(url, `HTTP ${response.status}`);
        } catch {
          results.set(url, "Unavailable or blocked");
        }
      }
    }),
  );
  return results;
}

export async function reviewQueue(target?: string) {
  const { review, data, recheck } = await reviewSnapshot();
  const all = await db
    .select({ id: resources.id, url: resources.url })
    .from(resources)
    .orderBy(resources.id);
  const items: QueueItem[] = [];
  const sources = new Map<string, string[]>();
  const catalogHash = hash(all);
  const urlOwners = new Map<string, number[]>();
  for (const row of all) {
    const key = normalizeUrlForDedup(row.url);
    urlOwners.set(key, [...(urlOwners.get(key) ?? []), row.id]);
  }
  const add = (
    key: string,
    title: string,
    details: unknown,
    urls: string[],
    issues: string[],
    revision: unknown,
    resourceId?: number,
  ) => {
    if (target && target !== key) return;
    const version = hash([key, revision]);
    if (review.warnings.length) issues.push("Incomplete GitHub comparison — decisions disabled");
    if (!relevant.test(`${title} ${JSON.stringify(details)}`))
      issues.push("Video relevance unclear");
    if (/\p{Cf}/u.test(JSON.stringify(details))) issues.push("Invisible formatting characters");
    const number = key.split("-")[1];
    const href = resourceId
      ? `/admin/approvals?review=${key}`
      : `https://github.com/${review.repository}/pull/${number}/files`;
    items.push({
      key,
      title,
      resourceId,
      details: visible(details),
      href,
      evidence: issues,
      blocked: false,
      incomplete: review.warnings.length > 0,
      recommendation: "",
      revision: version,
    });
    sources.set(key, urls);
    versions.set(key, version);
  };
  const versions = new Map<string, string>();
  const byId = new Map(data.rows.map((r) => [r.id, r]));
  const pending = [
    ...data.rows.filter((r) => r.status === "pending").map((row) => ({ row, edit: undefined })),
    ...data.edits.map((edit) => ({ row: byId.get(edit.resourceId), edit })),
  ];
  const proposed = pending.map(({ row, edit }) => ({ ...row, ...edit?.proposedData }));
  pending.forEach(({ row, edit }, index) => {
    const candidate = proposed[index];
    const id = edit?.resourceId ?? row!.id;
    const diff = review.differences.find((d) => d.id === id);
    const issues =
      diff?.notes.filter((note) => !note.startsWith(`Pending edit #${edit?.id} on `)) ?? [];
    if (diff?.pulls.length) issues.push(`Related PRs: ${diff.pulls.join(", ")}`);
    if (!edit && diff?.readme.length) issues.push("Already in README");
    if (edit) {
      if (
        row?.status !== "approved" ||
        row.updatedAt?.getTime() !== edit.originalResourceUpdatedAt.getTime()
      )
        issues.push("Stale or missing resource");
      const fields = Object.keys(edit.proposedData ?? {});
      if (
        !fields.length ||
        fields.length !== Object.keys(edit.proposedChanges ?? {}).length ||
        fields.some(
          (f) =>
            !(EDITABLE_RESOURCE_FIELDS as readonly string[]).includes(f) ||
            !edit.proposedChanges?.[f] ||
            JSON.stringify(edit.proposedChanges[f].new) !==
              JSON.stringify(Reflect.get(edit.proposedData, f)),
        )
      )
        issues.push("Inconsistent proposed changes");
    }
    const url = typeof candidate.url === "string" ? candidate.url : "";
    const normalized = normalizeUrlForDedup(url);
    if (
      urlOwners.get(normalized)?.some((owner) => owner !== id) ||
      proposed.some(
        (p, i) =>
          (pending[i].edit?.resourceId ?? pending[i].row?.id) !== id &&
          typeof p.url === "string" &&
          normalizeUrlForDedup(p.url) === normalized,
      )
    )
      issues.push("Duplicate URL");
    if (
      edit &&
      url !== row?.url &&
      review.differences.some((d) =>
        d.readme.some((l) => normalizeUrlForDedup(l.url) === normalized),
      )
    )
      issues.push("Proposed URL in README");
    if (
      review.contributions.some((p) =>
        p.links.some((l) => normalizeUrlForDedup(l.url) === normalized),
      )
    )
      issues.push("URL in open PR");
    if (
      !resourceTitleSchema.safeParse(candidate.title).success ||
      !resourceDescriptionSchema.safeParse(candidate.description).success ||
      !candidate.category
    )
      issues.push("Invalid title, description or category");
    add(
      edit ? `edit-${edit.id}` : `submission-${id}`,
      typeof candidate.title === "string" ? candidate.title : "Missing title",
      edit
        ? { current: row, changes: edit.proposedChanges, proposed: edit.proposedData }
        : candidate,
      [url],
      issues,
      [row, edit],
      id,
    );
  });
  for (const p of review.contributions) {
    const issues: string[] = [];
    if (p.base !== review.branch) issues.push("Non-default target branch");
    if (
      !p.links.length ||
      p.files.some(
        (f) =>
          f.warning !== undefined ||
          !["README.md", "contents.json"].includes(f.name) ||
          /^-/m.test(f.changes),
      )
    )
      issues.push("Inspect full patch on GitHub");
    for (const l of p.links) {
      if (l.matches.length || l.related.length || urlOwners.has(normalizeUrlForDedup(l.url)))
        issues.push(`Possible overlap: ${l.url}`);
      if (
        l.kind !== "Addition" ||
        !resourceTitleSchema.safeParse(l.title).success ||
        !resourceDescriptionSchema.safeParse(l.description).success
      )
        issues.push(`${l.kind}: inspect proposed change`);
    }
    add(
      `pr-${p.number}`,
      p.title,
      { author: p.author, head: p.head, files: p.files.map((f) => f.name), links: p.links },
      p.links.map((l) => l.url),
      issues,
      [p.head, p.base],
    );
  }
  const previous = await latestDecisions(Array.from(versions.values()));
  const results = await checkLinks(Array.from(sources.values()).flat());
  for (const item of items) {
    const prior = previous.get(item.revision);
    if (prior) item.previous = `${prior.changes?.action}: ${prior.notes}`;
    item.revision = hash([review.token, catalogHash, item.revision, prior?.id]);
    const health = sources
      .get(item.key)!
      .map((url) => (unsafe(url) ? "Unsafe URL" : (results.get(url) ?? "Not checked: scan limit")));
    item.blocked =
      !!item.incomplete ||
      item.evidence.some((e) => /Stale|Inconsistent|Duplicate URL|Invalid title/.test(e)) ||
      health.includes("Unsafe URL");
    item.recommendation =
      item.evidence.length || health.some((h) => !h.startsWith("HTTP 2"))
        ? "Needs judgment"
        : item.resourceId
          ? "Recommend approval"
          : "Recommend staging";
    if (!item.evidence.length) item.evidence.push("Video topic match; no detected URL overlap");
    item.evidence.push(...health);
  }
  if (!target) {
    const counts = new Map<string, number>();
    for (const { kind } of review.differences) {
      if (kind !== "Represented" && kind !== "Pending submission")
        counts.set(kind, (counts.get(kind) ?? 0) + 1);
    }
    if (counts.size || review.warnings.length) {
      items.push({
        key: "readme",
        title: "README comparison",
        details: "Open GitHub sync and preview contributions to inspect differences.",
        href: "/admin/github",
        evidence: [
          `${review.branch} @ ${review.revision.slice(0, 12)}`,
          ...Array.from(counts, ([kind, count]) => `${kind}: ${count}`),
          ...review.warnings,
        ],
        recommendation: "Needs judgment",
        blocked: true,
        revision: review.token,
      });
    }
    await groupPendingSubmissions(items);
    await recheck();
  }
  return { items, versions, previous, all, data, warnings: review.warnings };
}

export async function decide(
  input: { key: string; revision: string; action: Decision; reason: string },
  actor: string,
) {
  const { key, revision, action, reason } = input;
  const state = await reviewQueue(key);
  const item = state.items[0];
  if (state.warnings.length)
    throw new ReviewConflict("Incomplete comparison. Inspect GitHub sync warnings and refresh before deciding.");
  // The revision covers the whole comparison, so matching it proves GitHub still
  // looks as it did in the rechecked preview. The catalog is compared again below, under the lock.
  if (item?.revision !== revision || (action === "approve" && item.blocked)) throw conflict();
  const version = state.versions.get(key)!;
  return runInTransaction(async () => {
    await db.execute(sql`LOCK TABLE resources, resource_edits IN SHARE ROW EXCLUSIVE MODE`);
    const latest = await db
      .select({ id: resources.id, url: resources.url })
      .from(resources)
      .orderBy(resources.id);
    const prior = (await latestDecisions([version])).get(version);
    if (
      hash(await catalog()) !== hash(state.data) ||
      hash(latest) !== hash(state.all) ||
      prior?.id !== state.previous.get(version)?.id ||
      prior?.changes?.action === action
    )
      throw conflict();
    const id = Number(key.split("-")[1]);
    if (item.resourceId && action !== "defer") {
      if (key.startsWith("edit-")) {
        const repo = new AuditRepository();
        if (action === "approve") await repo.approveResourceEdit(id, actor, reason);
        else await repo.rejectResourceEdit(id, actor, reason);
      } else {
        const repo = new ResourceRepository();
        if (action === "approve") await repo.approveResource(id, actor);
        else await repo.rejectResource(id, actor, reason);
      }
      if (action === "approve")
        await db
          .update(resources)
          .set({ githubSynced: false })
          .where(eq(resources.id, item.resourceId));
      afterCommit(() => invalidatePublicCache("resource-mutation"));
    }
    await db.insert(resourceAuditLog).values({
      action: decisionAction,
      performedBy: actor,
      resourceId: item.resourceId,
      originalResourceId: item.resourceId,
      notes: reason,
      changes: { key, version, revision, action },
    });
    return {
      message: !item.resourceId
        ? "Private decision recorded. GitHub was not changed."
        : action === "approve"
          ? "Published on site. Review the README change separately."
          : action === "reject"
            ? "Rejected. The contributor can see your reason."
            : "Deferred. Still pending.",
    };
  });
}
