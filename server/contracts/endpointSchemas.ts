/**
 * ----------------------------------------------------------------------------
 * CONTRACTS/ENDPOINTSCHEMAS.TS - Per-endpoint structural 200 response schemas
 * ----------------------------------------------------------------------------
 *
 * Task #319: adds real, field-level zod schemas for the four high-traffic
 * endpoints so the response-contract observer catches genuine shape drift
 * (renamed fields, missing keys) — not just "is the body JSON-serializable".
 *
 * Task #320: extends coverage to four more client-critical endpoints:
 * GET /api/resources/:id, GET /api/auth/me, GET /api/admin/stats,
 * GET /api/journeys.
 *
 * Call `registerCoreEndpointSchemas()` once, before
 * `installApiContractRegistration` processes any routes (i.e. before
 * `registerRoutes(app)` in the server and before the equivalent setup in
 * any CI validation script).
 *
 * Schemas intentionally use `.passthrough()` on the resource/item objects so
 * columns added in the future don't immediately trigger false mismatches.
 * The required top-level keys ARE structurally enforced — missing or
 * renamed keys WILL fire a "[contract] response mismatch" warning.
 * ----------------------------------------------------------------------------
 */
import { z } from "zod";
import { RESOURCE_KIND_VALUES } from "@shared/resourceKinds-core";
import { AUTH_METHODS } from "@shared/schema";
import { RESOURCE_FORMAT_VALUES, RESOURCE_PROVIDER_VALUES, RESOURCE_SKILL_LEVEL_VALUES, RESOURCE_SEARCH_SORT_VALUES } from "@shared/resourceFacets-core";
import { RECOMMENDATION_FEEDBACK_VALUES, RECOMMENDATION_SIGNAL_CODES } from "@shared/recommendations";
import { setRouteQuerySchema, setRouteResponseSchema } from "./install";
import { genericQuerySchema, MAX_PARAM_LENGTH, singleValueQuerySchema } from "./inference";

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

/**
 * A "pre-serialization" timestamp: the server passes a Date object (or null/
 * undefined) to res.json() and Express serializes it to an ISO string.  The
 * schema sees the pre-serialization value, so we accept both shapes to avoid
 * false positives when the column is fetched as a Date from Drizzle/pg.
 *
 * `timestampField`         — nullable+optional; use for fields that may be
 *                            absent from the payload (e.g. internal-only cols
 *                            that passthrough surfaces on some rows).
 * `requiredTimestampField` — present-but-nullable; dropping the key from the
 *                            response will fail the contract check.
 * `requiredTimestampNonNull` — always present AND non-null (e.g. createdAt).
 */
const timestampField = z.union([z.date(), z.string(), z.null(), z.undefined()]);
const requiredTimestampField = z.union([z.date(), z.string(), z.null()]);
const requiredTimestampNonNull = z.union([z.date(), z.string()]);

/**
 * Resource kind fields (design parity W1). `kind` is the nullable stored
 * column; `resolvedKind` is what the read-time resolver decided
 * (stored → tag/category inference → "other"). Both are REQUIRED on every
 * public resource surface — dropping either is shape drift.
 */
const resourceKindSchema = z.enum(RESOURCE_KIND_VALUES);
const resourceKindFields = {
  kind: resourceKindSchema.nullable(),
  resolvedKind: resourceKindSchema,
} as const;

const publicMetadataSchema = z.object({
  tags: z.array(z.string()).optional(),
  ogImage: z.string().optional(),
  ogImageBlurhash: z.string().optional(),
  favicon: z.string().optional(),
  siteName: z.string().optional(),
  author: z.string().optional(),
  scrapedTitle: z.string().optional(),
  scrapedDescription: z.string().optional(),
  ogTitle: z.string().optional(),
  ogDescription: z.string().optional(),
  twitterCard: z.string().optional(),
  featured: z.union([z.boolean(), z.enum(["true", "false"])]).optional(),
  urlScraped: z.union([z.boolean(), z.enum(["true", "false"])]).optional(),
}).strict();

/**
 * A public resource row after `stripInternalResourceFields`. We only assert
 * the stable, client-critical keys; extra columns are allowed via passthrough.
 */
const publicResourceSchema = z
  .object({
    id: z.number(),
    title: z.string(),
    url: z.string(),
    status: z.string(),
    metadata: publicMetadataSchema.optional(),
    ...resourceKindFields,
  })
  .passthrough();

// ---------------------------------------------------------------------------
// GET /api/resources/kinds/counts
// ---------------------------------------------------------------------------

/** Full-set counts per resolved kind over approved resources (one SQL statement). */
const resourceKindCountsResponseSchema = z.object({
  tools: z.number().int().nonnegative(),
  libraries: z.number().int().nonnegative(),
  standards: z.number().int().nonnegative(),
  events: z.number().int().nonnegative(),
  protocols: z.number().int().nonnegative(),
  guides: z.number().int().nonnegative(),
  other: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
});

