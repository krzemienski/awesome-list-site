/**
 * ============================================================================
 * PUBLIC.TS - Public API Routes Module
 * ============================================================================
 *
 * This module contains all public-facing API endpoints that can be accessed
 * by developers using API keys. These endpoints provide read-only access to
 * approved resources, categories, and tags.
 *
 * FEATURES:
 * - Rate-limited access: 60 requests/hour per IP without a key; 1,000
 *   requests/hour in a per-key bucket with any valid API key
 * - API key authentication support (optional, can also be accessed without auth)
 * - Pagination support for resource listings
 * - Search and filtering capabilities
 *
 * ENDPOINTS:
 * - GET /api/public/resources - List approved resources with pagination and filters
 * - GET /api/public/resources/:id - Get a single approved resource by ID
 * - GET /api/public/categories - List all categories with hierarchy
 * - GET /api/public/tags - List all tags with usage counts
 *
 * AUTHENTICATION:
 * - These routes can be accessed without authentication
 * - An optional "Authorization: Bearer <api-key>" moves the caller to the
 *   server-assigned standard tier with its own bucket (optionalApiKey). The
 *   tier never comes from user-chosen key scopes. A presented key that is
 *   invalid, revoked or expired is a 401.
 * - All routes are rate-limited to prevent abuse
 *
 * See /docs/API.md and /api/docs for complete API documentation.
 * ============================================================================
 */

import type { Express, Request, RequestHandler, Response } from "express";
import { storage } from "../storage";
import { publicApiRateLimiter, RATE_LIMIT_TIERS } from "../middleware/rateLimit";
import { optionalApiKey, requireApiKey } from "../middleware/apiAuth";
import { stripInternalResourceFields } from "../lib/publicResource";
import { loadPublicTagVocabulary } from "../repositories/TagRepository";
import { parseBoundedInt } from "../validation/inputs";
import {
  PUBLIC_API_CACHE_CONTROL,
  PUBLIC_API_ERROR_CACHE_CONTROL,
  PUBLIC_API_KEYED_CACHE_CONTROL,
} from "../http-cache-policy";
import { asyncHandler } from "../middleware/asyncHandler";
import { createLogger } from "../lib/logger";
import { isDatabaseUnavailableError } from "../db/errors";
import { publicRead } from "../db/publicRead";

const logger = createLogger("public-api");

/**
 * Responses differ by the Authorization header (valid key → own bucket,
 * bad key → 401), so shared caches must key on it. Set before key parsing so
 * 401s carry it too.
 */
const varyOnAuthorization: RequestHandler = (_req, res, next) => {
  res.vary("Authorization");
  next();
};

/**
 * Anonymous successes may be shared-cached for 60s; key-authenticated ones
 * never are, so every keyed request reaches the origin for key validation
 * and per-key rate-limit accounting.
 */
function publicApiCacheControl(req: Request): string {
  return (req as any).apiKey ? PUBLIC_API_KEYED_CACHE_CONTROL : PUBLIC_API_CACHE_CONTROL;
}

/**
 * Register all public API routes
 *
 * This function sets up the public API endpoints that external developers
 * can use to access resource data programmatically.
 *
 * @param app - Express application instance
 */
