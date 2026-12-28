/**
 * ============================================================================
 * CATEGORY REPOSITORY - Category Hierarchy Data Access Layer
 * ============================================================================
 *
 * This module provides the data access layer for category hierarchy operations.
 * It encapsulates all database queries related to the 3-level category hierarchy:
 * category → subcategory → sub-subcategory.
 *
 * KEY OPERATIONS:
 * - Categories: CRUD operations for top-level categories
 * - Subcategories: CRUD operations for second-level categories
 * - Sub-subcategories: CRUD operations for third-level categories
 * - Resource Counting: Get resource counts at each hierarchy level
 *
 * DESIGN NOTES:
 * - Enforces referential integrity (can't delete categories with resources)
 * - Validates slug uniqueness at each hierarchy level
 * - Uses Drizzle ORM for type-safe database operations
 * - Supports hierarchical queries and filtering
 * ============================================================================
 */

import {
  categories,
  subcategories,
  subSubcategories,
  resources,
  learningJourneys,
  type Category,
  type InsertCategory,
  type Subcategory,
  type InsertSubcategory,
  type SubSubcategory,
  type InsertSubSubcategory,
} from "@shared/schema";
import { db } from "../db";
import { eq, and, or, ne, sql, asc } from "drizzle-orm";
import { invalidatePublicCache } from "../cache/publicCache";
import { ConflictError } from "../middleware/errors";

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * Repository class for category hierarchy database operations
 */
export class CategoryRepository {
  // =========================================================================
  // CATEGORY OPERATIONS
  // =========================================================================

  /**
   * List all categories
   * @returns Array of all categories ordered by name
   */
  async listCategories(): Promise<Category[]> {
    return await db.select().from(categories).orderBy(asc(categories.name));
  }