const resourceKindCountsQuerySchema = z.object({
  /** Optional taxonomy scope: a category slug or exact category name. */
  category: z.string().min(1).max(200).optional(),
});

// ---------------------------------------------------------------------------
// GET /api/public/collections/:shareId
// ---------------------------------------------------------------------------

/**
 * A published bookmark collection. Its resources are a hand-picked projection
 * (CollectionRepository.getPublicCollection), not the serializer output, so
 * the kind fields are asserted here explicitly: dropping either from that
 * projection is shape drift. `metadata` must never appear (the projection
 * selects it only to resolve the kind and drops it again).
 */
const publicCollectionResourceSchema = z
  .object({
    id: z.number(),
    title: z.string(),
    url: z.string(),
    description: z.string(),
    category: z.string(),
    subcategory: z.string().nullable(),
    subSubcategory: z.string().nullable(),
    resourceFormat: z.string(),
    provider: z.string(),
    skillLevel: z.string(),
    ...resourceKindFields,
  })
  .strict();

const publicCollectionResponseSchema = z
  .object({
    shareId: z.string(),
    name: z.string(),
    publishedAt: requiredTimestampNonNull,
    resources: z.array(publicCollectionResourceSchema),
  })
  .strict();

// ---------------------------------------------------------------------------
// PATCH /api/admin/resources/:id/kind + /featured
// ---------------------------------------------------------------------------

/**
 * Admin editing routes answer with the updated raw resource row (the admin
 * surface, not the public serializer — no `resolvedKind`, `searchTsv` may be
 * present). Only the edited columns are asserted structurally.
 */
const adminResourceRowSchema = z
  .object({
    id: z.number(),
    title: z.string(),
    url: z.string(),
    status: z.string(),
    kind: resourceKindSchema.nullable(),
    metadata: z.union([z.record(z.string(), z.unknown()), z.null()]).optional(),
  })
  .passthrough();

// ---------------------------------------------------------------------------
// GET /api/auth/user
// ---------------------------------------------------------------------------

const clientUserSchema = z
  .object({
    // `id` is the DB primary key — numeric for regular users but a UUID string
    // for the seeded audit-key admin row (the `users.id` column is actually a
    // UUID in the schema; regular rows may arrive as either type depending on
    // driver coercion, so accept both).
    id: z.union([z.string(), z.number()]),
    email: z.string().nullable().optional(),
    name: z.string(),
    // `avatar` maps to `profileImageUrl` which can be null/undefined in the DB
    avatar: z.string().nullable().optional(),
    role: z.string(),
    createdAt: timestampField,
    deletionRequestedAt: timestampField,
    authMethod: z.enum(AUTH_METHODS),
  })
  .passthrough();

const authUserResponseSchema = z.object({
  isAuthenticated: z.boolean(),
  user: z.union([clientUserSchema, z.null()]),
});

// ---------------------------------------------------------------------------
// GET /api/resources
// ---------------------------------------------------------------------------

const resolvedFilterSchema = z.object({ requested: z.string(), name: z.string() });

const resourcesListResponseSchema = z.object({
  resources: z.array(publicResourceSchema),
  total: z.number(),
  limit: z.number(),
  offset: z.number(),
  // nextOffset / nextCursor can be a number or null
  nextOffset: z.union([z.number(), z.null()]),
  nextCursor: z.union([z.number(), z.null()]),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    totalPages: z.number(),
    hasMore: z.boolean(),
  }),
  search: z.object({
    mode: z.enum(["fts", "fuzzy"]),
    suggestion: z.string().optional(),
  }).optional(),
  // Present only when a ?category= / ?subcategory= slug resolved to a
  // canonical taxonomy name; `requested` is the value as sent.
  resolvedFilters: z.object({
    category: resolvedFilterSchema.optional(),
    subcategory: resolvedFilterSchema.optional(),
  }).optional(),
});

/**
 * Each recommendation item wraps a public resource in a `resource` field and
 * carries the engine's ranking + explanation fields (RecommendationResult in
 * server/ai/recommendationEngine.ts). Every field is part of the contract:
 * `confidence` is an integer percentage, `score` the 0–1 ranking value,
 * `explanation` only server-derived named signals. `.strict()` makes a new or
 * renamed item field a reported drift instead of silently passing through.
 */
const recommendationExplanationSignalSchema = z
  .object({
    code: z.enum(RECOMMENDATION_SIGNAL_CODES),
    label: z.string().min(1),
    evidence: z.string().optional(),
  })
  .strict();
