import type { Express, RequestHandler } from "express";
import { z } from "zod";
import { authorized, reviewStatus, runDueReview } from "../../jobs/contributionReviews";
import { decide, reviewQueue } from "../../github/reviewQueue";
import { ReviewConflict } from "../../github/contributions";
import { asyncHandler } from "../../middleware/asyncHandler";
import { runHeavyWork } from "../../ops/heavyWork";
import { stripInvisible } from "@shared/validation";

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
      if (!authorized(req.get("X-Review-Secret") ?? "")) return res.sendStatus(403);
      try {
        await runDueReview();
        res.sendStatus(204);
      } catch {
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
        run?.state === "failed"
          ? "Contribution review failed"
          : status.overdue
            ? "Contribution review overdue"
            : run?.items?.length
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
            ? "Review finished. Open the latest digest below."
            : "Already delivered, requested or running. Check run history. Preview queue for fresh evidence.",
        });
      } catch {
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
        res.status(error instanceof ReviewConflict ? 409 : 503).json({
          message:
            error instanceof ReviewConflict
              ? error.message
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
        res.status(error instanceof ReviewConflict ? 409 : 503).json({
          message:
            error instanceof ReviewConflict
              ? error.message
              : "Could not confirm decision. Refresh the preview and check history.",
        });
      }
    }),
  );
}
