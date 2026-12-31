import type { Express, RequestHandler } from "express";
import { z } from "zod";
import { authorized, reviewStatus, runDueReview } from "../../jobs/contributionReviews";
import { decide, reviewQueue } from "../../github/reviewQueue";
import { ReviewConflict } from "../../github/contributions";
import { ReviewPaused, sendPause } from "../../github/reviewLimits";
import { asyncHandler } from "../../middleware/asyncHandler";
import { HeavyWorkBusyError, runHeavyWork } from "../../ops/heavyWork";
import { stripInvisible } from "@shared/validation";

const BUSY = "The server is busy with another large job, such as a backup or an export.";

const decision = z
  .object({
    key: z.string().regex(/^(submission|edit|pr)-\d+$/),
    revision: z.string().length(64),
    action: z.enum(["approve", "reject", "defer"]),
    reason: z
      .string()
      .max(1000)
      .transform((v) => stripInvisible(v).trim())
      .pipe(z.string().min(10)),
  })
  .strict();
export function registerReviews(app: Express, auth: RequestHandler, admin: RequestHandler) {
  app.post(
    "/api/jobs/contribution-review",
    asyncHandler(async (req, res) => {
      try {
        if (!(await authorized(req.get("X-GitHub-Identity") ?? ""))) return res.sendStatus(403);
        await runDueReview();
        res.sendStatus(204);
      } catch (error) {
        if (error instanceof ReviewPaused) {
          res.set("Retry-After", String(error.seconds)).sendStatus(429);
          return;
        }
        res.sendStatus(503);
      }
    }),
  );
  const path = "/api/admin/contribution-review";
  app.get(
    `${path}/alert`,
    auth,
    admin,
    asyncHandler(async (_req, res) => {
      const status = await reviewStatus(true);
      const run = status.runs[0];
      const alert =
        run?.state === "paused" || run?.state === "incomplete"
          ? run.summary
          : run?.state === "failed"
          ? "Contribution review failed"
          : status.overdue
            ? "Contribution review overdue"
            : (run?.undecided ?? run?.items?.length)
              ? run.summary
              : null;
      res.set("Cache-Control", "private, no-store").json({ alert });
    }),
  );
  app.post(
    `${path}/run`,
    auth,
    admin,
    asyncHandler(async (req, res) => {
      const actor = req.dbUser?.id;
      if (!actor) return res.sendStatus(403);
      const id = z.object({ requestId: z.string().uuid() }).strict().safeParse(req.body);
      if (!id.success) return res.status(400).json({ message: "A run ID is required." });
      try {
        const ran = await runDueReview({ actor, id: id.data.requestId });
        res.json({
          message: ran
            ? "Review recorded. Check the latest status below."
            : "Already delivered, requested or running. Check run history. Preview queue for fresh evidence.",
        });
      } catch (error) {
        if (error instanceof ReviewPaused) return sendPause(res, error);
        res
          .status(503)
          .json({ message: "Review failed. Check history and retry. No decisions made." });
      }
    }),
  );
  app.get(
    path,
    auth,
    admin,
    asyncHandler(async (_req, res) => {
      res.set("Cache-Control", "private, no-store").json(await reviewStatus());
    }),
  );
  app.get(
    `${path}/preview`,
    auth,
    admin,
    asyncHandler(async (_req, res) => {
      res.set("Cache-Control", "private, no-store");
      try {
        res.json((await runHeavyWork("github-sync", () => reviewQueue())).items);
      } catch (error) {
        if (error instanceof ReviewPaused) return sendPause(res, error);
        res.status(error instanceof ReviewConflict ? 409 : 503).json({
          message:
            error instanceof ReviewConflict
              ? error.message
              : error instanceof HeavyWorkBusyError
              ? `${BUSY} Retry in a moment.`
              : "Cannot read the full queue. Check GitHub access and retry.",
        });
      }
    }),
  );
  app.post(
    path,
    auth,
    admin,
    asyncHandler(async (req, res) => {
      const actor = req.dbUser?.id;
      if (!actor) return res.sendStatus(403);
      const input = decision.safeParse(req.body);
      if (!input.success)
        return res
          .status(400)
          .json({ message: "Select a current item and provide 10–1000 visible characters." });
      try {
        res.json(await runHeavyWork("github-sync", () => decide(input.data, actor)));
      } catch (error) {
        if (error instanceof ReviewPaused) return sendPause(res, error);
        res.status(error instanceof ReviewConflict ? 409 : 503).json({
          message:
            error instanceof ReviewConflict
              ? error.message
              : error instanceof HeavyWorkBusyError
              ? `${BUSY} Nothing was decided. Retry in a moment.`
              : "Could not confirm decision. Refresh the preview and check history.",
        });
      }
    }),
  );
}