const recommendationItemSchema = z
  .object({
    resource: publicResourceSchema,
    confidence: z.number().int().min(0).max(100),
    reason: z.string().min(1),
    type: z.enum(["ai_powered", "rule_based", "hybrid"]),
    score: z.number().min(0).max(1).optional(),
    aiGenerated: z.boolean().optional(),
    explanation: z
      .object({
        summary: z.string().min(1),
        signals: z.array(recommendationExplanationSignalSchema),
      })
      .strict(),
    feedback: z.enum(RECOMMENDATION_FEEDBACK_VALUES).nullable(),
    personalized: z.boolean(),
  })
  .strict();

const recommendationsResponseSchema = z.array(recommendationItemSchema);

// ---------------------------------------------------------------------------
// GET /api/admin/pending-resources
// ---------------------------------------------------------------------------

/**
 * Admin pending queue: an object with `resources` array and a `total` count.
 * Individual resource rows include internal fields (submittedByEmail etc.)
 * that are stripped on the public surface but kept here for the admin UI.
 */
const adminPendingResourceSchema = z
  .object({
    id: z.number(),
    title: z.string(),
    url: z.string(),
    status: z.string(),
  })
  .passthrough();

const adminPendingResourcesResponseSchema = z.object({
  resources: z.array(adminPendingResourceSchema),
  total: z.number(),
});

// ---------------------------------------------------------------------------
// GET /api/resources/:id
// ---------------------------------------------------------------------------

/**
 * Single public resource after `toPublicResource` / `stripInternalResourceFields`.
 * We assert the stable client-critical keys; all other columns pass through.
 */
const singleResourceResponseSchema = z
  .object({
    id: z.number(),
    title: z.string(),
    url: z.string(),
    status: z.string(),
    category: z.string().nullable().optional(),
    subcategory: z.string().nullable().optional(),
    metadata: publicMetadataSchema.optional(),
    ...resourceKindFields,
  })
  .passthrough();

const namedSlugSchema = z.object({ name: z.string(), slug: z.string() }).nullable();

/** `RemovedResourcePayload` (server/services/removedResource.ts) plus its message. */
const removedResourceResponseSchema = z.object({
  message: z.literal("Resource removed"),
  status: z.literal("archived"),
  title: z.string(),
  category: namedSlugSchema,
  subcategory: namedSlugSchema,
  related: z.array(z.object({ id: z.number().int(), title: z.string() })).max(3),
});

// ---------------------------------------------------------------------------
// GET /api/auth/me  (deprecated alias of /api/auth/user — authenticated only)
// ---------------------------------------------------------------------------

/**
 * /api/auth/me returns the user object directly (no isAuthenticated wrapper)
 * for authenticated requests, and 401 for anonymous visitors.  The contract
 * gate exercises it with an audit-key so only the 200 success shape matters
 * here.
 */
const authMeResponseSchema = z
  .object({
    id: z.union([z.string(), z.number()]),
    email: z.string().nullable().optional(),
    name: z.string(),
    avatar: z.string().nullable().optional(),
    role: z.string(),
    // Required fields — dropping either key must fail the contract check.
    createdAt: requiredTimestampNonNull,
    deletionRequestedAt: requiredTimestampField,
  })
  .passthrough();

// ---------------------------------------------------------------------------
// GET /api/admin/stats
// ---------------------------------------------------------------------------

/**
 * Admin dashboard statistics.  All counts are numbers; extra future fields
 * pass through.
 */
const adminStatsResponseSchema = z
  .object({
    users: z.number(),
    resources: z.number(),
    journeys: z.number(),
    pendingApprovals: z.number(),
    pendingEdits: z.number(),
    totalPublic: z.number(),
    totalPending: z.number(),
    totalRejected: z.number(),
    database: z
      .object({
        tables: z.number(),
        totalRows: z.number(),
        diskBytes: z.number(),
        migrations: z.object({ applied: z.number(), journaled: z.number().nullable() }),
        tableStats: z.array(
          z.object({
            name: z.string(),
            rows: z.number(),
            bytes: z.number(),
            lastWriteAt: z.string().nullable(),
          }),
        ),
      }),
  })
  .passthrough();

// ---------------------------------------------------------------------------
// GET /api/journeys
// ---------------------------------------------------------------------------

/**
 * Each journey item spreads the raw DB row and appends stepCount,
 * completedStepCount, isEnrolled, and nextStepNumber (Task #330: the first
 * incomplete logical step the listing CTA deep-links to; null when the
 * journey is fully complete or has no steps).  We assert those derived
 * fields plus the core identity fields; everything else passes through.
 */
const journeyItemSchema = z
  .object({
    id: z.number(),
    title: z.string(),
    status: z.string(),
    stepCount: z.number(),
    completedStepCount: z.number(),
    isEnrolled: z.boolean(),
    nextStepNumber: z.number().nullable(),
  })
  .passthrough();

