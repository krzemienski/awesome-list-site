/**
 * DOMAIN ROUTER: consent-banner outcome counter
 *
 *   POST /api/telemetry/consent   public, rate limited, 204. Body is exactly
 *                                 { outcome, template, viewport_class }.
 *   GET  /api/admin/consent?days=28   daily totals by outcome x viewport x template
 *
 * Counts only, in `consent_hourly`: no IP, user agent, cookie, id or path is
 * stored, and the endpoint sets no cookie. Not Amplitude: this counter sees
 * every visitor, whatever they chose. Days are UTC.
 */
import type { Express, RequestHandler } from "express";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { CONSENT_OUTCOMES, VIEWPORT_CLASSES } from "@shared/consent-telemetry";
import { DOC_TEMPLATES } from "@shared/doc-template";
import { db } from "../../db";
import { asyncHandler } from "../../middleware/asyncHandler";
import { recordConsentOutcome } from "../../ops/consentTelemetry";
import { clientClass } from "../../ops/operationalTelemetry";
import { TRAFFIC_RETENTION_DAYS } from "../../ops/trafficFlush";

interface ConsentTelemetryContext {
  publicWriteLimiter: RequestHandler;
  isAuthenticated: RequestHandler;
  isAdmin: RequestHandler;
}

/** Body of `POST /api/telemetry/consent`: three enums and nothing else. */
const consentBeaconSchema = z.object({
  outcome: z.enum(CONSENT_OUTCOMES),
  template: z.enum(DOC_TEMPLATES),
  viewport_class: z.enum(VIEWPORT_CLASSES),
}).strict();

const querySchema = z.object({
  days: z.coerce.number().int().min(1).max(TRAFFIC_RETENTION_DAYS).default(28),
});

export function registerConsentTelemetryRoutes(app: Express, ctx: ConsentTelemetryContext): void {
  app.post("/api/telemetry/consent", ctx.publicWriteLimiter, (req, res) => {
    const parsed = consentBeaconSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: "Invalid payload" });
      return;
    }
    // Crawlers that run scripts show the banner and never answer; only people count.
    if (clientClass(req.get("user-agent"), req.get("x-audit-run")) !== "human") {
      res.status(204).end();
      return;
    }
    const { template, outcome, viewport_class } = parsed.data;
    recordConsentOutcome(template, outcome, viewport_class);
    res.status(204).end();
  });

  app.get("/api/admin/consent", ctx.isAuthenticated, ctx.isAdmin, asyncHandler(async (req, res) => {
    const parsed = querySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ message: `days must be an integer from 1 to ${TRAFFIC_RETENTION_DAYS}` });
      return;
    }
    const { days } = parsed.data;
    const rows = await db.execute(sql`
      SELECT to_char(date_trunc('day', hour AT TIME ZONE 'UTC'), 'YYYY-MM-DD') AS day,
             outcome, viewport_class AS "viewportClass", template, sum(count)::int AS count
      FROM consent_hourly WHERE hour >= now() - ${`${days} days`}::interval
      GROUP BY 1, outcome, viewport_class, template
      ORDER BY 1, outcome, viewport_class, template`);
    res.setHeader("Cache-Control", "private, no-store");
    res.json({ days, rows: rows.rows });
  }));
}
