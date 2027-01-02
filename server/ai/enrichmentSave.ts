import { and, eq, inArray, notInArray, or, sql } from "drizzle-orm";
import { enrichmentQueue, resourceAuditLog, resources, resourceTags, tags as tagTable, type InsertResource, type Resource } from "@shared/schema";
import type { EnrichmentField, FieldOutcome } from "@shared/enrichmentContract";
import { db } from "../db";
import { classifyKindForStorage } from "../lib/resourceKinds";
import { CategoryRepository } from "../repositories/CategoryRepository";
import { countSettled, lockOwnedJob } from "../repositories/EnrichmentRepository";
import { generateSlug } from "../repositories/ensureSubSubcategory";
import { transitionResourceInTransaction, withResourcePublication } from "../repositories/resourcePublication";
import type { SingleLinkCheck } from "../services/linkRemediation";
import { decodeHtmlEntities } from "../github/importHygiene";
import {
  cleanDescription, cleanTags, cleanTitle, descriptionProblem, pageWasRead, quoteProblem, titleProblem,
  type AgentAnswer,
} from "./enrichmentFields";
import { providerFromUrl } from "../lib/resourceProvider";
import { REASONS, retryRead } from "./enrichmentRecovery";
import { promoteEnrichmentSuggestions } from "./promoteEnrichmentSuggestions";
import type { UrlMetadata } from "./urlScraper";

const categoryRepo = new CategoryRepository();
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** One claimed resource with the page content read for it. */
export interface BatchItem {
  queueItemId: number;
  /** The row as read before the page was fetched; a later edit makes the save fail and retry. */
  resource: Resource;
  /** The resource's own tags, or the tag table's when it has no list. */
  tags: string[];
  /** Set when the field is empty or poor and no person wrote it. */
  wantsTitle: boolean;
  wantsDescription: boolean;
  page: UrlMetadata | null;
  linkCheck: SingleLinkCheck | null;
  evidence: string;
  corrections: number;
  saved: boolean;
  saving: boolean;
  /** Why it is still unsaved. */
  problem: string | null;
}

/** An answer the agent can fix and send again. */
export class AnswerProblem extends Error {}

/**
 * The page fields to merge over a resource's metadata. Only fields the page
 * returned are included, so a partial read never wipes media saved earlier.
 * An image and its blur placeholder move together: a changed image without a
 * new placeholder clears the old one, an unchanged image keeps it.
 */
function buildScrapedFields(page: UrlMetadata | null, existing: Record<string, unknown>): Record<string, unknown> {
  if (!page || page.error) return {};
  const fields: Record<string, unknown> = {
    urlScraped: true, urlScrapedAt: new Date().toISOString(),
    ogImage: page.ogImage, scrapedTitle: page.title, scrapedDescription: page.description,
    ogTitle: page.ogTitle, ogDescription: page.ogDescription, twitterCard: page.twitterCard, twitterImage: page.twitterImage,
    favicon: page.favicon, author: page.author, keywords: page.keywords?.length ? page.keywords : undefined,
    ogImageBlurhash: page.ogImageBlurhash,
  };
  for (const key of Object.keys(fields)) if (!fields[key]) delete fields[key];
  if (page.ogImage && !page.ogImageBlurhash && page.ogImage !== existing.ogImage) fields.ogImageBlurhash = undefined;
  return fields;
}

/**
 * Check one answer, then save every field, its receipt and its audit entry in
 * one transaction. Throws AnswerProblem when the agent should correct it.
 */
