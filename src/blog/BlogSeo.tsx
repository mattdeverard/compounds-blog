import { useEffect } from 'react';

import { BLOG_SITE_URL, buildCanonicalUrl } from './blogContent';
import type { BlogAuthor, BlogPost } from './types';

const MANAGED_ATTRIBUTE = 'data-blog-seo';
const RSS_URL = buildCanonicalUrl('/rss.xml');
const DEFAULT_IMAGE = `${BLOG_SITE_URL}/favicon.svg`;

interface BlogSeoProps {
  article?: {
    author: BlogAuthor;
    post: BlogPost;
  };
  canonicalUrl: string;
  description: string;
  image?: string;
  title: string;
}

function resolveImageUrl(image?: string): string {
  return new URL(image ?? DEFAULT_IMAGE, BLOG_SITE_URL).toString();
}

function setManagedLink(rel: string, href: string, attributes: Record<string, string> = {}): void {
  let element = document.head.querySelector<HTMLLinkElement>(
    `link[rel="${rel}"][${MANAGED_ATTRIBUTE}]`,
  );

  if (!element) {
    element = document.createElement('link');
    element.rel = rel;
    element.setAttribute(MANAGED_ATTRIBUTE, 'true');
    document.head.appendChild(element);
  }

  element.href = href;
  Object.entries(attributes).forEach(([name, value]) => element?.setAttribute(name, value));
}

function setManagedMeta(attribute: 'name' | 'property', key: string, content: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(
    `meta[${attribute}="${key}"][${MANAGED_ATTRIBUTE}]`,
  );

  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    element.setAttribute(MANAGED_ATTRIBUTE, 'true');
    document.head.appendChild(element);
  }

  element.content = content;
}

function setStructuredData(article: BlogSeoProps['article'], canonicalUrl: string): void {
  const existing = document.head.querySelector<HTMLScriptElement>(
    `script[type="application/ld+json"][${MANAGED_ATTRIBUTE}]`,
  );

  existing?.remove();

  if (!article) {
    return;
  }

  const { author, post } = article;
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.setAttribute(MANAGED_ATTRIBUTE, 'true');
  script.text = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    articleSection: post.meta.category,
    author: {
      '@type': 'Organization',
      name: author.name,
      url: author.url,
    },
    dateModified: post.meta.date,
    datePublished: post.meta.date,
    description: post.meta.description,
    headline: post.meta.title,
    keywords: post.meta.tags.join(', '),
    mainEntityOfPage: canonicalUrl,
    publisher: {
      '@type': 'Organization',
      name: 'Compounds',
      url: 'https://compounds.dev',
    },
    url: canonicalUrl,
  });
  document.head.appendChild(script);
}

export function BlogSeo(props: BlogSeoProps) {
  const { article, canonicalUrl, description, image, title } = props;
  const resolvedImage = resolveImageUrl(image);

  useEffect(() => {
    const previousTitle = document.title;

    document.title = title;
    setManagedMeta('name', 'description', description);
    setManagedMeta('name', 'twitter:card', 'summary_large_image');
    setManagedMeta('name', 'twitter:description', description);
    setManagedMeta('name', 'twitter:image', resolvedImage);
    setManagedMeta('name', 'twitter:title', title);
    setManagedMeta('property', 'og:description', description);
    setManagedMeta('property', 'og:image', resolvedImage);
    setManagedMeta('property', 'og:site_name', 'Compounds Blog');
    setManagedMeta('property', 'og:title', title);
    setManagedMeta('property', 'og:type', article ? 'article' : 'website');
    setManagedMeta('property', 'og:url', canonicalUrl);
    setManagedLink('canonical', canonicalUrl);
    setManagedLink('alternate', RSS_URL, {
      title: 'Compounds Blog RSS',
      type: 'application/rss+xml',
    });
    setStructuredData(article, canonicalUrl);

    return (): void => {
      document.title = previousTitle;
      document.head.querySelectorAll(`[${MANAGED_ATTRIBUTE}]`).forEach(element => {
        element.remove();
      });
    };
  }, [article, canonicalUrl, description, resolvedImage, title]);

  return (
    <span aria-live="polite" className="sr-only">
      {title}
    </span>
  );
}
