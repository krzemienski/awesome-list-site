import type { Request, Response, NextFunction } from "express";
import { ADMIN_CHANGE_FAILED } from "@shared/auditActions";
import type { AuditRepository } from "../repositories/AuditRepository";
import { createLogger } from "../lib/logger";

const logger = createLogger("admin-audit");

type Json = Record<string, any>;
interface AuditEntry {
  action: string;
  /** Plain-language result shown in the audit screen. */
  notes: string;
  resourceId?: number;
  /** Named fields only. Never a request body: those can carry tokens. */
  changes?: Json;
}

interface AuditedRoute {
  method: string;
  path: RegExp;
  entry: (match: string[], body: Json, response: Json) => AuditEntry | null;
}

const text = (value: unknown, max = 200): string | undefined =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined;
const item = (type: string, id: string | number, label?: string) => ({ target: { type, id, label: label ?? `${type} #${id}` } });

/**
 * Admin changes that no repository records inside its own transaction. Changes
 * to resources, edits, categories, users and journeys already write their own
 * row there, so they are deliberately absent.
 */
const ROUTES: AuditedRoute[] = [
  { method: "POST", path: /^\/api\/enrichment\/start$/, entry: (_m, body, res) => ({
    action: "enrichment.started", notes: `Started enrichment run #${res.jobId}.`,
    changes: { ...item("Enrichment run", res.jobId), scope: body.scope, budgetUsd: body.budgetUsd },
  }) },
  { method: "POST", path: /^\/api\/enrichment\/jobs\/(\d+)\/resume$/, entry: ([id], body, res) => ({
    action: "enrichment.resumed", notes: `Continued enrichment run #${id} as run #${res.jobId}.`,
    changes: { ...item("Enrichment run", res.jobId), resumedFrom: Number(id), budgetUsd: body.budgetUsd },
  }) },
  { method: "DELETE", path: /^\/api\/enrichment\/jobs\/(\d+)$/, entry: ([id]) => ({
    action: "enrichment.cancelled", notes: `Cancelled enrichment run #${id}.`, changes: item("Enrichment run", id),
  }) },
  { method: "DELETE", path: /^\/api\/researcher\/jobs\/(\d+)$/, entry: ([id]) => ({
    action: "research.cancelled", notes: `Cancelled research run #${id}.`, changes: item("Research run", id),
  }) },
  { method: "POST", path: /^\/api\/researcher\/discoveries\/approve-all$/, entry: (_m, body, res) => ({
    action: "discovery.approved_all",
    notes: `Approved ${res.approved ?? 0} research finds${body.jobId ? ` from run #${body.jobId}` : ""}${res.failed?.length ? `; ${res.failed.length} could not be approved` : ""}.`,
    changes: { ...item("Research finds", body.jobId ?? "listed", body.jobId ? `Finds from run #${body.jobId}` : "Listed finds"), ids: body.ids as unknown, approved: res.approved, duplicates: res.skippedDuplicates, failed: res.failed?.length },
  }) },
  { method: "POST", path: /^\/api\/researcher\/discoveries\/(\d+)\/reject$/, entry: ([id], body, res) => ({
    action: "discovery.rejected", notes: `Rejected “${text(res.discovery?.title) ?? `find #${id}`}”: ${text(body.reason, 500)}`,
    changes: item("Research find", id, text(res.discovery?.title)),
  }) },
  { method: "POST", path: /^\/api\/researcher\/discoveries\/(\d+)\/approve$/, entry: ([id], _b, res) => ({
    action: "discovery.approved", notes: `Approved “${text(res.discovery?.title) ?? `find #${id}`}” and published it.`,
    resourceId: res.discovery?.createdResourceId ?? undefined, changes: item("Research find", id, text(res.discovery?.title)),
  }) },
  { method: "POST", path: /^\/api\/admin\/(?:link-health\/run|check-links)$/, entry: (_m, _b, res) => ({
    action: "link_check.started", notes: `Started link check #${res.job?.id}.`, changes: item("Link check", res.job?.id),
  }) },
  { method: "DELETE", path: /^\/api\/admin\/link-health\/jobs\/(\d+)$/, entry: ([id], _b, res) => ({
    action: "link_check.cancelled", notes: `Cancelled link check #${id} after ${res.job?.checkedLinks ?? 0} links.`, changes: item("Link check", id),
  }) },
  { method: "PATCH", path: /^\/api\/admin\/link-reports\/(\d+)\/[^/]+$/, entry: ([id], body) => ({
    action: `link_report.${body.status}`, resourceId: Number(id),
    notes: body.status === "resolved" ? "Marked a visitor's broken-link report as fixed." : "Dismissed a visitor's broken-link report.",
  }) },
  { method: "POST", path: /^\/api\/github\/configure$/, entry: (_m, body) => ({
    action: "github.configured", notes: `Connected the catalog to ${text(body.repositoryUrl)}.`,
    changes: item("Repository", text(body.repositoryUrl) ?? "", text(body.repositoryUrl)),
  }) },
  { method: "POST", path: /^\/api\/github\/import$/, entry: (_m, body, res) => ({
    action: "github.import_started", notes: `Started import #${res.queueId} from ${text(body.repositoryUrl)}.`,
    changes: item("Repository", res.queueId, text(body.repositoryUrl)),
  }) },
  { method: "POST", path: /^\/api\/admin\/import-github$/, entry: (_m, body, res) => (res.dryRun ? null : {
    action: "github.imported", notes: text(res.message, 500) ?? "Imported from GitHub.",
    changes: { ...item("Repository", "", text(body.repoUrl)), imported: res.imported, updated: res.updated, skipped: res.skipped },
  }) },
  { method: "POST", path: /^\/api\/github\/process-queue$/, entry: () => ({
    action: "github.queue_processed", notes: "Ran the waiting GitHub sync jobs.", changes: item("GitHub queue", "", "GitHub queue"),
  }) },
  { method: "POST", path: /^\/api\/admin\/seed-database$/, entry: (_m, body, res) => ({
    action: "database.seeded", notes: `${body.clearExisting ? "Cleared and re-seeded" : "Seeded"} the catalog: ${res.counts?.resourcesInserted ?? 0} resources added.`,
    changes: { ...item("Catalog", "", "Catalog"), counts: res.counts },
  }) },
  { method: "POST", path: /^\/api\/admin\/users\/([^/]+)\/link-clerk$/, entry: ([id], _b, res) => (res.changed === false ? null : {
    action: "user.sign_in_linked", notes: "Linked an existing sign-in to this user.", changes: { target: { type: "user", id } },
  }) },
];