const journeysListResponseSchema = z.array(journeyItemSchema);

const awesomeListListingResponseSchema = z.object({
  level: z.enum(["category", "subcategory", "sub-subcategory"]),
  node: z.object({ name: z.string(), slug: z.string() }),
  page: z.number().int().positive(),
  pageSize: z.literal(24),
  total: z.number().int().nonnegative(),
  totalPages: z.number().int().positive(),
  totalAll: z.number().int().nonnegative(),
  generalCount: z.number().int().nonnegative(),
  scopeIntro: z.string(),
  scopeIntroTagged: z.string(),
  guide: z.object({
    title: z.string(),
    description: z.string(),
    heading: z.string(),
    body: z.string(),
    picks: z.array(z.object({ id: z.number(), title: z.string(), why: z.string() })),
  }).optional(),
  scope: z.object({
    ignoredSubcategory: z.boolean(),
    ignoredSubSubcategory: z.boolean(),
    generalIgnored: z.boolean(),
  }),
  children: z.array(z.object({ name: z.string(), slug: z.string(), count: z.number() }).passthrough()),
  tags: z.array(z.object({ tag: z.string(), count: z.number() })),
  resources: z.array(publicResourceSchema),
}).passthrough();

const awesomeListListingQuerySchema = z.object({
  level: z.enum(["category", "subcategory", "sub-subcategory"]),
  slug: z.string().min(1).max(512),
  page: z.string().regex(/^\d+$/).optional(),
  subcategory: z.string().min(1).max(512).optional(),
  subSubcategory: z.string().min(1).max(512).optional(),
  general: z.literal("1").optional(),
  kind: resourceKindSchema.optional(),
});

const boundedQueryInteger = (min: number, max: number) =>
  z.string().regex(/^\d+$/).refine((value) => Number(value) >= min && Number(value) <= max)
    .describe(`Integer from ${min} to ${max}`);

const controlledFacetQuery = (param: string, allowed: readonly string[]) =>
  z.string().max(MAX_PARAM_LENGTH).optional().describe(
    `Case-insensitive; one of: ${allowed.join(", ")}. Other values answer 400 invalid_${param} with allowed[]`,
  );

const resourcesQuerySchema = z.object({
  q: z.string().max(MAX_PARAM_LENGTH).optional().describe("Full-text search (title, description, tags); queries shorter than the searchable minimum behave like no search"),
  search: z.string().max(MAX_PARAM_LENGTH).optional().describe("Alias for q; wins when both are sent"),
  category: z.string().max(MAX_PARAM_LENGTH).optional().describe("Category display name or URL slug"),
  subcategory: z.string().max(MAX_PARAM_LENGTH).optional().describe("Subcategory display name or URL slug (resolved globally when category is absent)"),
  subSubcategory: z.string().max(MAX_PARAM_LENGTH).optional().describe("Sub-subcategory display name"),
  generalScope: z.enum(["category", "subcategory"]).optional().describe("Restrict to resources filed directly at that level (no deeper taxonomy)"),
  tags: z.union([z.string(), z.array(z.string())]).optional().describe("Comma-separated or repeated tags"),
  tag: z.union([z.string(), z.array(z.string())]).optional().describe("Alias for tags; combines with tags"),
  provider: controlledFacetQuery("provider", RESOURCE_PROVIDER_VALUES),
  format: controlledFacetQuery("format", RESOURCE_FORMAT_VALUES),
  skillLevel: controlledFacetQuery("skillLevel", RESOURCE_SKILL_LEVEL_VALUES),
  kind: controlledFacetQuery("kind", RESOURCE_KIND_VALUES),
  sort: z.enum(RESOURCE_SEARCH_SORT_VALUES).optional().describe("Other values return 400 invalid_sort"),
  facets: z.enum(["true", "false"]).optional().describe("true adds provider/format/skillLevel/kind facet counts to the response"),
  status: z.enum(["approved", "pending", "rejected"]).optional().describe("Default approved; other statuses require admin"),
  page: boundedQueryInteger(1, 2147483647).optional(),
  limit: boundedQueryInteger(1, 100).optional(),
  offset: boundedQueryInteger(0, 2147483647).optional(),
  cursor: boundedQueryInteger(0, 2147483647).optional().describe("Alias for offset; offset takes precedence"),
});
const searchQuerySchema = z.object({
  q: z.string().max(MAX_PARAM_LENGTH).optional().describe("Full-text search text (title, description, tags); wins over search. Blank or too-short queries return total 0"),
  search: z.string().max(MAX_PARAM_LENGTH).optional().describe("Alias for q"),
  limit: z.string().regex(/^\d+$/).optional().describe("Default 100; clamped to 1–200; non-numeric values return 400 validation_failed"),
  offset: boundedQueryInteger(0, 2147483647).optional(),
});
// ---------------------------------------------------------------------------
// Contact (docs/CONTACT-VARIANTS.md "Backend"; client type ContactPublicConfig)
// ---------------------------------------------------------------------------

