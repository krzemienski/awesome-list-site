import { clerkClient } from "@clerk/express";
import { createLogger } from "./logger";

const logger = createLogger("auth");

const PAGE_SIZE = 500; // Clerk's maximum; without a limit it returns 10.
const MAX_ROUNDS = 20;
// The page gives up after 5 s, so revokes go out in small groups, not one by one.
const AT_ONCE = 10;

async function activeSessionIds(userId: string): Promise<string[]> {
  const { data } = await clerkClient.sessions.getSessionList({ userId, status: "active", limit: PAGE_SIZE });
  return data.map((session) => session.id);
}

async function revoke(ids: string[]): Promise<number> {
  let revoked = 0;
  for (let from = 0; from < ids.length; from += AT_ONCE) {
    const results = await Promise.allSettled(
      ids.slice(from, from + AT_ONCE).map((id) => clerkClient.sessions.revokeSession(id)),
    );
    for (const result of results) {
      if (result.status === "fulfilled") revoked += 1;
      else logger.warn("A session could not be revoked", { error: String(result.reason) });
    }
  }
  return revoked;
}

/**
 * Revokes every active session of a Clerk user. Revoking shortens the list, so
 * each round reads the first page again instead of moving an offset. A session
 * that ended by itself is gone from the next read and is no failure.
 *
 * `keep` (the session that asked) is revoked last, and only when no other is
 * left: after a partial failure that person is still signed in and can retry.
 */
export async function revokeClerkSessions(
  userId: string,
  keep: string | undefined,
): Promise<{ revoked: number; stillActive: number }> {
  let revoked = 0;
  let stuck = false;
  for (let round = 0; ; round += 1) {
    const active = await activeSessionIds(userId);
    const others = active.filter((id) => id !== keep);
    if (others.length === 0) {
      if (keep && active.includes(keep)) {
        const ended = await revoke([keep]);
        return { revoked: revoked + ended, stillActive: 1 - ended };
      }
      return { revoked, stillActive: 0 };
    }
    if (stuck || round >= MAX_ROUNDS) return { revoked, stillActive: active.length };
    const ended = await revoke(others);
    revoked += ended;
    stuck = ended === 0;
  }
}
