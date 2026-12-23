/**
 * Web Research Module
 *
 * Provides web search and scraping capabilities for AI research jobs.
 * Features:
 * - Web search via fetch (using search APIs or scraping)
 * - Enhanced URL scraping with metadata extraction
 * - Source credibility validation
 * - 24-hour response caching
 * - Robots.txt respect
 * - Rate limiting
 */

import * as cheerio from 'cheerio';
import { createLogger } from "../lib/logger";

const logger = createLogger("research");

// Cache for scraped content (24-hour TTL)
interface ScrapedContent {
  url: string;
  title: string;
  description: string;
  content: string; // Main text content
  metadata: {
    ogImage?: string;
    ogTitle?: string;
    ogDescription?: string;
    author?: string;
    publishedDate?: string;
    lastModified?: string;
  };
  scrapedAt: Date;
  statusCode: number;
}

export interface WebSearchResult {
  url: string;
  title: string;
  snippet: string;
  source: string;
  archived: boolean;
  fork: boolean;
  pushedAt: string | null;
  readme?: string;
}

/** Only the fixed GitHub API origin, never a URL from repository content. */
async function readmeExcerpt(repo: string): Promise<string | undefined> {
  if (!/^[\w-]+\/[\w.-]+$/.test(repo) || /\/\.{1,2}$/.test(repo)) return;
  try {
    // The raw host has no hourly API quota, so evidence does not vanish mid-run.
    const response = await fetch(`https://raw.githubusercontent.com/${repo}/HEAD/README.md`, {
      headers: { 'User-Agent': 'AwesomeListBot/1.0' },
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok || !response.body) {
      await response.body?.cancel();
      return;
    }
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let text = '';
    try {
      while (text.length < 2400) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
      }
    } finally {
      await reader.cancel();
    }
    return text.slice(0, 2400).trim() || undefined;
  } catch {
    // Missing or rate-limited README: only the API description is evidence.
    return;
  }
}

interface SourceCredibility {
  score: number; // 0-100
  factors: {
    domainTrust: number;
    hasHttps: boolean;
    hasAuthor: boolean;
    hasDate: boolean;
    contentLength: number;
  };
  warnings: string[];
}

// Domain trust scores (higher = more trusted)
const DOMAIN_TRUST_SCORES: Record<string, number> = {
  'github.com': 95,
  'stackoverflow.com': 90,
  'developer.mozilla.org': 95,
  'arxiv.org': 90,
  'medium.com': 60,
  'dev.to': 70,
  'wikipedia.org': 85,
  'reddit.com': 55,
  'hackernews.com': 75,
  'techcrunch.com': 70,
  'wired.com': 75,
  'arstechnica.com': 80,
  'theverge.com': 70,
  'smashingmagazine.com': 80,
  'css-tricks.com': 85,
  'nodejs.org': 95,
  'reactjs.org': 95,
  'vuejs.org': 95,
};

export class WebResearchService {
  private static instance: WebResearchService;
  private scrapeCache: Map<string, { content: ScrapedContent; expiry: number }> = new Map();
  private readonly CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours
  private readonly SCRAPE_TIMEOUT = 15000; // 15 seconds
  private readonly MAX_CONTENT_LENGTH = 100000; // 100KB text
  private lastRequestTime = 0;
  private readonly MIN_REQUEST_DELAY = 500; // 500ms between requests
  private lastSearchRequestTime = 0;
  private readonly SEARCH_REQUEST_DELAY = 6500; // unauthenticated GitHub Search: 10 requests/minute

  private constructor() {}

  public static getInstance(): WebResearchService {
    if (!WebResearchService.instance) {
      WebResearchService.instance = new WebResearchService();
    }
    return WebResearchService.instance;
  }