/** A link destination: `href` only when available, a safe reason otherwise. */
const contactDestinationSchema = z.object({
  available: z.boolean(),
  href: z.string().optional(),
  unavailableReason: z.string().optional(),
}).strict();

const contactFormConfigSchema = z.object({
  available: z.boolean(),
  persistence: z.literal("database").optional(),
  unavailableReason: z.string().optional(),
}).strict();

const publicConfigResponseSchema = z.object({
  site: z.object({
    title: z.string(),
    description: z.string(),
    url: z.string(),
    author: z.string(),
    repoUrl: z.string().url(),
    repoBranch: z.string().min(1),
  }).passthrough(),
  contact: z.object({
    email: contactDestinationSchema,
    issues: contactDestinationSchema,
    discussions: contactDestinationSchema,
    form: contactFormConfigSchema,
  }).strict(),
}).strict();

const contactSubmissionReceiptSchema = z.object({
  id: z.string().uuid(),
  status: z.literal("received"),
}).strict();

/** Admin inbox row: the persisted columns; never the raw sender IP. */
const contactSubmissionRowSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  replyTo: z.string(),
  subject: z.string(),
  message: z.string(),
  createdAt: requiredTimestampField,
  ipHash: z.string().length(64).nullable(),
  userId: z.string().nullable(),
}).strict();

const adminContactSubmissionsResponseSchema = z.object({
  submissions: z.array(contactSubmissionRowSchema),
  total: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
  offset: z.number().int().nonnegative(),
}).strict();

const adminContactSubmissionsQuerySchema = z.object({
  limit: z.string().regex(/^\d+$/).optional(),
  offset: z.string().regex(/^\d+$/).optional(),
});
/**
 * Register structural 200 schemas for all key endpoints. Must be called
 * before `installApiContractRegistration` so that when the auto-installer
 * calls `inferredResponsesFor` for each route it picks up the override
 * instead of the generic `JsonResponse` (JSON-serializable-only) schema.
 *
 * Idempotent: calling it multiple times in the same process is safe (the
 * override map is simply overwritten with the same values).
 */
/** GET /api/admin/database-backups — metadata of private full backups. */
const databaseBackupSummarySchema = z.object({
  id: z.string(),
  environment: z.enum(["production", "development"]),
  createdAt: z.string(),
  completedAt: z.string(),
  durationMs: z.number(),
  createdBy: z.string().nullable(), trigger: z.literal("schedule").optional(),
  bytes: z.number(),
  sha256: z.string(),
  totalRows: z.number(),
  tableCount: z.number(),
  sequenceCount: z.number(),
  excludedSchemas: z.array(z.string()),
  inventory: z.object({}).passthrough(),
  tables: z.array(z.object({ table: z.string(), rows: z.number() })),
});
const databaseBackupListResponseSchema = z.object({
  environment: z.enum(["production", "development"]),
  storageConfigured: z.boolean(),
  inFlight: z.boolean(),
  backups: z.array(databaseBackupSummarySchema),
});

