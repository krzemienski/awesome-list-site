import { safeFetch } from './safeFetch';
import * as cheerio from 'cheerio';
import { encode } from 'blurhash';
import sharp from 'sharp';

export interface UrlMetadata {
  title?: string;
  description?: string;
  ogImage?: string;
  ogImageBlurhash?: string;
  ogTitle?: string;
  ogDescription?: string;
  twitterCard?: string;
  twitterImage?: string;
  favicon?: string;
  author?: string;
  publishedDate?: string;
  keywords?: string[];
  /** Opening text of the page's main content, for the enrichment agent only. Never stored. */
  excerpt?: string;
  /** Where the page was finally read from. Never stored. */
  finalUrl?: string;
  error?: string;
}

export async function fetchUrlMetadata(url: string, timeout: number = 10000): Promise<UrlMetadata> {
  try {
    // Validate URL
    const urlObj = new URL(url);
    if (!['http:', 'https:'].includes(urlObj.protocol)) {
      return { error: 'Invalid protocol - only HTTP/HTTPS supported' };
    }

    const response = await safeFetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AwesomeVideoBot/1.0; +https://awesome.video)',
        'Accept': 'text/html,application/xhtml+xml',
      },
      timeout,
      maxBytes: 5 * 1024 * 1024 // 5MB max
    });

    if (!response.ok) {
      return { error: `HTTP ${response.status}: ${response.statusText}` };
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('text/html')) {
      return { error: `Not HTML content: ${contentType}` };
    }

    const html = response.body.toString('utf8');
    return { ...await parseHtmlMetadata(html, response.url), finalUrl: response.url };

  } catch (error: unknown) {
    if (error instanceof Error && error.name === 'AbortError') {
      return { error: 'Request timeout' };
    }
    return { error: error instanceof Error ? error.message : 'Unknown error' };
  }
}

async function generateBlurhash(imageUrl: string): Promise<string | undefined> {
  try {
    const response = await safeFetch(imageUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AwesomeVideoBot/1.0; +https://awesome.video)',
      },
      timeout: 5000,
      maxBytes: 2 * 1024 * 1024 // 2MB max for images
    });

    if (!response.ok) {
      return undefined;
    }

    const buffer = response.body;

    // Resize image to 32x32 for blurhash generation
    const { data, info } = await sharp(buffer)
      .resize(32, 32, { fit: 'cover' })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    // Generate blurhash (4x3 components for balance between quality and size)
    const blurhash = encode(
      new Uint8ClampedArray(data),
      info.width,
      info.height,
      4,
      3
    );

    return blurhash;
  } catch (error) {
    // Silently fail - blurhash is optional enhancement
    return undefined;
  }
}

const EXCERPT_LENGTH = 1500;

function readExcerpt($: cheerio.CheerioAPI): string | undefined {
  const main = ['article.markdown-body', 'article', 'main', '[role="main"]', 'body']
    .map(selector => $(selector).first()).find(node => node.length > 0);
  if (!main) return undefined;
  const content = main.clone();
  content.find('script, style, noscript, svg, nav, header, footer, form, button, template').remove();
  // Block text would otherwise run together ("InstallUsage").
  content.find('p, li, h1, h2, h3, h4, tr, div, br').append(' ');
  const text = content.text().replace(/\s+/g, ' ').trim();
  return text ? text.slice(0, EXCERPT_LENGTH) : undefined;
}

async function parseHtmlMetadata(html: string, baseUrl: string): Promise<UrlMetadata> {
  const $ = cheerio.load(html);
  const metadata: UrlMetadata = {};

  // Basic metadata
  metadata.title = $('title').first().text().trim() || undefined;
  metadata.description = $('meta[name="description"]').attr('content')?.trim() || undefined;
  metadata.author = $('meta[name="author"]').attr('content')?.trim() || undefined;
  
  const keywordsContent = $('meta[name="keywords"]').attr('content');
  metadata.keywords = keywordsContent 
    ? keywordsContent.split(',').map(k => k.trim()).filter(Boolean)
    : undefined;

  // Open Graph
  metadata.ogTitle = $('meta[property="og:title"]').attr('content')?.trim() || undefined;
  metadata.ogDescription = $('meta[property="og:description"]').attr('content')?.trim() || undefined;
  metadata.ogImage = $('meta[property="og:image"]').attr('content')?.trim() || undefined;

  // Twitter Card
  metadata.twitterCard = $('meta[name="twitter:card"]').attr('content')?.trim() || undefined;
  metadata.twitterImage = $('meta[name="twitter:image"]').attr('content')?.trim() || undefined;

  // Favicon
  const favicon = $('link[rel="icon"]').attr('href') || $('link[rel="shortcut icon"]').attr('href');
  if (favicon) {
    metadata.favicon = new URL(favicon, baseUrl).href;
  }

  // Relative to absolute URLs for images
  if (metadata.ogImage && !metadata.ogImage.startsWith('http')) {
    metadata.ogImage = new URL(metadata.ogImage, baseUrl).href;
  }
  if (metadata.twitterImage && !metadata.twitterImage.startsWith('http')) {
    metadata.twitterImage = new URL(metadata.twitterImage, baseUrl).href;
  }

  metadata.excerpt = readExcerpt($);

  // Generate blurhash for OG image (prefer ogImage, fallback to twitterImage)
  const imageUrl = metadata.ogImage || metadata.twitterImage;
  if (imageUrl) {
    metadata.ogImageBlurhash = await generateBlurhash(imageUrl);
  }

  return metadata;
}