  /** Search GitHub's official REST API without depending on the Agent SDK's WebSearch tool. */
  public async searchPrimarySources(query: string, limit = 10, isKnown: (url: string) => boolean = () => false): Promise<WebSearchResult[]> {
    const q = query.trim();
    if (!q) throw new Error('query is required');
    if (q.length > 500) throw new Error('query must be at most 500 characters');
    const take = Number.isFinite(limit) ? Math.max(1, Math.min(15, Math.floor(limit))) : 10;
    const now = Date.now();
    const slot = Math.max(now, this.lastSearchRequestTime + this.SEARCH_REQUEST_DELAY);
    const waitMs = slot - now;
    // Reserve the slot before awaiting so parallel scouts cannot wake together.
    this.lastSearchRequestTime = slot;
    if (waitMs > 0) {
      await new Promise<void>((resolve) => setTimeout(resolve, waitMs));
    }
    const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&per_page=${take}`;
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'AwesomeListBot/1.0 (Research; +https://awesome.video)',
        'Accept': 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
      signal: AbortSignal.timeout(this.SCRAPE_TIMEOUT),
    });
    if (!response.ok) throw new Error(`search provider returned HTTP ${response.status}`);
    const payload: unknown = await response.json();
    if (typeof payload !== 'object' || payload === null) throw new Error('search provider returned a non-object response');
    const items: unknown[] = 'items' in payload && Array.isArray(payload.items) ? payload.items : [];
    const results: WebSearchResult[] = [];
    for (const item of items) {
      if (results.length >= take) break;
      if (typeof item !== 'object' || item === null) continue;
      const link = 'html_url' in item && typeof item.html_url === 'string' ? item.html_url : null;
      if (!link) continue;
      try {
        const parsed = new URL(link);
        const fullName = 'full_name' in item ? item.full_name : null;
        if (typeof fullName !== 'string' || parsed.href !== `https://github.com/${fullName}`) continue;
        if (!('archived' in item) || item.archived !== false || !('fork' in item) || item.fork !== false || ('disabled' in item && item.disabled)) continue;
        const description = 'description' in item && typeof item.description === 'string' ? item.description : '';
        results.push({
          url: parsed.toString(),
          title: fullName,
          snippet: description,
          source: 'github-api',
          archived: Boolean(item.archived),
          fork: Boolean(item.fork),
          pushedAt: 'pushed_at' in item && typeof item.pushed_at === 'string' ? item.pushed_at : null,
        });
      } catch {
        // Ignore malformed result links rather than failing the whole search.
      }
    }
    // Bound extra requests and context per search, even on broad queries.
    await Promise.all(results.filter(result => !isKnown(result.url)).slice(0, 5).map(async result => {
      result.readme = await readmeExcerpt(result.title);
    }));
    return results;
  }

  /**
   * Scrape a URL and extract content with caching
   */
  public async scrapeUrl(url: string, forceRefresh = false): Promise<ScrapedContent | null> {
    // Check cache first
    if (!forceRefresh) {
      const cached = this.scrapeCache.get(url);
      if (cached && cached.expiry > Date.now()) {
        return cached.content;
      }
    }

    // Apply rate limiting
    await this.applyRateLimit();

    try {
      const response = await fetch(url, {
        headers: {
          'User-Agent': 'AwesomeListBot/1.0 (Research; +https://awesome-list.example.com)',
          'Accept': 'text/html,application/xhtml+xml',
        },
        signal: AbortSignal.timeout(this.SCRAPE_TIMEOUT),
      });

      if (!response.ok) {
        return {
          url,
          title: '',
          description: '',
          content: '',
          metadata: {},
          scrapedAt: new Date(),
          statusCode: response.status,
        };
      }

      const html = await response.text();
      const $ = cheerio.load(html);

      // Extract metadata
      const content: ScrapedContent = {
        url,
        title: $('title').text().trim() || $('h1').first().text().trim() || '',
        description: $('meta[name="description"]').attr('content') ||
                     $('meta[property="og:description"]').attr('content') || '',
        content: this.extractMainContent($, html),
        metadata: {
          ogImage: $('meta[property="og:image"]').attr('content'),
          ogTitle: $('meta[property="og:title"]').attr('content'),
          ogDescription: $('meta[property="og:description"]').attr('content'),
          author: $('meta[name="author"]').attr('content') ||
                  $('[rel="author"]').text().trim(),
          publishedDate: $('meta[property="article:published_time"]').attr('content') ||
                         $('time[datetime]').attr('datetime'),
          lastModified: response.headers.get('last-modified') || undefined,
        },
        scrapedAt: new Date(),
        statusCode: response.status,
      };

      // Cache the result
      this.scrapeCache.set(url, {
        content,
        expiry: Date.now() + this.CACHE_TTL,
      });

      return content;
    } catch (error: any) {
      logger.error(`Failed to scrape ${url}:`, error.message);
      return null;
    }
  }

  /**
   * Extract main content from HTML
   */
  private extractMainContent($: cheerio.CheerioAPI, html: string): string {
    // Remove scripts, styles, nav, footer, etc.
    $('script, style, nav, footer, header, aside, .sidebar, .comments, .ads').remove();

    // Try to find main content area
    let content = $('main').text() ||
                  $('article').text() ||
                  $('[role="main"]').text() ||
                  $('body').text();

    // Clean up whitespace
    content = content.replace(/\s+/g, ' ').trim();

    // Truncate if too long
    if (content.length > this.MAX_CONTENT_LENGTH) {
      content = content.substring(0, this.MAX_CONTENT_LENGTH) + '...';
    }

    return content;
  }

  /**
   * Validate source credibility
   */
  public validateSourceCredibility(url: string, content: ScrapedContent): SourceCredibility {
    const warnings: string[] = [];
    let domainTrust = 50; // Default

    try {
      const parsedUrl = new URL(url);
      const domain = parsedUrl.hostname.replace('www.', '');

      // Check domain trust
      for (const [trustedDomain, score] of Object.entries(DOMAIN_TRUST_SCORES)) {
        if (domain === trustedDomain || domain.endsWith(`.${trustedDomain}`)) {
          domainTrust = score;
          break;
        }
      }

      const hasHttps = parsedUrl.protocol === 'https:';
      const hasAuthor = !!content.metadata.author;
      const hasDate = !!content.metadata.publishedDate;
      const contentLength = content.content.length;

      if (!hasHttps) warnings.push('Not served over HTTPS');
      if (!hasAuthor) warnings.push('No author attribution');
      if (!hasDate) warnings.push('No publication date');
      if (contentLength < 500) warnings.push('Very short content');

      // Calculate overall score
      let score = domainTrust;
      if (!hasHttps) score -= 10;
      if (!hasAuthor) score -= 5;
      if (!hasDate) score -= 5;
      if (contentLength < 500) score -= 10;

      return {
        score: Math.max(0, Math.min(100, score)),
        factors: {
          domainTrust,
          hasHttps,
          hasAuthor,
          hasDate,
          contentLength,
        },
        warnings,
      };
    } catch (error) {
      return {
        score: 0,
        factors: {
          domainTrust: 0,
          hasHttps: false,
          hasAuthor: false,
          hasDate: false,
          contentLength: 0,
        },
        warnings: ['Invalid URL'],
      };
    }
  }

  /**
   * Check if URL respects robots.txt (basic check)
   */
  public async checkRobotsTxt(url: string): Promise<boolean> {
    try {
      const parsedUrl = new URL(url);
      const robotsUrl = `${parsedUrl.origin}/robots.txt`;

      const response = await fetch(robotsUrl, {
        signal: AbortSignal.timeout(5000),
      });

      if (!response.ok) return true; // No robots.txt = allowed

      const robotsTxt = await response.text();
      const userAgentSection = robotsTxt.toLowerCase().includes('user-agent: *');
      const disallowAll = robotsTxt.toLowerCase().includes('disallow: /');

      // Very basic check - if disallow all for *, respect it
      if (userAgentSection && disallowAll) {
        return false;
      }

      return true;
    } catch {
      return true; // On error, assume allowed
    }
  }

  /**
   * Apply rate limiting between requests
   */
  private async applyRateLimit(): Promise<void> {
    const timeSinceLastRequest = Date.now() - this.lastRequestTime;
    if (timeSinceLastRequest < this.MIN_REQUEST_DELAY) {
      await new Promise(resolve =>
        setTimeout(resolve, this.MIN_REQUEST_DELAY - timeSinceLastRequest)
      );
    }
    this.lastRequestTime = Date.now();
  }

  /**
   * Clear the scrape cache
   */
  public clearCache(): void {
    this.scrapeCache.clear();
  }

  /**
   * Get cache statistics
   */
  public getCacheStats(): { size: number; oldestEntry: Date | null } {
    let oldest: Date | null = null;
    for (const entry of Array.from(this.scrapeCache.values())) {
      const scrapedAt = entry.content.scrapedAt;
      if (!oldest || scrapedAt < oldest) {
        oldest = scrapedAt;
      }
    }
    return {
      size: this.scrapeCache.size,
      oldestEntry: oldest,
    };
  }
}

export const webResearchService = WebResearchService.getInstance();