export function registerCoreEndpointSchemas(): void {
  // --- Text downloads: document the real media type, not JSON ---
  setRouteResponseSchema("post", "/api/admin/export", {
    name: "MarkdownExport",
    description: "Awesome-list Markdown document",
    contentType: "text/markdown",
  });
  setRouteResponseSchema("get", "/api/admin/export-csv", {
    name: "ResourcesCsvExport",
    description: "Approved resources as CSV",
    contentType: "text/csv",
  });
  setRouteResponseSchema("get", "/api/admin/export-opml", {
    name: "OpmlExport",
    description: "Resource feeds as an OPML outline",
    contentType: "text/x-opml",
  });
  setRouteResponseSchema("get", "/api/admin/users/export", {
    name: "UsersCsvExport",
    description: "Users as CSV (admin-only; includes email addresses)",
    contentType: "text/csv",
  });

  // --- Task #319 endpoints ---

  setRouteResponseSchema("get", "/api/auth/user", {
    name: "AuthUserResponse",
    description: "Canonical identity response: always 200 with user=null for anonymous visitors",
    schema: authUserResponseSchema,
  });

  setRouteResponseSchema("get", "/api/resources", {
    name: "ResourcesListResponse",
    description: "Paginated list of approved public resources with pagination metadata",
    schema: resourcesListResponseSchema,
  });
  // The handlers own value validation (specific invalid_<param> codes,
  // case-insensitive facets, first-value-wins for repeated keys), so the
  // request-time guard stays the bounded generic one; the exact schemas
  // above document the real filters in OpenAPI.
  setRouteQuerySchema("get", "/api/resources", {
    name: "ResourcesQuery",
    schema: resourcesQuerySchema,
    guard: genericQuerySchema,
  });
  setRouteQuerySchema("get", "/api/search", {
    name: "SearchQuery",
    schema: searchQuerySchema,
    guard: genericQuerySchema,
  });
  setRouteQuerySchema("get", "/api/public/resources", {
    name: "PublicResourcesQuery",
    schema: z.object({
      page: z.string().regex(/^\d+$/).optional().describe("Page number ≥ 1 (default 1); invalid values return 400"),
      limit: z.string().regex(/^\d+$/).optional().describe("Items per page (default 20); values above 100 are clamped to 100"),
      category: z.string().max(MAX_PARAM_LENGTH).optional().describe("Category display name"),
      subcategory: z.string().max(MAX_PARAM_LENGTH).optional().describe("Subcategory display name"),
      search: z.string().max(MAX_PARAM_LENGTH).optional().describe("Full-text search"),
    }),
    guard: singleValueQuerySchema("category", "subcategory", "search"),
  });
  const noQuerySchema = z.object({});
  for (const path of ["/api/public/categories", "/api/public/tags", "/api/tags"]) {
    setRouteQuerySchema("get", path, { name: "NoQueryParameters", schema: noQuerySchema, guard: genericQuerySchema });
  }
  for (const path of ["/api/tags", "/api/public/tags"]) {
    setRouteResponseSchema("get", path, {
      name: "ApprovedResourceTagsResponse",
      description: "Canonical tags and usage counts from approved resource metadata",
      schema: z.object({ total: z.number().int(), tags: z.array(z.object({ tag: z.string(), count: z.number().int() })) }),
    });
  }

  setRouteResponseSchema("get", "/api/recommendations", {
    name: "RecommendationsResponse",
    description: "Array of recommendation items, each wrapping a public resource",
    schema: recommendationsResponseSchema,
  });
  setRouteResponseSchema("post", "/api/recommendations", {
    name: "AuthenticatedRecommendationsResponse",
    description: "Authenticated array of recommendation items, each wrapping a public resource",
    schema: recommendationsResponseSchema,
  });

  setRouteResponseSchema("get", "/api/admin/pending-resources", {
    name: "AdminPendingResourcesResponse",
    description: "Pending-approval resource queue for admin review",
    schema: adminPendingResourcesResponseSchema,
  });

  // --- Task #320 endpoints ---

  setRouteResponseSchema("get", "/api/resources/:id(\\d+)", {
    name: "SingleResourceResponse",
    description: "Single public resource by ID after field stripping",
    schema: singleResourceResponseSchema,
  });
  // The plural path and its singular alias share one handler.
  for (const path of ["/api/resources/:id(\\d+)", "/api/resource/:id(\\d+)"]) {
    setRouteResponseSchema("get", path, {
      name: "ArchivedDuplicateRedirect",
      description:
        "The resource was archived as a duplicate of a published one (admins get the archived row instead)",
      headers: { Location: "/api/resources/{id} of the published resource" },
    }, "301");
    setRouteResponseSchema("get", path, {
      name: "RemovedResourceResponse",
      description:
        "The resource was published once and is now archived (admins get the archived row instead)",
      schema: removedResourceResponseSchema,
    }, "410");
  }

  setRouteResponseSchema("get", "/api/auth/me", {
    name: "AuthMeResponse",
    description: "Deprecated /me alias: returns the authenticated user object directly",
    schema: authMeResponseSchema,
  });

  setRouteResponseSchema("get", "/api/admin/database-backups", {
    name: "DatabaseBackupList",
    description: "Full database backups held in private App Storage (metadata only; archives are never served over HTTP)",
    schema: databaseBackupListResponseSchema,
  });

  setRouteResponseSchema("get", "/api/admin/stats", {
    name: "AdminStatsResponse",
    description: "Admin dashboard aggregate counts",
    schema: adminStatsResponseSchema,
  });

  setRouteResponseSchema("get", "/api/journeys", {
    name: "JourneysListResponse",
    description: "Full journey list with per-journey step and enrolment counts",
    schema: journeysListResponseSchema,
  });

  setRouteResponseSchema("get", "/api/awesome-list", {
    name: "AwesomeListResponse",
    description:
      "The catalog: a flat resources list and the category tree. With category, subcategory or subSubcategory, resources holds only the matches and categories only their branch (a parent of a matching lower level stays, holding that branch alone); both are empty when nothing matches.",
    schema: z
      .object({ resources: z.array(z.unknown()), categories: z.array(z.unknown()) })
      .passthrough(),
  });

  setRouteResponseSchema("get", "/api/awesome-list/listing", {
    name: "AwesomeListListingResponse",
    description: "One deterministic, tree-ordered taxonomy page with metadata for browse controls",
    schema: awesomeListListingResponseSchema,
  });
  setRouteQuerySchema("get", "/api/awesome-list/listing", {
    name: "AwesomeListListingQuery",
    schema: awesomeListListingQuerySchema,
  });

  // --- Contact (default-off) ---

  setRouteResponseSchema("get", "/api/config", {
    name: "PublicConfigResponse",
    description: "Public site metadata plus contact destinations derived only from server config; every destination is unavailable until configured",
    schema: publicConfigResponseSchema,
  });

  setRouteResponseSchema("post", "/api/contact", {
    name: "ContactSubmissionReceipt",
    description: "Receipt for a persisted (or honeypot-discarded) contact submission; never claims email delivery",
    schema: contactSubmissionReceiptSchema,
  });

  setRouteResponseSchema("get", "/api/admin/contact-submissions", {
    name: "AdminContactSubmissionsResponse",
    description: "Newest-first page of the private contact inbox with the real total",
    schema: adminContactSubmissionsResponseSchema,
  });
  setRouteQuerySchema("get", "/api/admin/contact-submissions", {
    name: "AdminContactSubmissionsQuery",
    schema: adminContactSubmissionsQuerySchema,
  });

  // --- Resource kinds (design parity W1) ---

  setRouteResponseSchema("get", "/api/home", {
    name: "HomeFeedResponse",
    description: "Approved totals, rolling seven-day indexing delta, and bounded recent/featured public feeds",
    schema: z.object({
      total: z.number().int().nonnegative(),
      approvedThisWeek: z.number().int().nonnegative(),
      featuredCount: z.number().int().nonnegative(),
      recent: z.array(publicResourceSchema).max(5),
      featured: z.array(publicResourceSchema).max(8),
    }),
  });

  setRouteResponseSchema("get", "/api/resources/kinds/counts", {
    name: "ResourceKindCountsResponse",
    description:
      "Full-set counts of approved resources per resolved kind (stored kind, else tag/category inference, else other) plus total",
    schema: resourceKindCountsResponseSchema,
  });
  setRouteQuerySchema("get", "/api/resources/kinds/counts", {
    name: "ResourceKindCountsQuery",
    schema: resourceKindCountsQuerySchema,
    guard: singleValueQuerySchema("category"),
  });

  setRouteResponseSchema("get", "/api/public/collections/:shareId", {
    name: "PublicCollectionResponse",
    description:
      "A published bookmark collection; each resource is the public projection plus the kind fields (stored kind or null, resolved kind), never metadata",
    schema: publicCollectionResponseSchema,
  });

  setRouteResponseSchema("patch", "/api/admin/resources/:id(\\d+)/kind", {
    name: "AdminResourceKindResponse",
    description: "Updated resource row after the stored kind was set or cleared",
    schema: adminResourceRowSchema,
  });
  setRouteResponseSchema("patch", "/api/admin/resources/:id(\\d+)/featured", {
    name: "AdminResourceFeaturedResponse",
    description: "Updated resource row after metadata.featured was toggled",
    schema: adminResourceRowSchema,
  });

  registerDocumentedHandlerQueries();
}