export async function applyEnrichment(jobId: number, item: BatchItem, answer: AgentAnswer, by: { agent: string; model: string }): Promise<Record<EnrichmentField, FieldOutcome>> {
  const { resource, page } = item;
  const metadata = (resource.metadata ?? {}) as Record<string, unknown>;
  const required: string[] = [];
  const optional: Partial<Record<EnrichmentField, string>> = {};

  const suggestedTags = cleanTags(answer.tags);
  if (suggestedTags.length < 3 || suggestedTags.length > 5) required.push("send 3-5 different tags");
  const category = decodeHtmlEntities(answer.category).trim();
  if (!category) required.push("category is required");

  const title = item.wantsTitle && answer.title ? cleanTitle(answer.title, resource.title) : null;
  const titleIssue = item.wantsTitle && titleProblem(title, resource, page);
  if (titleIssue) optional.title = titleIssue;
  const description = item.wantsDescription && answer.description ? cleanDescription(answer.description) : null;
  if (item.wantsDescription && pageWasRead(page)) {
    const issue = description === null ? "this resource needs a description" : descriptionProblem(description);
    if (issue) optional.description = issue;
  }
  const format = resource.resourceFormat === "unknown" && answer.resourceFormat && answer.resourceFormat !== "unknown" ? answer.resourceFormat : null;
  const formatIssue = format && quoteProblem(item.evidence, "resourceFormat", answer.formatQuote);
  if (formatIssue) optional.resourceFormat = formatIssue;
  const level = resource.skillLevel === "unknown" && answer.skillLevel && answer.skillLevel !== "unknown" ? answer.skillLevel : null;
  const levelIssue = level && quoteProblem(item.evidence, "skillLevel", answer.skillQuote);
  if (levelIssue) optional.skillLevel = levelIssue;

  const suggestedSubcategory = answer.subcategory ? decodeHtmlEntities(answer.subcategory).trim() : undefined;
  const suggestedSubSubcategory = answer.subSubcategory ? decodeHtmlEntities(answer.subSubcategory).trim() : undefined;
  const hierarchy = await promoteEnrichmentSuggestions(categoryRepo, resource,
    { category, subcategory: suggestedSubcategory, subSubcategory: suggestedSubSubcategory }, { createSubSubcategories: false });
  Object.assign(optional, await placementProblems({ ...resource, ...hierarchy }, suggestedSubcategory, suggestedSubSubcategory));

  // One chance to correct optional fields; after that they are left undetermined.
  if (required.length || (Object.keys(optional).length && item.corrections === 0)) {
    item.corrections += 1;
    throw new AnswerProblem([...required, ...Object.values(optional)].join("; "));
  }

  const updates: Partial<InsertResource> = {};
  const fields = {} as Record<EnrichmentField, FieldOutcome>;
  if (title && !optional.title && title !== resource.title) updates.title = title;
  fields.title = updates.title ? "saved" : optional.title || !resource.title.trim() ? "not_determinable" : "kept";
  // Without a readable page there is no evidence to describe it from.
  if (description && !optional.description && pageWasRead(page)) updates.description = description;
  fields.description = updates.description ? "saved" : item.wantsDescription ? "not_determinable" : "kept";
  if (format && !optional.resourceFormat) updates.resourceFormat = format;
  fields.resourceFormat = updates.resourceFormat ? "saved" : resource.resourceFormat === "unknown" ? "not_determinable" : "kept";
  if (level && !optional.skillLevel) updates.skillLevel = level;
  fields.skillLevel = updates.skillLevel ? "saved" : resource.skillLevel === "unknown" ? "not_determinable" : "kept";
  const provider = resource.provider === "unknown" ? providerFromUrl(resource.url) : null;
  if (provider) updates.provider = provider;
  fields.provider = provider ? "saved" : resource.provider === "unknown" ? "not_determinable" : "kept";

  Object.assign(updates, hierarchy);
  for (const level of ["category", "subcategory", "subSubcategory"] as const) {
    fields[level] = hierarchy[level] ? "saved" : resource[level]?.trim() ? "kept" : "not_determinable";
  }

  // An empty list on the resource is a person's choice; do not refill it.
  const keepTags = Array.isArray(metadata.tags) || item.tags.length > 0;
  const finalTags = keepTags ? item.tags : suggestedTags;
  fields.tags = keepTags ? "kept" : "saved";
  const scraped = buildScrapedFields(page, metadata);
  fields.image = scraped.ogImage ? "saved" : metadata.ogImage ? "kept" : "not_determinable";
  fields.link = item.linkCheck?.state === "unknown" ? "not_determinable" : item.linkCheck ? "saved" : metadata.linkCheck ? "kept" : "not_determinable";
  const confidence = Math.max(0.01, Math.min(1, answer.confidence / 100));
  const savedAt = new Date().toISOString();
  const suggestions = { suggestedTags, suggestedCategory: category, suggestedSubcategory, suggestedSubSubcategory, confidence };
  updates.metadata = {
    ...metadata, ...suggestions, ...scraped, tags: finalTags,
    aiEnriched: true, aiEnrichedAt: savedAt, aiModel: by.model,
    ...(item.linkCheck ? { linkCheck: item.linkCheck } : {}),
  };
  if (!resource.kind) {
    updates.kind = classifyKindForStorage({ ...resource, ...updates, description: updates.description ?? resource.description, metadata: updates.metadata });
  }
  fields.kind = resource.kind ? "kept" : "saved";

  // Retry only the database checkpoint, never the paid request. A confirmed
  // receipt with this exact timestamp means COMMIT won the disconnect race.
  await retryRead(() => withResourcePublication(async tx => {
    const [previous] = await tx.select({ status: enrichmentQueue.status, data: enrichmentQueue.aiMetadata }).from(enrichmentQueue)
      .where(and(eq(enrichmentQueue.id, item.queueItemId), eq(enrichmentQueue.jobId, jobId)));
    if (previous?.status === "completed" && previous.data?.savedAt === savedAt && previous.data.agent === by.agent) return;
    await assertUnchanged(tx, resource);
    const savedTags = await saveTags(tx, resource.id, finalTags);
    updates.metadata = { ...updates.metadata, tags: savedTags };
    await transitionResourceInTransaction(tx, resource.id, updates, undefined, { audit: false, expectedStatus: "approved" });
    const replaced: Record<string, unknown> = Object.fromEntries((["title", "description"] as const).filter(key => updates[key]).map(key => [key, resource[key]]));
    if (Array.isArray(metadata.tags) && JSON.stringify(metadata.tags) !== JSON.stringify(savedTags)) replaced.tags = metadata.tags;
    await tx.insert(resourceAuditLog).values({
      resourceId: resource.id, originalResourceId: resource.id, action: "ai_enriched",
      changes: { jobId, queueItemId: item.queueItemId, agent: by.agent, fields, aiResult: { ...answer, confidence }, updates, replaced },
      notes: `AI enrichment completed with confidence ${confidence}`,
    });
    // The run's row is locked last, so agents saving at the same time queue only
    // for these writes. A cancelled or taken-over run refuses the whole save here.
    await lockOwnedJob(tx, jobId);
    const [receipt] = await tx.update(enrichmentQueue).set({
      status: "completed", errorMessage: null, processedAt: new Date(), updatedAt: new Date(),
      aiMetadata: {
        ...suggestions, providerModel: by.model, savedAt, agent: by.agent, fields,
        sourceUrl: resource.url, sourceTitle: updates.title ?? resource.title, sourceDescription: updates.description ?? resource.description,
      },
    }).where(and(eq(enrichmentQueue.id, item.queueItemId), eq(enrichmentQueue.jobId, jobId), eq(enrichmentQueue.status, "processing")))
      .returning({ id: enrichmentQueue.id });
    if (!receipt) throw new Error(REASONS.notSaved);
    await countSettled(tx, jobId, "successful", 1);
  }, { background: true }), resource.id);
  return fields;
}