export function registerPublicApiRoutes(app: Express): void {
  // ============= Public Resource Routes =============

  /**
   * @swagger
   * /api/public/resources:
   *   get:
   *     summary: List approved resources
   *     description: Retrieve a paginated list of approved resources with optional filtering and search
   *     tags:
   *       - Resources
   *     security:
   *       - BearerAuth: []
   *       - {}
   *     parameters:
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           minimum: 1
   *           default: 1
   *         description: Page number (starts at 1)
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           minimum: 1
   *           maximum: 100
   *           default: 20
   *         description: Items per page (default 20). Values above 100 are clamped to 100; non-numeric or non-positive values return 400.
   *       - in: query
   *         name: category
   *         schema:
   *           type: string
   *         description: Filter by category name
   *       - in: query
   *         name: subcategory
   *         schema:
   *           type: string
   *         description: Filter by subcategory name
   *       - in: query
   *         name: search
   *         schema:
   *           type: string
   *         description: Search query for title/description
   *     responses:
   *       200:
   *         description: Successful response with paginated resources
   *         headers:
   *           RateLimit-Limit:
   *             description: Maximum requests per hour
   *             schema:
   *               type: integer
   *           RateLimit-Remaining:
   *             description: Remaining requests in current window
   *             schema:
   *               type: integer
   *           RateLimit-Reset:
   *             description: Time when rate limit resets (Unix timestamp)
   *             schema:
   *               type: integer
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/PaginatedResourcesResponse'
   *       400:
   *         description: Bad request (invalid parameters)
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       429:
   *         description: Too many requests (rate limit exceeded)
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *
   * GET /api/public/resources
   * List approved resources with pagination, search, and filtering
   *
   * Query Parameters:
   * - page: Page number (default: 1)
   * - limit: Items per page (default: 20, max: 100)
   * - category: Filter by category name
   * - subcategory: Filter by subcategory name
   * - search: Search query for title/description
   *
   * Response:
   * {
   *   resources: Resource[],
   *   total: number,
   *   page: number,
   *   limit: number,
   *   totalPages: number
   * }
   */
  app.get('/api/public/resources', varyOnAuthorization, optionalApiKey, publicApiRateLimiter, asyncHandler(async (req: Request, res: Response) => {
    try {
      // NB-003/NB-004 (run23): page/limit must be validated positive ints.
      // limit=-1 previously passed Math.min unchecked and PG treats LIMIT -1
      // as "no limit" → full-table dump; page=-1 produced a negative OFFSET
      // → 500. Invalid values now 400; limit is clamped to [1,100].
      let page = 1;
      if (req.query.page !== undefined && req.query.page !== '') {
        const parsedPage = parseBoundedInt(req.query.page);
        if (parsedPage === null) {
          return res.status(400).json({ message: 'page must be a positive integer' });
        }
        page = parsedPage;
      }
      let limit = 20;
      if (req.query.limit !== undefined && req.query.limit !== '') {
        const parsedLimit = parseBoundedInt(req.query.limit);
        if (parsedLimit === null) {
          return res.status(400).json({ message: 'limit must be a positive integer between 1 and 100' });
        }
        limit = Math.min(parsedLimit, 100);
      }
      const category = req.query.category as string;
      const subcategory = req.query.subcategory as string;
      const search = req.query.search as string;

      const result = await publicRead(() => storage.listResources({
        page,
        limit,
        status: 'approved',
        category,
        subcategory,
        search
      }));

      // NB-056 (run23): the OpenAPI spec (and the header comment above)
      // promise page/limit/totalPages in the response envelope, but the
      // storage layer only returns { resources, total } — emit the full
      // documented contract.
      // Task #327 cache contract: anonymous read-only data — allow 60s of
      // browser/shared caching; Express's default weak ETag provides 304
      // revalidation afterwards. See server/http-cache-policy.ts.
      res.set('Cache-Control', publicApiCacheControl(req));
      res.json({
        ...result,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil((result.total ?? 0) / limit)),
        resources: (result.resources ?? []).map(stripInternalResourceFields),
      });
    } catch (error) {
      if (isDatabaseUnavailableError(error)) throw error;
      logger.error('Error fetching public resources:', error);
      res.status(500).json({ message: 'Failed to fetch resources' });
    }
  }));

  /**
   * @swagger
   * /api/public/resources/{id}:
   *   get:
   *     summary: Get resource by ID
   *     description: Retrieve a single approved resource by its ID
   *     tags:
   *       - Resources
   *     security:
   *       - BearerAuth: []
   *       - {}
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: integer
   *         description: Resource ID
   *     responses:
   *       200:
   *         description: Successful response with resource details
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Resource'
   *       400:
   *         description: Invalid resource ID
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       404:
   *         description: Resource not found or not approved
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       429:
   *         description: Too many requests (rate limit exceeded)
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *
   * GET /api/public/resources/:id
   * Get a single approved resource by ID
   *
   * Path Parameters:
   * - id: Resource ID
   *
   * Response:
   * - 200: Resource object
   * - 404: Resource not found or not approved
   * - 500: Server error
   */
  app.get('/api/public/resources/:id', varyOnAuthorization, optionalApiKey, publicApiRateLimiter, asyncHandler(async (req: Request, res: Response) => {
    try {
      // NB-008 (run23): bound-check — all-digit ids past int4 range used to
      // overflow inside PG → 500.
      const id = parseBoundedInt(req.params.id);

      if (id === null) {
        return res.status(400).json({ message: 'Invalid resource ID' });
      }

      const resource = await publicRead(() => storage.getResource(id));

      // Task #327: a 404 is heuristically cacheable (RFC 9111) and can flip to
      // 200 the moment a resource is approved — never let caches pin misses.
      if (!resource) {
        res.set('Cache-Control', PUBLIC_API_ERROR_CACHE_CONTROL);
        return res.status(404).json({ message: 'Resource not found' });
      }

      // Only return approved resources via public API
      if (resource.status !== 'approved') {
        res.set('Cache-Control', PUBLIC_API_ERROR_CACHE_CONTROL);
        return res.status(404).json({ message: 'Resource not found' });
      }

      // Task #327 cache contract: see server/http-cache-policy.ts.
      res.set('Cache-Control', publicApiCacheControl(req));
      res.json(stripInternalResourceFields(resource));
    } catch (error) {
      if (isDatabaseUnavailableError(error)) throw error;
      logger.error('Error fetching public resource:', error);
      res.status(500).json({ message: 'Failed to fetch resource' });
    }
  }));

  // ============= Public Category Routes =============

  /**
   * @swagger
   * /api/public/categories:
   *   get:
   *     summary: List all categories
   *     description: Retrieve all categories with their hierarchy
   *     tags:
   *       - Categories
   *     security:
   *       - BearerAuth: []
   *       - {}
   *     responses:
   *       200:
   *         description: Successful response with categories list
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/CategoriesResponse'
   *       429:
   *         description: Too many requests (rate limit exceeded)
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *
   * GET /api/public/categories
   * List all categories with their hierarchy
   *
   * Response:
   * {
   *   categories: Category[]
   * }
   */
  app.get('/api/public/categories', varyOnAuthorization, optionalApiKey, publicApiRateLimiter, asyncHandler(async (req: Request, res: Response) => {
    try {
      const categories = await publicRead(() => storage.listCategories());
      // Task #327 cache contract: see server/http-cache-policy.ts.
      res.set('Cache-Control', publicApiCacheControl(req));
      res.json({ categories });
    } catch (error) {
      if (isDatabaseUnavailableError(error)) throw error;
      logger.error('Error fetching public categories:', error);
      res.status(500).json({ message: 'Failed to fetch categories' });
    }
  }));

  // ============= Public Tag Routes =============

  /**
   * @swagger
   * /api/public/tags:
   *   get:
   *     summary: List all tags
   *     description: Retrieve all tags with usage counts
   *     tags:
   *       - Tags
   *     security:
   *       - BearerAuth: []
   *       - {}
   *     responses:
   *       200:
   *         description: Successful response with tags list
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/TagsResponse'
   *       429:
   *         description: Too many requests (rate limit exceeded)
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *
   * GET /api/public/tags
   * List all tags with usage counts
   *
   * Response:
   * {
   *   tags: Tag[]
   * }
   */
  app.get('/api/public/tags', varyOnAuthorization, optionalApiKey, publicApiRateLimiter, asyncHandler(async (req: Request, res: Response) => {
    try {
      const payload = await loadPublicTagVocabulary();
      // Task #327 cache contract: see server/http-cache-policy.ts.
      res.set('Cache-Control', publicApiCacheControl(req));
      res.json(payload);
    } catch (error) {
      if (isDatabaseUnavailableError(error)) throw error;
      logger.error('Error fetching public tags:', error);
      res.status(500).json({ message: 'Failed to fetch tags' });
    }
  }));

  // ============= API Key Identity Route =============

  /**
   * GET /api/public/me
   * Verify an API key. Requires a valid "Authorization: Bearer <key>" header.
   * Returns the identity/metadata associated with the presented key. This is the
   * canonical endpoint for a client to confirm its API key authenticates.
   *
   * Responses:
   * - 200: { authenticated, userId, keyName, scopes, tier, rateLimit }
   *   `tier` is server-assigned (always "standard"); `scopes` are the
   *   caller's own labels and grant nothing.
   * - 401: missing/invalid/revoked/expired key
   */
  app.get('/api/public/me', varyOnAuthorization, requireApiKey, publicApiRateLimiter, (req: Request, res: Response) => {
    const apiKey = (req as any).apiKey;
    res.set('Cache-Control', PUBLIC_API_KEYED_CACHE_CONTROL);
    const tier = RATE_LIMIT_TIERS.standard;
    res.json({
      authenticated: true,
      userId: apiKey?.userId,
      keyName: apiKey?.name,
      scopes: apiKey?.scopes ?? [],
      tier: apiKey?.tier ?? tier.name,
      rateLimit: { limit: tier.max, windowSeconds: tier.windowMs / 1000 },
    });
  });
}