/**
 * Query parameters the handlers below actually read. Routes not listed here
 * (and not given a schema above) document no query parameters at all. The
 * shapes here only feed the OpenAPI description. The request-time guard is the
 * bounded generic one, except for the paths in `singleValued` below (and routes
 * above that set their own), where a repeated parameter is answered 400.
 */
function registerDocumentedHandlerQueries(): void {
  const text = (description: string) =>
    z.string().max(MAX_PARAM_LENGTH).optional().describe(description);
  const digits = (description: string) =>
    z.string().regex(/^\d+$/).optional().describe(description);
  const trueFalse = (description: string) =>
    z.enum(["true", "false"]).optional().describe(description);
  const documented: Array<[method: string, path: string, name: string, shape: z.ZodRawShape]> = [
    ["get", "/api/resources/check-url", "CheckUrlQuery", {
      url: z.string().max(MAX_PARAM_LENGTH).describe("Resource URL to check for an existing entry (required; surrounding whitespace is trimmed)"),
    }],
    ["get", "/api/resources/:id/related", "RelatedResourcesQuery", {
      limit: digits("Number of related resources (default 5, clamped to 1–10)"),
    }],
    ["get", "/api/subcategories", "SubcategoriesQuery", {
      categoryId: digits("Only subcategories of this category id"),
    }],
    ["get", "/api/sub-subcategories", "SubSubcategoriesQuery", {
      subcategoryId: digits("Only sub-subcategories of this subcategory id"),
    }],
    ["get", "/api/awesome-list", "AwesomeListQuery", {
      category: text("Category slug or display name"),
      subcategory: text("Subcategory slug or display name; matches under every category unless category is given"),
      subSubcategory: text("Sub-subcategory slug or display name; matches under every parent unless one is given"),
    }],
    ["get", "/api/journeys", "JourneysQuery", {
      category: text("Only journeys in this category"),
    }],
    ["get", "/api/recommendations", "AnonymousRecommendationsQuery", {
      categories: z.string().max(1000).optional().describe("Comma-separated preferred categories"),
      goals: z.string().max(1000).optional().describe("Comma-separated learning goals"),
      types: z.string().max(1000).optional().describe("Comma-separated preferred resource types"),
      skillLevel: z.enum(["beginner", "intermediate", "advanced"]).optional(),
      timeCommitment: z.enum(["daily", "weekly", "flexible"]).optional(),
      limit: digits("Number of recommendations (default 10, max 50)"),
    }],
    ["post", "/api/recommendations", "AuthenticatedRecommendationsQuery", {
      limit: digits("Number of recommendations (default 10, max 50)"),
      refresh: z.literal("true").optional().describe("Bypass cached recommendations and generate fresh ones"),
    }],
    ["get", "/api/collections", "CollectionsQuery", {
      includeArchived: trueFalse("Include archived collections (default false)"),
    }],
    ["get", "/api/user/progress", "UserProgressQuery", {
      timeZone: text("IANA time zone, such as Europe/Paris, whose calendar days streakDays is counted in; UTC when missing or unknown"),
    }],
    ["get", "/api/user/contributions", "UserContributionsQuery", {
      type: z.enum(["all", "resource", "edit"]).optional().describe("Contribution type (default all)"),
      status: z.enum(["all", "pending", "approved", "rejected", "withdrawn", "superseded"]).optional().describe("Review status (default all)"),
      sort: z.enum(["newest", "oldest"]).optional().describe("Sort order (default newest)"),
      q: z.string().max(100).optional().describe("Search within your contributions"),
      page: digits("Page number ≥ 1 (default 1)"),
      limit: digits("Items per page (default 12, max 50)"),
    }],
    ["get", "/api/health/ai", "AiHealthQuery", {
      deep: z.enum(["1", "true"]).optional().describe("Run a live model probe (admin only)"),
    }],
    ["patch", "/api/admin/journeys/:journeyId/steps/:stepId", "JourneyStepGroupQuery", {
      group: z.literal("true").optional().describe("Apply to every row of the logical step"),
    }],
    ["delete", "/api/admin/journeys/:journeyId/steps/:stepId", "JourneyStepGroupQuery", {
      group: z.literal("true").optional().describe("Apply to every row of the logical step"),
    }],
    ["get", "/api/enrichment/jobs", "EnrichmentJobsQuery", {
      limit: digits("Number of jobs (default 50, 1–100)"),
    }],
    ["get", "/api/enrichment/jobs/:id/events", "EnrichmentEventsQuery", {
      limit: digits("Number of events (default 200, 1–500); the newest ones unless afterSeq is given"),
      afterSeq: digits("Only events after this sequence number, oldest first"),
      beforeSeq: digits("Only events before this sequence number"),
    }],
    ["get", "/api/researcher/config", "ResearcherConfigQuery", {
      model: text("Preview an orchestrator model override"),
      scoutModel: text("Preview a scout model override"),
      baseUrl: text("Preview a base URL override (validated like POST /api/researcher/start)"),
      hasAuthToken: z.literal("1").optional().describe("Preview as if an override auth token were supplied"),
      allowInsecureHttp: z.literal("1").optional().describe("Preview with a plain-http override confirmed"),
    }],
    ["get", "/api/researcher/jobs", "ResearcherJobsQuery", {
      limit: digits("Number of jobs (default 20, clamped to 1–200)"),
    }],
    ["get", "/api/researcher/jobs/:id/events", "AgentEventsQuery", {
      afterSeq: digits("Only events after this sequence number"),
    }],
    ["get", "/api/researcher/discoveries", "ResearcherDiscoveriesQuery", {
      jobId: digits("Discoveries of this research job (default: all pending)"),
    }],
  ];
  /** Public reads whose handlers take these as one string each. */
  const singleValued: Record<string, string[]> = {
    "/api/awesome-list": ["category", "subcategory", "subSubcategory"],
    "/api/journeys": ["category"],
  };
  for (const [method, path, name, shape] of documented) {
    const guard = singleValued[path] ? singleValueQuerySchema(...singleValued[path]) : genericQuerySchema;
    setRouteQuerySchema(method, path, { name, schema: z.object(shape), guard });
  }
}