/** Refuse to write over an edit made while the page was being read, including edits that did not touch updatedAt. */
async function assertUnchanged(tx: Tx, before: Resource): Promise<void> {
  const [current] = await tx.select().from(resources).where(and(eq(resources.id, before.id),
    sql`coalesce(${resources.metadata}, '{}'::jsonb) = ${JSON.stringify(before.metadata ?? {})}::jsonb`)).for("update");
  const same = current && current.updatedAt?.getTime() === before.updatedAt?.getTime() &&
    (["url", "title", "description", "category", "subcategory", "subSubcategory", "kind", "resourceFormat", "provider", "skillLevel"] as const)
      .every(key => current[key] === before[key]);
  if (!same) throw new Error(REASONS.changed);
}

/** What to correct when a suggested level is not inside the level above it, with the names that are. */
async function placementProblems(
  placed: Pick<Resource, "category" | "subcategory" | "subSubcategory">, subcategory: string | undefined, subSubcategory: string | undefined,
): Promise<Partial<Record<EnrichmentField, string>>> {
  const missingSecond = !placed.subcategory?.trim() && subcategory;
  const missingThird = !missingSecond && placed.subcategory && !placed.subSubcategory?.trim() && subSubcategory;
  if (!missingSecond && !missingThird) return {};
  const parent = await categoryRepo.getCategoryByName(placed.category);
  if (!parent) return {};
  const choose = (name: string, inside: string, options: { name: string }[]) => options.length
    ? `"${name}" is not inside "${inside}"; send one of these names or leave it out when none fits: ${options.map(option => `"${option.name}"`).join(", ")}`
    : undefined;
  if (missingSecond) {
    const problem = choose(missingSecond, placed.category, await categoryRepo.listSubcategories(parent.id));
    return problem ? { subcategory: `subcategory ${problem}` } : {};
  }
  const second = placed.subcategory && await categoryRepo.getSubcategoryByName(placed.subcategory, parent.id);
  const problem = second && missingThird && choose(missingThird, second.name, await categoryRepo.listSubSubcategories(second.id));
  return problem ? { subSubcategory: `subSubcategory ${problem}` } : {};
}

