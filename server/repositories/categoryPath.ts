import { and, eq, or, sql } from "drizzle-orm";
import type { Response } from "express";
import { categories, subcategories, subSubcategories } from "@shared/schema";
import type { db } from "../db";
import { ApiError } from "../errors/ApiError";
import { generateSlug } from "./ensureSubSubcategory";

type Level = "category" | "subcategory" | "subSubcategory";

export interface CategoryPath {
  category: string;
  subcategory: string | null;
  subSubcategory: string | null;
}

/** A resource named a category path that the category tree does not have. */
export class CategoryPathError extends ApiError {
  constructor(message: string, readonly field: Level) {
    super(400, message, { fieldErrors: { [field]: message } });
  }
}

/** Answers a refused category path; returns false for any other error. */
export function sendCategoryPathError(res: Response, error: unknown): boolean {
  if (!(error instanceof CategoryPathError)) return false;
  res.status(400).json({ error: "invalid_category", message: error.message, field: error.field, fieldErrors: { [error.field]: error.message } });
  return true;
}

/**
 * The one rule for where a resource may be filed: every level must exist in the
 * category tree under the level above it. Resources store names, so the tree's
 * own spelling is returned (a slug or another spelling of the same slug is
 * accepted) and a blank level becomes null.
 */
export async function resolveCategoryPath(
  store: Pick<typeof db, "select">,
  input: { category?: string | null; subcategory?: string | null; subSubcategory?: string | null },
): Promise<CategoryPath> {
  const category = input.category?.trim();
  const subcategory = input.subcategory?.trim();
  const subSubcategory = input.subSubcategory?.trim();

  if (!category) throw new CategoryPathError("Choose a category.", "category");
  const [top] = await store.select({ id: categories.id, name: categories.name }).from(categories)
    .where(or(eq(categories.name, category), eq(categories.slug, generateSlug(category))))
    .orderBy(sql`${categories.name} = ${category} desc`).limit(1);
  if (!top) throw new CategoryPathError(`There is no category called "${category}". Choose one from the list.`, "category");

  if (!subcategory) {
    if (subSubcategory) throw new CategoryPathError(`Choose a subcategory before "${subSubcategory}".`, "subcategory");
    return { category: top.name, subcategory: null, subSubcategory: null };
  }
  const [middle] = await store.select({ id: subcategories.id, name: subcategories.name }).from(subcategories)
    .where(and(eq(subcategories.categoryId, top.id), or(eq(subcategories.name, subcategory), eq(subcategories.slug, generateSlug(subcategory)))))
    .orderBy(sql`${subcategories.name} = ${subcategory} desc`).limit(1);
  if (!middle) throw new CategoryPathError(`"${top.name}" has no subcategory called "${subcategory}". Choose one from the list.`, "subcategory");

  if (!subSubcategory) return { category: top.name, subcategory: middle.name, subSubcategory: null };
  const [leaf] = await store.select({ name: subSubcategories.name }).from(subSubcategories)
    .where(and(eq(subSubcategories.subcategoryId, middle.id), or(eq(subSubcategories.name, subSubcategory), eq(subSubcategories.slug, generateSlug(subSubcategory)))))
    .orderBy(sql`${subSubcategories.name} = ${subSubcategory} desc`).limit(1);
  if (!leaf) throw new CategoryPathError(`"${top.name} › ${middle.name}" has no sub-subcategory called "${subSubcategory}". Choose one from the list.`, "subSubcategory");
  return { category: top.name, subcategory: middle.name, subSubcategory: leaf.name };
}

/** The deepest part of an AI-suggested path that exists. The category itself must exist. */
export async function deepestCategoryPath(store: Pick<typeof db, "select">, input: Parameters<typeof resolveCategoryPath>[1]): Promise<CategoryPath> {
  try {
    return await resolveCategoryPath(store, input);
  } catch (error) {
    if (!(error instanceof CategoryPathError) || error.field === "category") throw error;
    return deepestCategoryPath(store, {
      category: input.category,
      subcategory: error.field === "subSubcategory" ? input.subcategory : null,
    });
  }
}
