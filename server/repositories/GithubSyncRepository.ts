/**
 * ============================================================================
 * GITHUB SYNC REPOSITORY - GitHub Sync Data Access Layer
 * ============================================================================
 *
 * This module provides the data access layer for GitHub sync operations.
 * It encapsulates all database queries related to GitHub import/export sync.
 *
 * KEY OPERATIONS:
 * - Queue Management: Add, retrieve, and update sync queue items
 * - History Tracking: Save and retrieve sync history records
 * - Status Updates: Track sync operation status (pending/processing/completed/failed)
 *
 * DESIGN NOTES:
 * - Queue items represent pending import/export operations
 * - History items provide audit trail of completed syncs
 * - Supports both import (GitHub → Database) and export (Database → GitHub)
 * ============================================================================
 */

import {
  githubSyncQueue,
  githubSyncHistory,
  type GithubSyncQueue,
  type InsertGithubSyncQueue,
  type GithubSyncHistory,
  type InsertGithubSyncHistory,
} from "@shared/schema";
import { db } from "../db";
import { eq, and, desc, asc, sql } from "drizzle-orm";

// Postgres refuses NUL in any text and a lone surrogate in jsonb, and one such
// character fails the whole status write. Queued imports quote a foreign README.
const storable = (text: string) => text.replaceAll("\0", "").toWellFormed();
const storableJson = <T,>(value: T): T =>
  JSON.parse(JSON.stringify(value, (_key, item: unknown) => (typeof item === "string" ? storable(item) : item))) as T;

/**
 * Repository class for GitHub sync-related database operations
 */
export class GithubSyncRepository {
  /**
   * Add an item to the GitHub sync queue
   * @param item - Sync queue item data (repository URL, direction, metadata)
   * @returns The created queue item with ID
   */
  async addToGithubSyncQueue(item: InsertGithubSyncQueue): Promise<GithubSyncQueue> {
    const [queueItem] = await db.insert(githubSyncQueue).values(storableJson(item) as any).returning();
    return queueItem;
  }

  /**
   * Get sync queue items, optionally filtered by status
   * @param status - Optional status filter ('pending', 'processing', 'completed', 'failed')
   * @returns Array of queue items ordered by creation time
   */
  async getGithubSyncQueue(status?: string): Promise<GithubSyncQueue[]> {
    let query = db.select().from(githubSyncQueue);

    if (status) {
      query = query.where(eq(githubSyncQueue.status, status)) as any;
    }

    return await query.orderBy(asc(githubSyncQueue.createdAt));
  }

  /**
   * Update the status of a sync queue item
   * @param id - Queue item ID
   * @param status - New status ('pending', 'processing', 'completed', 'failed')
   * @param errorMessage - Optional error message if status is 'failed'
   * @param branch - Branch the sync actually read from / wrote to, once known
   *
   * Marking a row 'processing' stamps metadata.processingStartedAt and
   * metadata.heartbeatAt (merged into the stored metadata). The orphan sweep
   * reads them to tell a sync a sibling instance is still running from one whose
   * worker died; the terminal write replaces metadata as before.
   */
  async updateGithubSyncStatus(id: number, status: string, errorMessage?: string, metadata?: Record<string, any>, branch?: string): Promise<void> {
    const startedAt = new Date().toISOString();
    await db
      .update(githubSyncQueue)
      .set({
        status,
        errorMessage: errorMessage === undefined ? undefined : storable(errorMessage),
        ...(status === 'processing'
          ? {
              metadata: sql`(CASE WHEN jsonb_typeof(${githubSyncQueue.metadata}) = 'object' THEN ${githubSyncQueue.metadata} ELSE '{}'::jsonb END) || ${JSON.stringify({
                ...metadata,
                processingStartedAt: startedAt,
                heartbeatAt: startedAt,
              })}::jsonb`,
            }
          : metadata !== undefined ? { metadata: storableJson(metadata) } : {}),
        ...(branch !== undefined ? { branch } : {}),
        processedAt: status === 'completed' || status === 'failed' ? new Date() : null
      })
      .where(eq(githubSyncQueue.id, id));
  }

  /**
   * Refresh metadata.heartbeatAt on a row that is still 'processing', so a
   * sibling instance's boot sweep sees it as alive. Called at a sync's own
   * progress points; a row that already finished is left untouched.
   */
  async recordGithubSyncHeartbeat(id: number): Promise<void> {
    await db
      .update(githubSyncQueue)
      .set({
        metadata: sql`(CASE WHEN jsonb_typeof(${githubSyncQueue.metadata}) = 'object' THEN ${githubSyncQueue.metadata} ELSE '{}'::jsonb END) || ${JSON.stringify({ heartbeatAt: new Date().toISOString() })}::jsonb`,
      })
      .where(and(eq(githubSyncQueue.id, id), eq(githubSyncQueue.status, 'processing')));
  }

  /**
   * Get the last sync history record for a repository and direction
   * @param repositoryUrl - GitHub repository URL
   * @param direction - Sync direction ('import' or 'export')
   * @returns Most recent sync history or undefined if none found
   */
  async getLastSyncHistory(repositoryUrl: string, direction: 'export' | 'import'): Promise<GithubSyncHistory | undefined> {
    const results = await db
      .select()
      .from(githubSyncHistory)
      .where(
        and(
          eq(githubSyncHistory.repositoryUrl, repositoryUrl),
          eq(githubSyncHistory.direction, direction)
        )
      )
      .orderBy(desc(githubSyncHistory.createdAt))
      .limit(1);

    return results[0];
  }

  /**
   * Save a sync history record
   * @param item - Sync history data (repository URL, direction, status, metadata)
   * @returns The created history item with ID
   */
  async saveSyncHistory(item: InsertGithubSyncHistory): Promise<GithubSyncHistory> {
    const [historyItem] = await db.insert(githubSyncHistory).values(storableJson(item)).returning();
    return historyItem;
  }

  /**
   * Get sync history, optionally filtered by repository URL
   * @param repositoryUrl - Optional repository URL filter
   * @param limit - Maximum number of records to return (default: 20)
   * @returns Array of sync history records ordered by creation time (newest first)
   */
  async getSyncHistory(repositoryUrl?: string, limit: number = 20): Promise<GithubSyncHistory[]> {
    let query = db.select().from(githubSyncHistory);

    if (repositoryUrl) {
      query = query.where(eq(githubSyncHistory.repositoryUrl, repositoryUrl)) as any;
    }

    return await query
      .orderBy(desc(githubSyncHistory.createdAt))
      .limit(limit);
  }

  /**
   * Recent history rows WITHOUT the (large) snapshot column — enough to tell
   * whether a queue job's commit actually landed on GitHub.
   */
  async getRecentCommitSummaries(limit: number = 50): Promise<Array<Pick<GithubSyncHistory, 'id' | 'repositoryUrl' | 'direction' | 'commitSha' | 'commitUrl' | 'metadata' | 'createdAt'>>> {
    return await db
      .select({
        id: githubSyncHistory.id,
        repositoryUrl: githubSyncHistory.repositoryUrl,
        direction: githubSyncHistory.direction,
        commitSha: githubSyncHistory.commitSha,
        commitUrl: githubSyncHistory.commitUrl,
        metadata: githubSyncHistory.metadata,
        createdAt: githubSyncHistory.createdAt,
      })
      .from(githubSyncHistory)
      .orderBy(desc(githubSyncHistory.createdAt))
      .limit(limit);
  }
}
