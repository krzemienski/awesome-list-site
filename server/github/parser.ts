import { Resource } from "@shared/schema";
import { load as loadYaml } from "js-yaml";
import { mapCategoryName } from "@shared/categoryMapping";
import { isJunkResource, humanizeTitle, sanitizeDescription, decodeHtmlEntities } from "./importHygiene";
import { createLogger } from "../lib/logger";

const logger = createLogger("github");

/**
 * Parser for awesome list README files
 * Supports various awesome list formats and extracts resources in a structured format
 */

interface ParsedResource {
  title: string;
  url: string;
  description: string;
  category: string;
  subcategory?: string;
  subSubcategory?: string;
}

interface ParsedAwesomeList {
  title: string;
  description: string;
  badges: string[];
  resources: ParsedResource[];
  /** README line numbers of bulleted link entries that no pattern matched. */
  unreadLines: number[];
  metadata: {
    license?: string;
    contributors?: string[];
    lastUpdated?: string;
  };
}

export class AwesomeListParser {
  private content: string;
  private lines: string[];

  constructor(content: string) {
    this.content = content;
    this.lines = content.split('\n');
  }

  /**
   * Parse the awesome list README content
   */
  parse(): ParsedAwesomeList {
    const result: ParsedAwesomeList = {
      title: this.extractTitle(),
      description: this.extractDescription(),
      badges: this.extractBadges(),
      resources: [],
      unreadLines: [],
      metadata: this.extractMetadata()
    };

    // Parse resources with their categories
    result.resources = this.extractResources(result.unreadLines);

    return result;
  }

