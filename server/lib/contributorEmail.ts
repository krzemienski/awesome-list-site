import { and, eq, ne, sql } from "drizzle-orm";
import { resourceAuditLog, users, type User } from "@shared/schema";
import { db } from "../db";
import { isUniqueViolation } from "../errors/pgErrors";
import { verifiedContributorAddress } from "./clerkAccountLink";
import { createLogger } from "./logger";

const logger = createLogger("contributor-email");

// Stores the address, unless another account has it. The audit row and the log
// line never carry an address.
async function adoptEmail(userId: string, email: string): Promise<boolean> {
  try {
    return await db.transaction(async (tx) => {
      const [owner] = await tx.select({ id: users.id }).from(users)
        .where(and(sql`lower(${users.email}) = ${email.toLowerCase()}`, ne(users.id, userId)))
        .limit(1);
      if (owner) return false;
      await tx.update(users).set({ email, updatedAt: new Date() }).where(eq(users.id, userId));
      await tx.insert(resourceAuditLog).values({
        resourceId: null,
        originalResourceId: null,
        action: "auth.email_updated",
        performedBy: userId,
        changes: { source: "clerk-verified-primary" },
      });
      return true;
    });
  } catch (error) {
    if (isUniqueViolation(error)) return false;
    throw error;
  }
}

/**
 * The address a member may contribute under, or null to refuse.
 *
 * The weekly limit counts by users.email, for this request and for the member's
 * earlier rows. So a member who passes on Clerk's verified primary, not on the
 * saved address, has the primary saved first. Nobody is then counted under an
 * address they have not confirmed.
 */
export async function contributorEmail(user: User, clerkUserId: string): Promise<string | null> {
  const address = await verifiedContributorAddress(clerkUserId, user.email);
  if (!address || address === user.email) return address;
  if (await adoptEmail(user.id, address)) return address;
  logger.warn("A contributor's confirmed primary email belongs to another account", { user: user.id });
  return null;
}
