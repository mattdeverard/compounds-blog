import { rawBlogPosts } from './posts';
import {
  BLOG_CATEGORIES,
  BLOG_TAGS,
  type BlogCategory,
  type BlogPost,
  type BlogPostMeta,
  type BlogTableOfContentsItem,
  type BlogTag,
  PUBLICATION_STATUSES,
  type PublicationStatus,
} from './types';

export const BLOG_HOSTNAME = 'blog.compounds.dev';
export const BLOG_SITE_URL = `https://${BLOG_HOSTNAME}`;

const FRONTMATTER_DELIMITER = '---';
const MARKDOWN_URL_PATTERN = /(!?)\[([^\]\n]+)]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const SAFE_IMAGE_PROTOCOLS = new Set(['http:', 'https:']);
const SAFE_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const WORDS_PER_MINUTE = 220;

// Pattern: frontend-security, anti-patterns-stringly-typed

type FrontmatterRecord = Record<string, unknown>;

function countWords(markdown: string): number {
  const withoutCode = markdown.replace(/```[\s\S]*?```/g, ' ');
  const words = withoutCode.match(/\b[\w'-]+\b/g);

  return words?.length ?? 0;
}

function isOneOf<T extends readonly string[]>(value: unknown, allowed: T): value is T[number] {
  return typeof value === 'string' && allowed.includes(value);
}

function isRecord(value: unknown): value is FrontmatterRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseFrontmatter(rawMdx: string): { body: string; meta: BlogPostMeta } {
  if (!rawMdx.startsWith(`${FRONTMATTER_DELIMITER}\n`)) {
    throw new Error('Blog post must start with a JSON frontmatter block.');
  }

  const closingIndex = rawMdx.indexOf(
    `\n${FRONTMATTER_DELIMITER}`,
    FRONTMATTER_DELIMITER.length + 1,
  );

  if (closingIndex === -1) {
    throw new Error('Blog post frontmatter block is missing a closing delimiter.');
  }

  const frontmatterText = rawMdx.slice(FRONTMATTER_DELIMITER.length, closingIndex).trim();
  const body = rawMdx.slice(closingIndex + FRONTMATTER_DELIMITER.length + 1).trim();
  const parsed: unknown = JSON.parse(frontmatterText);

  if (!isRecord(parsed)) {
    throw new Error('Blog post frontmatter must be a JSON object.');
  }

  const title = readRequiredString(parsed, 'title');
  const slug = readOptionalString(parsed, 'slug') ?? createSlug(title);
  const date = readRequiredString(parsed, 'date');

  validateSlug(slug);
  validateDate(date);

  return {
    body: sanitizeMarkdownUrls(body),
    meta: {
      authorId: readRequiredString(parsed, 'authorId'),
      category: readRequiredCategory(parsed),
      date,
      description: readRequiredString(parsed, 'description'),
      featured: readOptionalBoolean(parsed, 'featured'),
      image: readOptionalImage(parsed),
      slug,
      status: readRequiredStatus(parsed),
      tags: readRequiredTags(parsed),
      title,
    },
  };
}

function readOptionalBoolean(
  meta: FrontmatterRecord,
  fieldName: keyof BlogPostMeta,
): boolean | undefined {
  const value = meta[fieldName];

  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== 'boolean') {
    throw new Error(`Blog post frontmatter field "${String(fieldName)}" must be a boolean.`);
  }

  return value;
}

function readOptionalImage(meta: FrontmatterRecord): string | undefined {
  const image = readOptionalString(meta, 'image');

  if (image === undefined) {
    return undefined;
  }

  if (!resolveSafeMarkdownUrl(image, SAFE_IMAGE_PROTOCOLS)) {
    throw new Error('Blog post frontmatter field "image" must use a safe URL.');
  }

  return image;
}

function readOptionalString(
  meta: FrontmatterRecord,
  fieldName: keyof BlogPostMeta,
): string | undefined {
  const value = meta[fieldName];

  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(
      `Blog post frontmatter field "${String(fieldName)}" must be a non-empty string.`,
    );
  }

  return value.trim();
}

function readRequiredCategory(meta: FrontmatterRecord): BlogCategory {
  const value = meta.category;

  if (!isOneOf(value, BLOG_CATEGORIES)) {
    throw new Error(
      `Blog post frontmatter field "category" must be one of: ${BLOG_CATEGORIES.join(', ')}.`,
    );
  }

  return value;
}

function readRequiredStatus(meta: FrontmatterRecord): PublicationStatus {
  const value = meta.status;

  if (!isOneOf(value, PUBLICATION_STATUSES)) {
    throw new Error(
      `Blog post frontmatter field "status" must be one of: ${PUBLICATION_STATUSES.join(', ')}.`,
    );
  }

  return value;
}

function readRequiredString(meta: FrontmatterRecord, fieldName: keyof BlogPostMeta): string {
  const value = meta[fieldName];

  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(
      `Blog post frontmatter field "${String(fieldName)}" must be a non-empty string.`,
    );
  }

  return value.trim();
}

function readRequiredTags(meta: FrontmatterRecord): BlogTag[] {
  const value = meta.tags;

  if (!Array.isArray(value) || value.length === 0) {
    throw new Error('Blog post frontmatter field "tags" must be a non-empty array.');
  }

  return value.map(tag => {
    if (!isOneOf(tag, BLOG_TAGS)) {
      throw new Error(`Blog post tag "${String(tag)}" is not in the supported taxonomy.`);
    }

    return tag;
  });
}