  /**
   * Extract the main title from the README
   */
  private extractTitle(): string {
    const titleLine = this.lines.find(line => line.startsWith('# '));
    if (titleLine) {
      return titleLine.replace(/^# /, '').replace(/^Awesome /, '').trim();
    }
    return 'Untitled List';
  }

  /**
   * Extract the description (usually the first paragraph after title)
   */
  private extractDescription(): string {
    let inDescription = false;
    let description = '';
    
    for (const line of this.lines) {
      if (line.startsWith('# ')) {
        inDescription = true;
        continue;
      }
      
      if (inDescription) {
        if (line.startsWith('##') || line.startsWith('---') || line.includes('badge')) {
          break;
        }
        if (line.trim()) {
          description += line + ' ';
        }
      }
    }
    
    return description.trim();
  }

  /**
   * Extract badges (awesome badge, CI badges, etc.)
   */
  private extractBadges(): string[] {
    const badges: string[] = [];
    const badgeRegex = /\[!\[([^\]]+)\]\(([^)]+)\)\]\(([^)]+)\)/g;
    
    for (const line of this.lines.slice(0, 10)) { // Check first 10 lines for badges
      let match;
      while ((match = badgeRegex.exec(line)) !== null) {
        badges.push(match[0]);
      }
    }
    
    return badges;
  }

  /**
   * Extract resources with their category hierarchy
   */
  private extractResources(unreadLines: number[]): ParsedResource[] {
    const resources: ParsedResource[] = [];
    let currentCategory = '';
    let currentSubcategory = '';
    let currentSubSubcategory = '';
    
    for (let i = 0; i < this.lines.length; i++) {
      const line = this.lines[i];
      
      // Skip table of contents and metadata sections
      if (this.isTableOfContents(line) || this.isMetadataSection(line)) {
        continue;
      }
      
      // Handle category headers
      if (line.startsWith('## ')) {
        currentCategory = line.replace(/^## /, '').trim();
        currentSubcategory = '';
        currentSubSubcategory = '';
        continue;
      }
      
      if (line.startsWith('### ')) {
        currentSubcategory = line.replace(/^### /, '').trim();
        currentSubSubcategory = '';
        continue;
      }
      
      if (line.startsWith('#### ')) {
        currentSubSubcategory = line.replace(/^#### /, '').trim();
        continue;
      }
      
      // Parse resource lines
      const resource = this.parseResourceLine(line);
      // Badge and tag-link bullets ("[![", "[[") are not entries.
      if (!resource && currentCategory && /^\s*[*-]\s+\[(?![![]).*?\]\(https?:\/\//.test(line)) {
        unreadLines.push(i + 1);
      }
      if (resource && currentCategory) {
        resources.push({
          ...resource,
          category: currentCategory,
          subcategory: currentSubcategory || undefined,
          subSubcategory: currentSubSubcategory || undefined
        });
      }
    }
    
    return resources;
  }

  /**
   * Parse a single resource line
   * Supports formats:
   * - [Name](url) - Description
   * - [Name](url) – Description  
   * - [Name](url): Description
   * - * [Name](url) - Description (with bullet)
   */
  private parseResourceLine(line: string): { title: string; url: string; description: string } | null {
    // Remove leading bullet points (both - and *) and whitespace
    const cleanLine = line.replace(/^[\s*\-]+/, '').trim();
    
    // Match [title](url) followed by separator and description
    const resourceRegex = /^\[([^\]]+)\]\(([^)]+)\)\s*[-–:]\s*(.+)$/;
    const match = cleanLine.match(resourceRegex);
    
    if (match) {
      return {
        title: match[1].trim(),
        url: match[2].trim(),
        description: match[3].trim()
      };
    }
    
    // Try without description
    const simpleRegex = /^\[([^\]]+)\]\(([^)]+)\)$/;
    const simpleMatch = cleanLine.match(simpleRegex);
    
    if (simpleMatch) {
      return {
        title: simpleMatch[1].trim(),
        url: simpleMatch[2].trim(),
        description: ''
      };
    }

    // A bulleted entry may put markers or more links before the separator, use
    // an em dash or none, or carry one level of parentheses in its URL.
    if (!/^\s*[*-]\s+\[/.test(line)) return null;
    const looseMatch = cleanLine.match(
      /^\[([^\]]+)\]\((https?:\/\/(?:[^()\s]|\([^()\s]*\))+)\)(?:\s+(.+))?$/
    );
    if (!looseMatch) return null;
    const [, title, url, rest = ''] = looseMatch;
    const separator = /(?:^|\s)[-–—:]\s+/.exec(rest);
    // Drop what precedes the separator only when it holds no prose of its own.
    const onlyMarkers = separator !== null && !/[a-z]/i.test(
      rest.slice(0, separator.index).replace(/\[[^[\]]*\]|\([^()]*\)|`[^`]*`/g, '')
    );
    return {
      title: title.trim(),
      url,
      description: (onlyMarkers ? rest.slice(separator.index + separator[0].length) : rest).trim()
    };
  }

  /**
   * Check if we're currently in the table of contents section
   * TOC is typically between "## Contents" header and the next section
   */
  private inTableOfContents = false;
  private tocEndLine = -1;
  
  private isTableOfContents(line: string): boolean {
    // Check for TOC header
    if (line.startsWith('## Contents') || line.startsWith('## Table of Contents')) {
      this.inTableOfContents = true;
      return true;
    }
    
    // If we're in TOC and hit a new section header, exit TOC
    if (this.inTableOfContents && line.startsWith('## ') && 
        !line.includes('Contents') && !line.includes('Table of Contents')) {
      this.inTableOfContents = false;
      return false;
    }
    
    // Skip TOC link lines (they link to section anchors, not external URLs)
    if (this.inTableOfContents && (line.trim().startsWith('- [') || line.trim().startsWith('* [')) && line.includes('](#')) {
      return true;
    }
    
    return false;
  }

  /**
   * Track if we're in a metadata section (License, Contributing, etc.)
   */
  private inMetadataSection = false;
  
  private isMetadataSection(line: string): boolean {
    // Check for metadata section headers
    const metadataHeaders = ['## License', '## Contributing', '## Contributors', '## Code of Conduct'];
    
    if (metadataHeaders.some(header => line.startsWith(header))) {
      this.inMetadataSection = true;
      return true;
    }
    
    // If in metadata section and hit a new content section, exit metadata
    if (this.inMetadataSection && line.startsWith('## ')) {
      const headerText = line.toLowerCase();
      const isContentSection = !['license', 'contributing', 'contributors', 'code of conduct']
        .some(meta => headerText.includes(meta));
      if (isContentSection) {
        this.inMetadataSection = false;
        return false;
      }
    }
    
    return this.inMetadataSection;
  }

  /**
   * Extract metadata from the README
   */
  private extractMetadata(): ParsedAwesomeList['metadata'] {
    const metadata: ParsedAwesomeList['metadata'] = {};
    
    // Find license section
    const licenseIndex = this.lines.findIndex(line => 
      line.toLowerCase().includes('license')
    );
    
    if (licenseIndex !== -1) {
      // Look for CC0 or other license mentions
      const licenseText = this.lines.slice(licenseIndex, licenseIndex + 5).join(' ');
      if (licenseText.toLowerCase().includes('cc0') || licenseText.toLowerCase().includes('creative commons')) {
        metadata.license = 'CC0';
      } else if (licenseText.toLowerCase().includes('mit')) {
        metadata.license = 'MIT';
      }
    }
    
    return metadata;
  }

  /**
   * Parse YAML front matter if present
   */
  private parseFrontMatter(): Record<string, any> | null {
    if (!this.content.startsWith('---')) {
      return null;
    }
    
    const endIndex = this.content.indexOf('\n---', 3);
    if (endIndex === -1) {
      return null;
    }
    
    try {
      const frontMatter = this.content.substring(3, endIndex);
      return loadYaml(frontMatter) as Record<string, any>;
    } catch (error) {
      logger.error('Error parsing front matter:', error);
      return null;
    }
  }
}

/**
 * Parse an awesome list from a URL or file content
 */
export async function parseAwesomeList(content: string): Promise<ParsedAwesomeList> {
  const parser = new AwesomeListParser(content);
  return parser.parse();
}

/**
 * Convert parsed resources to database format
 * BUG FIX: Now uses mapCategoryName to map variants to canonical categories
 */
export function convertToDbResources(parsed: ParsedAwesomeList): Partial<Resource>[] {
  return parsed.resources
    // Run3 audit R3-13: markdown nav junk ("back to top" -> "#readme") and
    // fragment/relative URLs must never become resources.
    .filter(resource => !isJunkResource(resource.title, resource.url))
    .map(resource => {
    // Normalize first to clean special characters
    const normalizedCategory = normalizeCategory(resource.category);
    const normalizedSubcategory = resource.subcategory ? normalizeCategory(resource.subcategory) : undefined;
    const normalizedSubSubcategory = resource.subSubcategory ? normalizeCategory(resource.subSubcategory) : undefined;
    
    // Then map to canonical category names
    const canonicalCategory = mapCategoryName(normalizedCategory) || normalizedCategory;
    
    return {
      // R3-25: humanize owner/repo slug titles + cap length;
      // R3-26/27: decode entities + strip emails from descriptions.
      title: humanizeTitle(resource.title),
      url: resource.url,
      description: sanitizeDescription(resource.description || ''),
      category: canonicalCategory,
      subcategory: normalizedSubcategory,
      subSubcategory: normalizedSubSubcategory,
      status: 'approved',
      githubSynced: false,
      metadata: {
        sourceList: parsed.title,
        importedAt: new Date().toISOString()
      }
    };
  });
}

/**
 * Normalize category names for consistency
 */
function normalizeCategory(category: string): string {
  // BUG-007 (run27): decode HTML entities BEFORE stripping special chars.
  // Markdown headings arrive as "Community &amp; Events"; without decoding,
  // the entity text persisted verbatim into the denormalized category
  // columns and rendered as literal "&amp;" site-wide.
  // "/" is kept: stripping it turned "iOS/tvOS" into "iOStvOS", whose slug
  // "iostvos" misses the existing "ios-tvos" node, so a re-import minted a
  // duplicate sub-subcategory.
  return decodeHtmlEntities(category)
    .replace(/[^a-zA-Z0-9\s&/-]/g, '') // Remove special characters
    .replace(/\s+/g, ' ')              // Normalize whitespace
    .trim();
}