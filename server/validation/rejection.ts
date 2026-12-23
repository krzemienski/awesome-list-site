import { z } from "zod";

export const REJECTION_REASON_MIN_LENGTH = 10;
export const REJECTION_REASON_MESSAGE =
  `Rejection reason is required (minimum ${REJECTION_REASON_MIN_LENGTH} characters)`;

/** The one reason rule for every way of rejecting something. */
export const resourceRejectionSchema = z.object({
  reason: z.string({ error: REJECTION_REASON_MESSAGE })
    .trim().min(REJECTION_REASON_MIN_LENGTH, REJECTION_REASON_MESSAGE).max(5000),
});