  /**
   * Get a category by its ID
   * @param id - Category ID
   * @returns Category object or undefined if not found
   */
  async getCategory(id: number): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category;
  }

  /**
   * Get a category by its name
   * @param name - Category name
   * @returns Category object or undefined if not found
   */
  async getCategoryByName(name: string): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.name, name));
    return category;
  }

  /**
   * Get a category by its slug
   * @param slug - Category slug (URL-safe identifier)
   * @returns Category object or undefined if not found
   */
  async getCategoryBySlug(slug: string): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.slug, slug));
    return category;
  }

  /**
   * Create a new category
   * @param category - Category data to insert
   * @returns The created category
   * @throws Error if slug already exists
   */
  async createCategory(category: InsertCategory): Promise<Category> {
    // Check for slug uniqueness
    const [existing] = await db
      .select()
      .from(categories)
      .where(or(eq(categories.slug, category.slug), sql`lower(${categories.name}) = lower(${category.name})`));

    if (existing) {
      throw new ConflictError('Category name or slug already exists; choose a unique name and slug');
    }

    const [newCategory] = await db.insert(categories).values(category).returning();
    invalidatePublicCache('category-mutation');
    return newCategory;
  }

  /**
   * Update an existing category
   * @param id - Category ID to update
   * @param category - Partial category data to update
   * @returns Updated category object
   */
  async updateCategory(id: number, category: Partial<InsertCategory>): Promise<Category> {
    const updatedCategory = await db.transaction(async tx => {
      const [existing] = await tx.select().from(categories).where(eq(categories.id, id)).for('update');
      if (!existing) throw new Error('Category not found');
      const [duplicate] = await tx.select().from(categories).where(and(ne(categories.id, id), or(
        eq(categories.slug, category.slug ?? existing.slug),
        sql`lower(${categories.name}) = lower(${category.name ?? existing.name})`,
      )));
      if (duplicate) throw new ConflictError('Category name or slug already exists; choose a unique name and slug');
      const [updated] = await tx.update(categories).set({ ...category, updatedAt: new Date() })
        .where(eq(categories.id, id)).returning();
      if (updated.name !== existing.name) {
        await tx.update(resources).set({ category: updated.name, updatedAt: new Date() })
          .where(eq(resources.category, existing.name));
        await tx.update(learningJourneys).set({ category: updated.name })
          .where(eq(learningJourneys.category, existing.name));
      }
      return updated;
    });
    if (updatedCategory) invalidatePublicCache('category-mutation');
    return updatedCategory;
  }

  /**
   * Delete a category
   * @param id - Category ID to delete
   * @throws ConflictError if category has resources or subcategories
   */
  async deleteCategory(id: number): Promise<void> {
    // Check if category has any resources
    const category = await this.getCategory(id);
    if (!category) {
      throw new Error('Category not found');
    }

    const resourceCount = await this.getCategoryResourceCount(category.name);
    if (resourceCount > 0) {
      throw new ConflictError(`Cannot delete category "${category.name}" because it still holds ${plural(resourceCount, "resource", "resources")}, counting pending and rejected ones.`);
    }

    // Check if category has any subcategories
    const subcategoryList = await this.listSubcategories(id);
    if (subcategoryList.length > 0) {
      throw new ConflictError(
        `Cannot delete category "${category.name}" because it still has ${plural(subcategoryList.length, "subcategory", "subcategories")}. Delete or move ${subcategoryList.length === 1 ? "it" : "them"} first.`,
      );
    }

    await db.delete(categories).where(eq(categories.id, id));
    invalidatePublicCache('category-mutation');
  }

  /**
   * Get the count of resources in a category
   * @param categoryName - Name of the category
   * @returns Number of resources in the category
   */
  async getCategoryResourceCount(categoryName: string): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(resources)
      .where(eq(resources.category, categoryName));
    return result?.count ?? 0;
  }

  /**
   * Get approved-resource counts for every category in one query.
   * @returns Map of category name -> approved resource count
   */
  async getResourceCountsByCategory(): Promise<Record<string, number>> {
    const rows = await db
      .select({
        category: resources.category,
        count: sql<number>`count(*)::int`,
      })
      .from(resources)
      .where(eq(resources.status, "approved"))
      .groupBy(resources.category);

    const counts: Record<string, number> = {};
    for (const row of rows) {
      if (row.category) counts[row.category] = row.count;
    }
    return counts;
  }

  /**
   * Get the number of subcategories under every category in one query.
   * @returns Map of category ID -> subcategory count
   */
  async getSubcategoryCountsByCategory(): Promise<Record<number, number>> {
    const rows = await db
      .select({ categoryId: subcategories.categoryId, count: sql<number>`count(*)::int` })
      .from(subcategories)
      .groupBy(subcategories.categoryId);

    const counts: Record<number, number> = {};
    for (const row of rows) {
      if (row.categoryId != null) counts[row.categoryId] = row.count;
    }
    return counts;
  }

  // =========================================================================
  // SUBCATEGORY OPERATIONS
  // =========================================================================

  /**
   * List subcategories, optionally filtered by category
   * @param categoryId - Optional category ID to filter by
   * @returns Array of subcategories ordered by name
   */
  async listSubcategories(categoryId?: number): Promise<Subcategory[]> {
    let query = db.select().from(subcategories);

    if (categoryId) {
      query = query.where(eq(subcategories.categoryId, categoryId)) as any;
    }

    return await query.orderBy(asc(subcategories.name));
  }

  /**
   * Get a subcategory by its ID
   * @param id - Subcategory ID
   * @returns Subcategory object or undefined if not found
   */
  async getSubcategory(id: number): Promise<Subcategory | undefined> {
    const [subcategory] = await db.select().from(subcategories).where(eq(subcategories.id, id));
    return subcategory;
  }

  /**
   * Get a subcategory by name and category
   * @param name - Subcategory name
   * @param categoryId - Parent category ID
   * @returns Subcategory object or undefined if not found
   */
  async getSubcategoryByName(name: string, categoryId: number): Promise<Subcategory | undefined> {
    const [subcategory] = await db
      .select()
      .from(subcategories)
      .where(and(eq(subcategories.name, name), eq(subcategories.categoryId, categoryId)));
    return subcategory;
  }

  /**
   * Get a subcategory by its slug within a category.
   * Subcategory slugs are unique only per category, so the parent category id is
   * required to disambiguate.
   * @param slug - Subcategory slug (URL-safe identifier)
   * @param categoryId - Parent category ID
   * @returns Subcategory object or undefined if not found
   */
  async getSubcategoryBySlug(slug: string, categoryId: number): Promise<Subcategory | undefined> {
    const [subcategory] = await db
      .select()
      .from(subcategories)
      .where(and(eq(subcategories.slug, slug), eq(subcategories.categoryId, categoryId)));
    return subcategory;
  }

  /**
   * Get a subcategory by its slug WITHOUT a parent category (NEW-008). Slugs are
   * unique per category, so this returns the first global match — enough to
   * resolve `?subcategory=<slug>` filters that omit the category param. If the
   * same slug exists under multiple parents, the first row wins (best-effort).
   * @param slug - Subcategory slug (URL-safe identifier)
   * @returns Subcategory object or undefined if not found
   */
  async getSubcategoryBySlugGlobal(slug: string): Promise<Subcategory | undefined> {
    const [subcategory] = await db
      .select()
      .from(subcategories)
      .where(eq(subcategories.slug, slug))
      .limit(1);
    return subcategory;
  }

  /**
   * Create a new subcategory
   * @param subcategory - Subcategory data to insert
   * @returns The created subcategory
   * @throws Error if slug already exists in the same category
   */
  async createSubcategory(subcategory: InsertSubcategory): Promise<Subcategory> {
    // Check for slug uniqueness within the same category
    if (subcategory.categoryId) {
      const [existing] = await db
        .select()
        .from(subcategories)
        .where(
          and(
            eq(subcategories.slug, subcategory.slug),
            eq(subcategories.categoryId, subcategory.categoryId)
          )
        );

      if (existing) {
        throw new ConflictError(`Subcategory with slug "${subcategory.slug}" already exists in this category`);
      }
    }

    const [newSubcategory] = await db.transaction(async (tx) => {
      const created = await tx.insert(subcategories).values(subcategory).returning();
      if (subcategory.categoryId != null) {
        await tx
          .update(categories)
          .set({ updatedAt: new Date() })
          .where(eq(categories.id, subcategory.categoryId));
      }
      return created;
    });
    invalidatePublicCache('category-mutation');
    return newSubcategory;
  }

  /**
   * Update an existing subcategory
   * @param id - Subcategory ID to update
   * @param subcategory - Partial subcategory data to update
   * @returns Updated subcategory object
   */
  async updateSubcategory(id: number, subcategory: Partial<InsertSubcategory>): Promise<Subcategory> {
    const [updatedSubcategory] = await db.transaction(async (tx) => {
      const [existing] = await tx.select().from(subcategories).where(eq(subcategories.id, id)).for('update');
      if (!existing) throw new Error('Subcategory not found');
      const parentId = subcategory.categoryId ?? existing.categoryId;
      if (parentId == null) throw new Error('Category ID is required');
      const [duplicate] = await tx.select().from(subcategories).where(and(
        ne(subcategories.id, id), eq(subcategories.categoryId, parentId),
        or(eq(subcategories.slug, subcategory.slug ?? existing.slug),
          sql`lower(${subcategories.name}) = lower(${subcategory.name ?? existing.name})`),
      ));
      if (duplicate) throw new ConflictError('Subcategory name or slug already exists in this category');
      const [oldParent] = existing.categoryId == null ? [] : await tx.select().from(categories).where(eq(categories.id, existing.categoryId));
      const [newParent] = await tx.select().from(categories).where(eq(categories.id, parentId));
      if (!newParent) throw new Error('Parent category not found');
      const updated = await tx
        .update(subcategories)
        .set({ ...subcategory, updatedAt: new Date() })
        .where(eq(subcategories.id, id))
        .returning();
      if (oldParent && (existing.name !== updated[0].name || existing.categoryId !== parentId)) {
        await tx.update(resources).set({
          category: newParent.name, subcategory: updated[0].name, updatedAt: new Date(),
        }).where(and(eq(resources.category, oldParent.name), eq(resources.subcategory, existing.name)));
      }
      const parentIds = new Set(
        [existing?.categoryId, updated[0]?.categoryId].filter(
          (parentId): parentId is number => parentId != null,
        ),
      );
      for (const parentId of parentIds) {
        await tx
          .update(categories)
          .set({ updatedAt: new Date() })
          .where(eq(categories.id, parentId));
      }
      return updated;
    });
    if (updatedSubcategory) invalidatePublicCache('category-mutation');
    return updatedSubcategory;
  }

  /**
   * Delete a subcategory
   * @param id - Subcategory ID to delete
   * @throws Error if subcategory has resources or sub-subcategories
   */
  async deleteSubcategory(id: number): Promise<void> {
    // Check if subcategory has any resources
    const subcategory = await this.getSubcategory(id);
    if (!subcategory) {
      throw new Error('Subcategory not found');
    }

    const resourceCount = await this.getSubcategoryResourceCount(subcategory.name);
    if (resourceCount > 0) {
      throw new ConflictError(`Cannot delete subcategory "${subcategory.name}" because its name is used by ${plural(resourceCount, "resource", "resources")}, counting pending and rejected ones and any under another parent.`);
    }

    // Check if subcategory has any sub-subcategories
    const subSubcategoryList = await this.listSubSubcategories(id);
    if (subSubcategoryList.length > 0) {
      throw new ConflictError(
        `Cannot delete subcategory "${subcategory.name}" because it still has ${plural(subSubcategoryList.length, "sub-subcategory", "sub-subcategories")}. Delete or move ${subSubcategoryList.length === 1 ? "it" : "them"} first.`,
      );
    }

    await db.transaction(async (tx) => {
      await tx.delete(subcategories).where(eq(subcategories.id, id));
      if (subcategory.categoryId != null) {
        await tx
          .update(categories)
          .set({ updatedAt: new Date() })
          .where(eq(categories.id, subcategory.categoryId));
      }
    });
    invalidatePublicCache('category-mutation');
  }

  /**
   * Get the count of resources in a subcategory
   * @param subcategoryName - Name of the subcategory
   * @returns Number of resources in the subcategory
   */
  async getSubcategoryResourceCount(subcategoryName: string): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(resources)
      .where(eq(resources.subcategory, subcategoryName));
    return result?.count ?? 0;
  }

  /**
   * Admin display counts: approved only, like getResourceCountsByCategory, and
   * scoped to the complete chain. Deletion guards count every status, by name.
   */
  async getScopedSubcategoryResourceCounts(): Promise<Record<number, number>> {
    const rows = await db.select({
      id: subcategories.id,
      count: sql<number>`count(${resources.id})::int`,
    }).from(subcategories)
      .innerJoin(categories, eq(categories.id, subcategories.categoryId))
      .leftJoin(resources, and(
        eq(resources.category, categories.name),
        eq(resources.subcategory, subcategories.name),
        eq(resources.status, "approved"),
      ))
      .groupBy(subcategories.id);
    return Object.fromEntries(rows.map(row => [row.id, row.count]));
  }

  /** Leaf display counts scoped to the full category > subcategory > leaf chain. */
  async getScopedSubSubcategoryResourceCounts(): Promise<Record<number, number>> {
    const rows = await db.select({
      id: subSubcategories.id,
      count: sql<number>`count(${resources.id})::int`,
    }).from(subSubcategories)
      .innerJoin(subcategories, eq(subcategories.id, subSubcategories.subcategoryId))
      .innerJoin(categories, eq(categories.id, subcategories.categoryId))
      .leftJoin(resources, and(
        eq(resources.category, categories.name),
        eq(resources.subcategory, subcategories.name),
        eq(resources.subSubcategory, subSubcategories.name),
        eq(resources.status, "approved"),
      ))
      .groupBy(subSubcategories.id);
    return Object.fromEntries(rows.map(row => [row.id, row.count]));
  }

  /**
   * Get the number of sub-subcategories under every subcategory in one query.
   * @returns Map of subcategory ID -> sub-subcategory count
   */
  async getSubSubcategoryCountsBySubcategory(): Promise<Record<number, number>> {
    const rows = await db
      .select({ subcategoryId: subSubcategories.subcategoryId, count: sql<number>`count(*)::int` })
      .from(subSubcategories)
      .groupBy(subSubcategories.subcategoryId);

    const counts: Record<number, number> = {};
    for (const row of rows) {
      if (row.subcategoryId != null) counts[row.subcategoryId] = row.count;
    }
    return counts;
  }

  // =========================================================================
  // SUB-SUBCATEGORY OPERATIONS
  // =========================================================================

  /**
   * List sub-subcategories, optionally filtered by subcategory
   * @param subcategoryId - Optional subcategory ID to filter by
   * @returns Array of sub-subcategories ordered by name
   */
  async listSubSubcategories(subcategoryId?: number): Promise<SubSubcategory[]> {
    let query = db.select().from(subSubcategories);

    if (subcategoryId) {
      query = query.where(eq(subSubcategories.subcategoryId, subcategoryId)) as any;
    }

    return await query.orderBy(asc(subSubcategories.name));
  }

  /**
   * Get a sub-subcategory by its ID
   * @param id - Sub-subcategory ID
   * @returns Sub-subcategory object or undefined if not found
   */
  async getSubSubcategory(id: number): Promise<SubSubcategory | undefined> {
    const [subSubcategory] = await db.select().from(subSubcategories).where(eq(subSubcategories.id, id));
    return subSubcategory;
  }

  /**
   * Get a sub-subcategory by name and subcategory
   * @param name - Sub-subcategory name
   * @param subcategoryId - Parent subcategory ID
   * @returns Sub-subcategory object or undefined if not found
   */
  async getSubSubcategoryByName(name: string, subcategoryId: number): Promise<SubSubcategory | undefined> {
    const [subSubcategory] = await db
      .select()
      .from(subSubcategories)
      .where(and(eq(subSubcategories.name, name), eq(subSubcategories.subcategoryId, subcategoryId)));
    return subSubcategory;
  }

  /**
   * Get a sub-subcategory by slug and subcategory
   * @param slug - Sub-subcategory slug
   * @param subcategoryId - Parent subcategory ID
   * @returns Sub-subcategory object or undefined if not found
   */
  async getSubSubcategoryBySlug(slug: string, subcategoryId: number): Promise<SubSubcategory | undefined> {
    const [subSubcategory] = await db
      .select()
      .from(subSubcategories)
      .where(and(eq(subSubcategories.slug, slug), eq(subSubcategories.subcategoryId, subcategoryId)));
    return subSubcategory;
  }

  /**
   * Get a sub-subcategory by slug WITHOUT a parent subcategory, mirroring
   * getSubcategoryBySlugGlobal: resolves `?subSubcategory=<slug>` filters that
   * arrive without a resolvable parent. The unique index is (slug,
   * subcategory_id), so a slug can repeat under different parents; the lowest
   * id wins so the result is deterministic. resources.sub_subcategory stores
   * only the name (no parent id), so a single name is the filter's unit and a
   * multi-match cannot be expressed without changing ResourceRepository.
   */
  async getSubSubcategoryBySlugGlobal(slug: string): Promise<SubSubcategory | undefined> {
    const [subSubcategory] = await db
      .select()
      .from(subSubcategories)
      .where(eq(subSubcategories.slug, slug))
      .orderBy(subSubcategories.id)
      .limit(1);
    return subSubcategory;
  }

  /**
   * BUG-003 (run19) recurrence guard: find any sub-subcategory row ANYWHERE in
   * the taxonomy whose name matches case-insensitively OR whose slug matches.
   * Duplicate same-named rows under different subcategories fragment the tree
   * into per-import copies (HLS x11, FFmpeg x10 in the run19 audit), so every
   * create path must treat a global match as "already exists".
   */
  async findSubSubcategoryDuplicateGlobal(name: string, slug: string, excludeId?: number): Promise<SubSubcategory | undefined> {
    const [row] = await db
      .select()
      .from(subSubcategories)
      .where(
        and(excludeId === undefined ? undefined : ne(subSubcategories.id, excludeId), or(
          sql`lower(${subSubcategories.name}) = lower(${name})`,
          eq(subSubcategories.slug, slug),
        )),
      )
      .limit(1);
    return row;
  }

  /**
   * Create a new sub-subcategory
   * @param subSubcategory - Sub-subcategory data to insert
   * @returns The created sub-subcategory
   * @throws Error if slug already exists in the same subcategory
   */
  async createSubSubcategory(subSubcategory: InsertSubSubcategory): Promise<SubSubcategory> {
    // Check for slug uniqueness within the same subcategory
    if (subSubcategory.subcategoryId) {
      const [existing] = await db
        .select()
        .from(subSubcategories)
        .where(
          and(
            eq(subSubcategories.slug, subSubcategory.slug),
            eq(subSubcategories.subcategoryId, subSubcategory.subcategoryId)
          )
        );

      if (existing) {
        throw new ConflictError(`Sub-subcategory with slug "${subSubcategory.slug}" already exists in this subcategory`);
      }
    }

    const [newSubSubcategory] = await db.transaction(async (tx) => {
      const created = await tx.insert(subSubcategories).values(subSubcategory).returning();
      if (subSubcategory.subcategoryId != null) {
        await tx
          .update(subcategories)
          .set({ updatedAt: new Date() })
          .where(eq(subcategories.id, subSubcategory.subcategoryId));
      }
      return created;
    });
    invalidatePublicCache('category-mutation');
    return newSubSubcategory;
  }

  /**
   * Update an existing sub-subcategory
   * @param id - Sub-subcategory ID to update
   * @param subSubcategory - Partial sub-subcategory data to update
   * @returns Updated sub-subcategory object
   */
  async updateSubSubcategory(id: number, subSubcategory: Partial<InsertSubSubcategory>): Promise<SubSubcategory> {
    const [updatedSubSubcategory] = await db.transaction(async (tx) => {
      const [existing] = await tx.select().from(subSubcategories).where(eq(subSubcategories.id, id)).for('update');
      if (!existing) throw new Error('Sub-subcategory not found');
      const [duplicate] = await tx.select().from(subSubcategories).where(and(ne(subSubcategories.id, id), or(
        eq(subSubcategories.slug, subSubcategory.slug ?? existing.slug),
        sql`lower(${subSubcategories.name}) = lower(${subSubcategory.name ?? existing.name})`,
      )));
      if (duplicate) throw new ConflictError('Sub-subcategory name or slug already exists; reuse it or choose a unique name and slug');
      const parentId = subSubcategory.subcategoryId ?? existing.subcategoryId;
      if (parentId == null) throw new Error('Subcategory ID is required');
      const chain = (parent: number) => tx.select({ category: categories.name, subcategory: subcategories.name })
        .from(subcategories).innerJoin(categories, eq(categories.id, subcategories.categoryId))
        .where(eq(subcategories.id, parent));
      const [oldParent] = existing.subcategoryId == null ? [] : await chain(existing.subcategoryId);
      const [newParent] = await chain(parentId);
      if (!newParent) throw new Error('Parent subcategory not found');
      const updated = await tx
        .update(subSubcategories)
        .set({ ...subSubcategory, updatedAt: new Date() })
        .where(eq(subSubcategories.id, id))
        .returning();
      if (oldParent && (existing.name !== updated[0].name || existing.subcategoryId !== parentId)) {
        await tx.update(resources).set({
          category: newParent.category, subcategory: newParent.subcategory,
          subSubcategory: updated[0].name, updatedAt: new Date(),
        }).where(and(eq(resources.category, oldParent.category),
          eq(resources.subcategory, oldParent.subcategory), eq(resources.subSubcategory, existing.name)));
      }
      const parentIds = new Set(
        [existing?.subcategoryId, updated[0]?.subcategoryId].filter(
          (parentId): parentId is number => parentId != null,
        ),
      );
      for (const parentId of parentIds) {
        await tx
          .update(subcategories)
          .set({ updatedAt: new Date() })
          .where(eq(subcategories.id, parentId));
      }
      return updated;
    });
    if (updatedSubSubcategory) invalidatePublicCache('category-mutation');
    return updatedSubSubcategory;
  }

  /**
   * Delete a sub-subcategory
   * @param id - Sub-subcategory ID to delete
   * @throws Error if sub-subcategory has resources
   */
  async deleteSubSubcategory(id: number): Promise<void> {
    // Check if sub-subcategory has any resources
    const subSubcategory = await this.getSubSubcategory(id);
    if (!subSubcategory) {
      throw new Error('Sub-subcategory not found');
    }

    const resourceCount = await this.getSubSubcategoryResourceCount(subSubcategory.name);
    if (resourceCount > 0) {
      throw new ConflictError(`Cannot delete sub-subcategory "${subSubcategory.name}" because its name is used by ${plural(resourceCount, "resource", "resources")}, counting pending and rejected ones and any under another parent.`);
    }

    await db.transaction(async (tx) => {
      await tx.delete(subSubcategories).where(eq(subSubcategories.id, id));
      if (subSubcategory.subcategoryId != null) {
        await tx
          .update(subcategories)
          .set({ updatedAt: new Date() })
          .where(eq(subcategories.id, subSubcategory.subcategoryId));
      }
    });
    invalidatePublicCache('category-mutation');
  }

  /**
   * Get the count of resources in a sub-subcategory
   * @param subSubcategoryName - Name of the sub-subcategory
   * @returns Number of resources in the sub-subcategory
   */
  async getSubSubcategoryResourceCount(subSubcategoryName: string): Promise<number> {
    const [result] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(resources)
      .where(eq(resources.subSubcategory, subSubcategoryName));
    return result?.count ?? 0;
  }
}