const ADMIN_PATH = /^\/api\/(?:admin|researcher|enrichment|github|claude)\//;
const WRITES = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** What the failed request was about, for example "discoveries #87: approve". */
function attempted(method: string, path: string): string {
  const parts = path.replace(/^\/api\/(?:admin\/|researcher\/)?/, "").split("/");
  if (path === "/api/claude/analyze") return "AI link analysis";
  const words = parts.filter((part) => /^[a-z-]+$/.test(part)).map((part) => part.replace(/-/g, " "));
  const id = parts.find((part) => /^\d+$/.test(part));
  const fallback = { DELETE: "delete or cancel", POST: "submit" }[method] ?? "change";
  const step = words.length > 1 ? words.pop() : fallback;
  return `${words.join(" ") || "request"}${id ? ` #${id}` : ""}: ${method === "DELETE" ? fallback : step}`;
}

/**
 * Records each admin change once its response is sent: who, when, which item
 * and what happened in plain language. A refused or failed change is recorded
 * with the reason the admin was shown.
 */
export function adminAudit(auditRepo: AuditRepository) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const path = req.originalUrl.split("?")[0].replace(/\/$/, "");
    if (!WRITES.has(req.method) || !ADMIN_PATH.test(path)) return next();
    let response: Json = {};
    const json = res.json.bind(res);
    res.json = (payload: unknown) => {
      if (payload && typeof payload === "object") response = payload as Json;
      return json(payload);
    };
    res.on("finish", () => {
      const actor = (req as Request & { dbUser?: { id: string; role?: string | null } }).dbUser;
      if (actor?.role !== "admin") return;
      const record = (): AuditEntry | null => {
        if (res.statusCode >= 400) {
          const what = attempted(req.method, path);
          return {
            action: ADMIN_CHANGE_FAILED,
            notes: text(response.message, 500) ?? `The server answered ${res.statusCode}.`,
            changes: { ...item("Request", "", what), status: res.statusCode },
          };
        }
        for (const route of ROUTES) {
          const match = route.method === req.method ? route.path.exec(path) : null;
          if (match) return route.entry(match.slice(1), (req.body ?? {}) as Json, response);
        }
        return null;
      };
      void (async () => {
        const entry = record();
        if (entry) await auditRepo.logResourceAudit(entry.resourceId ?? null, entry.action, actor.id, entry.changes, entry.notes);
      })().catch((error) => logger.error("Failed to record an admin change:", error));
    });
    next();
  };
}