function validateDate(date: string): void {
  const timestamp = Date.parse(date);

  if (Number.isNaN(timestamp)) {
    throw new Error(`Blog post date "${date}" must be a valid ISO date.`);
  }
}

function validateSlug(slug: string): void {
  if (!SLUG_PATTERN.test(slug)) {
    throw new Error(`Blog post slug "${slug}" must be lowercase kebab case.`);
  }
}

export function buildCanonicalUrl(pathname: string): string {
  const cleanPathname = pathname.trim() || '/';
  const prefixedPathname = cleanPathname.startsWith('/') ? cleanPathname : `/${cleanPathname}`;
  const normalizedPathname =
    prefixedPathname === '/' || prefixedPathname.includes('.')
      ? prefixedPathname
      : `${prefixedPathname.replace(/\/+$/u, '')}/`;

  return new URL(normalizedPathname, BLOG_SITE_URL).toString();
}

export function createHeadingId(title: string): string {
  return title
    .toLowerCase()
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function createSlug(title: string): string {
  const slug = createHeadingId(title);

  if (!slug) {
    throw new Error('Blog post slug could not be generated from title.');
  }

  return slug;
}

export function extractTableOfContents(markdown: string): BlogTableOfContentsItem[] {
  const items: BlogTableOfContentsItem[] = [];
  let isInCodeBlock = false;

  for (const line of markdown.split('\n')) {
    if (line.trim().startsWith('```')) {
      isInCodeBlock = !isInCodeBlock;
      continue;
    }

    if (isInCodeBlock) {
      continue;
    }

    const headingMatch = /^(#{2,3})\s+(.+)$/.exec(line);

    if (!headingMatch) {
      continue;
    }

    const [, marker, rawTitle] = headingMatch;
    const title = rawTitle.trim();

    items.push({
      id: createHeadingId(title),
      level: marker.length as 2 | 3,
      title,
    });
  }

  return items;
}

function isSafeLocalUrl(url: string): boolean {
  return (url.startsWith('/') && !url.startsWith('//')) || url.startsWith('#');
}

function hasControlCharacters(value: string): boolean {
  return [...value].some(character => {
    const codePoint = character.codePointAt(0) ?? 0;

    return codePoint <= 31 || codePoint === 127;
  });
}

function resolveSafeMarkdownUrl(rawUrl: string, allowedProtocols: ReadonlySet<string>) {
  const trimmedUrl = rawUrl.trim();

  if (!trimmedUrl || hasControlCharacters(trimmedUrl)) {
    return null;
  }

  if (isSafeLocalUrl(trimmedUrl)) {
    return trimmedUrl;
  }

  try {
    const url = new URL(trimmedUrl);

    return allowedProtocols.has(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

export function sanitizeMarkdownUrls(markdown: string): string {
  return markdown.replace(MARKDOWN_URL_PATTERN, (match, marker, label, rawUrl) => {
    const allowedProtocols = marker === '!' ? SAFE_IMAGE_PROTOCOLS : SAFE_LINK_PROTOCOLS;
    const safeUrl = resolveSafeMarkdownUrl(rawUrl, allowedProtocols);

    if (!safeUrl) {
      return label;
    }

    return `${marker}[${label}](${safeUrl})`;
  });
}

export function getAllPosts(rawSources: readonly string[] = rawBlogPosts): BlogPost[] {
  return parseBlogPosts(rawSources);
}

export function getFeaturedPost(
  rawSources: readonly string[] = rawBlogPosts,
): BlogPost | undefined {
  return getPublishedPosts(rawSources).find(post => post.meta.featured);
}

export function getPostBySlug(
  slug: string,
  rawSources: readonly string[] = rawBlogPosts,
): BlogPost | undefined {
  return getPublishedPosts(rawSources).find(post => post.meta.slug === slug);
}

export function getPublishedPosts(rawSources: readonly string[] = rawBlogPosts): BlogPost[] {
  return getAllPosts(rawSources).filter(post => post.meta.status === 'published');
}

export function isBlogHost(hostname: string): boolean {
  return hostname.toLowerCase() === BLOG_HOSTNAME;
}

export function parseBlogPost(rawMdx: string): BlogPost {
  const { body, meta } = parseFrontmatter(rawMdx);

  return {
    body,
    canonicalUrl: buildCanonicalUrl(`/${meta.slug}/`),
    meta,
    readingTimeMinutes: Math.max(1, Math.ceil(countWords(body) / WORDS_PER_MINUTE)),
    tableOfContents: extractTableOfContents(body),
  };
}

export function parseBlogPosts(rawSources: readonly string[]): BlogPost[] {
  const posts = rawSources.map(parseBlogPost);
  const slugs = new Set<string>();
  let featuredCount = 0;

  for (const post of posts) {
    if (slugs.has(post.meta.slug)) {
      throw new Error(`Duplicate blog post slug "${post.meta.slug}".`);
    }

    slugs.add(post.meta.slug);

    if (post.meta.status === 'published' && post.meta.featured) {
      featuredCount += 1;
    }
  }

  if (featuredCount > 1) {
    throw new Error('Only one published blog post may be marked as featured.');
  }

  return [...posts].sort((a, b) => {
    const timestampDelta = Date.parse(b.meta.date) - Date.parse(a.meta.date);

    return timestampDelta === 0 ? a.meta.title.localeCompare(b.meta.title) : timestampDelta;
  });
}
