import type { CollectionEntry } from 'astro:content';

export const BLOG_HOSTNAME = 'blog.compounds.dev';
export const BLOG_SITE_URL = `https://${BLOG_HOSTNAME}`;
export const BLOG_DESCRIPTION =
  'Compounds Blog publishes serious technical writing on AI coding agents, deterministic program analysis, evidence graphs, and impact analysis.';
export const POSITIONING_LINE =
  'The future of coding agents is not bigger swarms. It is agents grounded in deterministic evidence graphs extracted from the codebase.';

const WORDS_PER_MINUTE = 220;

export type BlogPostEntry = CollectionEntry<'posts'>;

interface PostListEntry {
  data: {
    date: Date;
    featured?: boolean;
    slug: string;
    status: string;
    title: string;
  };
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

export function getAbsoluteImageUrl(imagePath = '/blog/workflow-vs-evidence-graph.svg'): string {
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }

  return new URL(imagePath, BLOG_SITE_URL).toString();
}

export function getPostPath(slug: string): string {
  return `/${slug.replace(/^\/+|\/+$/g, '')}/`;
}

export function getCompatibilityPostPath(slug: string): string {
  return `/blog/${slug.replace(/^\/+|\/+$/g, '')}/`;
}

export function estimateReadingTime(body: string): number {
  const withoutCode = body.replace(/```[\s\S]*?```/g, ' ');
  const wordCount = withoutCode.match(/\b[\w'-]+\b/g)?.length ?? 0;

  return Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE));
}

export function sortPosts<T extends PostListEntry>(posts: readonly T[]): T[] {
  return [...posts].sort((a, b) => {
    const timestampDelta = b.data.date.getTime() - a.data.date.getTime();

    return timestampDelta === 0 ? a.data.title.localeCompare(b.data.title) : timestampDelta;
  });
}

export function getPublishedPosts<T extends PostListEntry>(posts: readonly T[]): T[] {
  return sortPosts(posts.filter((post) => post.data.status === 'published'));
}

export function getFeaturedPost<T extends PostListEntry>(posts: readonly T[]): T | undefined {
  return getPublishedPosts(posts).find((post) => post.data.featured);
}