/** Same tag apart from spacing and punctuation: "node.js" and "nodejs", but not "c" and "c++". */
const sameTag = (a: string, b: string) => {
  const letters = (name: string) => name.replace(/[^\p{L}\p{N}+#]/gu, "");
  return letters(a) === letters(b);
};

/**
 * Pages and APIs read the resource's own tag list; the tag table is a copy that
 * enrichment falls back to when a resource has no list. Make the table hold
 * exactly these names and return the list for the resource, so both match. A
 * spelling variant takes the existing tag's name.
 */
async function saveTags(tx: Tx, resourceId: number, names: string[]): Promise<string[]> {
  const unlinkOthers = (keep: number[]) => tx.delete(resourceTags).where(and(
    eq(resourceTags.resourceId, resourceId), keep.length ? notInArray(resourceTags.tagId, keep) : undefined));
  if (!names.length) {
    await unlinkOthers([]);
    return [];
  }
  const slugOf = (name: string) => generateSlug(name) || name;
  const wanted = names.map(name => name.toLowerCase());
  const known = await tx.select().from(tagTable).where(or(inArray(tagTable.name, wanted), inArray(tagTable.slug, wanted.map(slugOf))));
  const find = (name: string) => known.find(tag => tag.name === name) ?? known.find(tag => tag.slug === slugOf(name) && sameTag(tag.name, name));
  for (const name of [...wanted].sort()) {
    if (find(name)) continue;
    // Another tag can own the plain slug: "c++" has "c".
    for (const slug of [slugOf(name), name, `${name}-tag`]) {
      await tx.insert(tagTable).values({ name, slug }).onConflictDoNothing();
      const rows = await tx.select().from(tagTable).where(or(eq(tagTable.name, name), eq(tagTable.slug, slug)));
      known.push(...rows);
      if (find(name)) break;
    }
  }
  const saved = new Map<number, string>();
  names.forEach((name, index) => {
    const tag = find(wanted[index]);
    if (!tag) throw new Error(REASONS.notSaved);
    if (!saved.has(tag.id)) saved.set(tag.id, tag.name === wanted[index] ? name : tag.name);
  });
  await unlinkOthers([...saved.keys()]);
  await tx.insert(resourceTags).values([...saved.keys()].map(tagId => ({ resourceId, tagId }))).onConflictDoNothing();
  return [...saved.values()];
}
