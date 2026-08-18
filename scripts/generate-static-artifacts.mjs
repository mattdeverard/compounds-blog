import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createServer } from 'vite';

function resolveProjectRoot() {
  try {
    return path.resolve(fileURLToPath(new URL('..', import.meta.url)));
  } catch {
    return process.cwd();
  }
}

const PROJECT_ROOT = resolveProjectRoot();
const DEFAULT_OUTPUT_DIR = path.join(PROJECT_ROOT, 'dist');
const DEFAULT_IMAGE_PATH = '/favicon.svg';
const BLOG_INDEX_DESCRIPTION =
  'Serious technical writing from Compounds on deterministic code intelligence, evidence graphs, impact analysis, and agent infrastructure.';
const BLOG_INDEX_TITLE = 'Compounds Blog | Deterministic Code Intelligence';
const RSS_TITLE = 'Compounds Blog';
const RSS_DESCRIPTION =
  'Technical essays on graph engineering, coding agents, program analysis, evidence graphs, and impact analysis.';
const ROOT_ELEMENT_PATTERN = /<div\s+id=(["'])root\1\s*>\s*<\/div>/i;
const SAFE_IMAGE_PROTOCOLS = new Set(['http:', 'https:']);
const SAFE_LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:']);

const htmlEscapeMap = new Map([
  ['&', '&amp;'],
  ['<', '&lt;'],
  ['>', '&gt;'],
  ['"', '&quot;'],
  ["'", '&#39;'],
]);

const xmlEscapeMap = new Map([
  ['&', '&amp;'],
  ['<', '&lt;'],
  ['>', '&gt;'],
  ['"', '&quot;'],
  ["'", '&apos;'],
]);

function escapeWithMap(value, escapeMap) {
  return String(value).replace(/[&<>"']/g, character => escapeMap.get(character));
}

export function escapeHtml(value) {
  return escapeWithMap(value, htmlEscapeMap);
}

export function escapeXml(value) {
  return escapeWithMap(value, xmlEscapeMap);
}

function normalizeSiteUrl(siteUrl) {
  const url = new URL(siteUrl);

  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error(`Blog site URL uses an unsupported protocol: ${url.protocol}`);
  }

  url.hash = '';
  url.search = '';
  url.pathname = url.pathname.replace(/\/+$/u, '');

  return url.toString().replace(/\/$/u, '');
}

export function createCanonicalUrlBuilder(siteUrl) {
  const normalizedSiteUrl = normalizeSiteUrl(siteUrl);

  return pathname => {
    const cleanPathname = pathname.trim() || '/';
    const prefixedPathname = cleanPathname.startsWith('/') ? cleanPathname : `/${cleanPathname}`;
    const normalizedPathname =
      prefixedPathname === '/' || prefixedPathname.includes('.')
        ? prefixedPathname
        : `${prefixedPathname.replace(/\/+$/u, '')}/`;

    return new URL(normalizedPathname, normalizedSiteUrl).toString();
  };
}

function resolveImageUrl(imagePath, siteUrl) {
  const imageUrl = new URL(imagePath || DEFAULT_IMAGE_PATH, siteUrl);

  if (!SAFE_IMAGE_PROTOCOLS.has(imageUrl.protocol)) {
    throw new Error(`Blog image URL uses an unsupported protocol: ${imageUrl.protocol}`);
  }

  return imageUrl.toString();
}

function resolveSafeUrl(rawUrl, siteUrl, allowedProtocols) {
  const trimmedUrl = rawUrl.trim();

  if (!trimmedUrl || hasControlCharacters(trimmedUrl)) {
    return null;
  }

  if ((trimmedUrl.startsWith('/') && !trimmedUrl.startsWith('//')) || trimmedUrl.startsWith('#')) {
    return trimmedUrl;
  }

  try {
    const url = new URL(trimmedUrl, siteUrl);

    return allowedProtocols.has(url.protocol) ? url.toString() : null;
  } catch {
    return null;
  }
}

function hasControlCharacters(value) {
  return [...value].some(character => {
    const codePoint = character.codePointAt(0) ?? 0;

    return codePoint <= 31 || codePoint === 127;
  });
}

function toRssDate(isoDate) {
  const timestamp = Date.parse(isoDate);

  if (Number.isNaN(timestamp)) {
    throw new Error(`Cannot render RSS date from invalid ISO date: ${isoDate}`);
  }

  return new Date(timestamp).toUTCString();
}

function assertPublishedPosts(posts) {
  const publishedPosts = posts.filter(post => post.meta.status === 'published');

  if (publishedPosts.length === 0) {
    throw new Error('Blog artifact generation requires at least one published post.');
  }

  return publishedPosts;
}

function buildJsonLdScript(data) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');

  return `<script type="application/ld+json">${json}</script>`;
}

function buildMetaTag(attribute, key, content) {
  return `<meta ${attribute}="${escapeHtml(key)}" content="${escapeHtml(content)}" />`;
}

function buildLinkTag(attributes) {
  const renderedAttributes = Object.entries(attributes)
    .map(([key, value]) => `${escapeHtml(key)}="${escapeHtml(value)}"`)
    .join(' ');

  return `<link ${renderedAttributes} />`;
}

function createFallbackHeadingId(title) {
  return title
    .toLowerCase()
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function sanitizeLanguageClass(language) {
  const normalizedLanguage = language
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '');

  return normalizedLanguage ? ` class="language-${escapeHtml(normalizedLanguage)}"` : '';
}

function renderInlineMarkdown(text, siteUrl) {
  const markdownLinkPattern = /(!?)\[([^\]\n]+)]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let rendered = '';
  let lastIndex = 0;

  for (const match of text.matchAll(markdownLinkPattern)) {
    const matchIndex = match.index ?? 0;
    const [, marker, label, rawUrl] = match;

    rendered += escapeHtml(text.slice(lastIndex, matchIndex));

    if (marker === '!') {
      const safeImageUrl = resolveSafeUrl(rawUrl, siteUrl, SAFE_IMAGE_PROTOCOLS);
      rendered += safeImageUrl
        ? `<img src="${escapeHtml(safeImageUrl)}" alt="${escapeHtml(label)}" loading="lazy" />`
        : escapeHtml(label);
    } else {
      const safeLinkUrl = resolveSafeUrl(rawUrl, siteUrl, SAFE_LINK_PROTOCOLS);
      rendered += safeLinkUrl
        ? `<a href="${escapeHtml(safeLinkUrl)}">${escapeHtml(label)}</a>`
        : escapeHtml(label);
    }

    lastIndex = matchIndex + match[0].length;
  }

  return rendered + escapeHtml(text.slice(lastIndex));
}

function renderList(items, isOrdered, siteUrl) {
  const tagName = isOrdered ? 'ol' : 'ul';
  const renderedItems = items
    .map(item => `      <li>${renderInlineMarkdown(item, siteUrl)}</li>`)
    .join('\n');

  return `    <${tagName}>\n${renderedItems}\n    </${tagName}>`;
}

function renderBlockquote(lines, siteUrl) {
  const renderedLines = lines
    .map(line => `      <p>${renderInlineMarkdown(line, siteUrl)}</p>`)
    .join('\n');

  return `    <blockquote>\n${renderedLines}\n    </blockquote>`;
}

function renderCodeBlock(lines, language) {
  return `    <pre><code${sanitizeLanguageClass(language)}>${escapeHtml(lines.join('\n'))}</code></pre>`;
}

export function renderMarkdownFallback(markdown, siteUrl) {
  const lines = markdown.split(/\r?\n/u);
  const renderedBlocks = [];
  const paragraphLines = [];
  const listItems = [];
  const blockquoteLines = [];
  let isCodeFenceOpen = false;
  let codeFenceLanguage = '';
  let codeFenceLines = [];
  let isOrderedList = false;

  const flushParagraph = () => {
    if (paragraphLines.length > 0) {
      renderedBlocks.push(`    <p>${renderInlineMarkdown(paragraphLines.join(' '), siteUrl)}</p>`);
      paragraphLines.length = 0;
    }
  };

  const flushList = () => {
    if (listItems.length > 0) {
      renderedBlocks.push(renderList(listItems, isOrderedList, siteUrl));
      listItems.length = 0;
    }
  };

  const flushBlockquote = () => {
    if (blockquoteLines.length > 0) {
      renderedBlocks.push(renderBlockquote(blockquoteLines, siteUrl));
      blockquoteLines.length = 0;
    }
  };

  const flushFlowContent = () => {
    flushParagraph();
    flushList();
    flushBlockquote();
  };

  for (const line of lines) {
    const trimmedLine = line.trim();
    const fenceMatch = /^```([A-Za-z0-9_-]*)\s*$/u.exec(trimmedLine);

    if (isCodeFenceOpen) {
      if (fenceMatch) {
        renderedBlocks.push(renderCodeBlock(codeFenceLines, codeFenceLanguage));
        isCodeFenceOpen = false;
        codeFenceLanguage = '';
        codeFenceLines = [];
      } else {
        codeFenceLines.push(line);
      }

      continue;
    }

    if (fenceMatch) {
      flushFlowContent();
      isCodeFenceOpen = true;
      codeFenceLanguage = fenceMatch[1] ?? '';
      codeFenceLines = [];
      continue;
    }

    if (!trimmedLine) {
      flushFlowContent();
      continue;
    }

    const headingMatch = /^(#{2,6})\s+(.+)$/u.exec(trimmedLine);

    if (headingMatch) {
      flushFlowContent();
      const [, marker, title] = headingMatch;
      const level = marker.length;

      renderedBlocks.push(
        `    <h${level} id="${escapeHtml(createFallbackHeadingId(title))}">${renderInlineMarkdown(title, siteUrl)}</h${level}>`,
      );
      continue;
    }

    const blockquoteMatch = /^>\s?(.*)$/u.exec(line);

    if (blockquoteMatch) {
      flushParagraph();
      flushList();
      blockquoteLines.push(blockquoteMatch[1].trim());
      continue;
    }

    const unorderedListMatch = /^[-*]\s+(.+)$/u.exec(trimmedLine);
    const orderedListMatch = /^\d+[.)]\s+(.+)$/u.exec(trimmedLine);
    const listMatch = unorderedListMatch ?? orderedListMatch;

    if (listMatch) {
      const nextIsOrderedList = Boolean(orderedListMatch);

      flushParagraph();
      flushBlockquote();

      if (listItems.length > 0 && nextIsOrderedList !== isOrderedList) {
        flushList();
      }

      isOrderedList = nextIsOrderedList;
      listItems.push(listMatch[1]);
      continue;
    }

    flushList();
    flushBlockquote();
    paragraphLines.push(trimmedLine);
  }

  if (isCodeFenceOpen) {
    renderedBlocks.push(renderCodeBlock(codeFenceLines, codeFenceLanguage));
  }

  flushFlowContent();

  return renderedBlocks.join('\n');
}

function renderTagList(tags) {
  const renderedTags = tags.map(tag => `          <li>${escapeHtml(tag)}</li>`).join('\n');

  return `        <ul aria-label="Tags">\n${renderedTags}\n        </ul>`;
}

function renderFallbackPostSummary(post) {
  return [
    '        <li>',
    '          <article>',
    `            <h3><a href="${escapeHtml(post.canonicalUrl)}">${escapeHtml(post.meta.title)}</a></h3>`,
    `            <p><time datetime="${escapeHtml(post.meta.date)}">${escapeHtml(post.meta.date)}</time> · ${escapeHtml(post.meta.category)} · ${post.readingTimeMinutes} min read</p>`,
    `            <p>${escapeHtml(post.meta.description)}</p>`,
    renderTagList(post.meta.tags),
    '          </article>',
    '        </li>',
  ].join('\n');
}

function renderBlogIndexFallback({ posts }) {
  const renderedPosts = posts.map(renderFallbackPostSummary).join('\n');

  return [
    '    <main>',
    '      <header>',
    `        <p>${escapeHtml(RSS_TITLE)}</p>`,
    `        <h1>${escapeHtml(BLOG_INDEX_TITLE)}</h1>`,
    `        <p>${escapeHtml(BLOG_INDEX_DESCRIPTION)}</p>`,
    '      </header>',
    '      <section aria-labelledby="blog-posts-heading">',
    '        <h2 id="blog-posts-heading">Articles</h2>',
    `        <ul>\n${renderedPosts}\n        </ul>`,
    '      </section>',
    '    </main>',
  ].join('\n');
}

function renderArticleFallback({ author, post, siteUrl }) {
  return [
    '    <main>',
    '      <article>',
    '        <header>',
    `          <p>${escapeHtml(post.meta.category)}</p>`,
    `          <h1>${escapeHtml(post.meta.title)}</h1>`,
    `          <p>${escapeHtml(post.meta.description)}</p>`,
    `          <p><time datetime="${escapeHtml(post.meta.date)}">${escapeHtml(post.meta.date)}</time> · ${escapeHtml(author.name)} · ${post.readingTimeMinutes} min read</p>`,
    renderTagList(post.meta.tags),
    '        </header>',
    '        <section aria-label="Article body">',
    renderMarkdownFallback(post.body, siteUrl),
    '        </section>',
    '      </article>',
    '    </main>',
  ].join('\n');
}

function renderNotFoundFallback() {
  return [
    '    <main>',
    '      <header>',
    `        <p>${escapeHtml(RSS_TITLE)}</p>`,
    '        <h1>Article not found</h1>',
    '        <p>The requested Compounds article could not be found.</p>',
    '      </header>',
    '    </main>',
  ].join('\n');
}

function createBlogStructuredData({ blogSiteUrl, canonicalUrl }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    description: BLOG_INDEX_DESCRIPTION,
    name: RSS_TITLE,
    publisher: {
      '@type': 'Organization',
      name: 'Compounds',
      url: 'https://compounds.dev',
    },
    url: canonicalUrl || blogSiteUrl,
  };
}

function createArticleStructuredData({ author, imageUrl, post }) {
  return {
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
    image: imageUrl,
    keywords: post.meta.tags,
    mainEntityOfPage: post.canonicalUrl,
    publisher: {
      '@type': 'Organization',
      name: 'Compounds',
      url: 'https://compounds.dev',
    },
    url: post.canonicalUrl,
  };
}

function createBaseHeadTags({ canonicalUrl, description, imageUrl, rssUrl, title, type }) {
  return [
    `<title>${escapeHtml(title)}</title>`,
    buildMetaTag('name', 'description', description),
    buildMetaTag('name', 'twitter:card', 'summary_large_image'),
    buildMetaTag('name', 'twitter:description', description),
    buildMetaTag('name', 'twitter:image', imageUrl),
    buildMetaTag('name', 'twitter:title', title),
    buildMetaTag('property', 'og:description', description),
    buildMetaTag('property', 'og:image', imageUrl),
    buildMetaTag('property', 'og:site_name', RSS_TITLE),
    buildMetaTag('property', 'og:title', title),
    buildMetaTag('property', 'og:type', type),
    buildMetaTag('property', 'og:url', canonicalUrl),
    buildLinkTag({ href: canonicalUrl, rel: 'canonical' }),
    buildLinkTag({
      href: rssUrl,
      rel: 'alternate',
      title: 'Compounds Blog RSS',
      type: 'application/rss+xml',
    }),
  ];
}

function createArticleHeadTags({ author, imageUrl, post, rssUrl }) {
  const title = `${post.meta.title} | Compounds Blog`;
  const tags = createBaseHeadTags({
    canonicalUrl: post.canonicalUrl,
    description: post.meta.description,
    imageUrl,
    rssUrl,
    title,
    type: 'article',
  });

  tags.push(
    buildMetaTag('property', 'article:published_time', post.meta.date),
    buildMetaTag('property', 'article:modified_time', post.meta.date),
    buildMetaTag('property', 'article:section', post.meta.category),
    ...post.meta.tags.map(tag => buildMetaTag('property', 'article:tag', tag)),
    buildJsonLdScript(createArticleStructuredData({ author, imageUrl, post })),
  );

  return tags;
}

function createBlogIndexHeadTags({ blogSiteUrl, canonicalUrl, imageUrl, rssUrl }) {
  return [
    ...createBaseHeadTags({
      canonicalUrl,
      description: BLOG_INDEX_DESCRIPTION,
      imageUrl,
      rssUrl,
      title: BLOG_INDEX_TITLE,
      type: 'website',
    }),
    buildJsonLdScript(createBlogStructuredData({ blogSiteUrl, canonicalUrl })),
  ];
}

function createNotFoundHeadTags({ canonicalUrl, imageUrl, rssUrl }) {
  return [
    ...createBaseHeadTags({
      canonicalUrl,
      description: 'The requested Compounds article could not be found.',
      imageUrl,
      rssUrl,
      title: 'Article Not Found | Compounds Blog',
      type: 'website',
    }),
    buildMetaTag('name', 'robots', 'noindex'),
  ];
}

export function injectHeadMetadata(templateHtml, headTags) {
  if (!templateHtml.includes('</head>')) {
    throw new Error('Cannot generate blog artifacts: dist/index.html is missing </head>.');
  }

  const htmlWithoutTitle = templateHtml.replace(/<title>[\s\S]*?<\/title>/i, '');
  const renderedHeadTags = headTags.map(tag => `    ${tag}`).join('\n');

  return htmlWithoutTitle.replace('</head>', `${renderedHeadTags}\n  </head>`);
}

export function injectRootFallback(templateHtml, fallbackHtml) {
  if (!ROOT_ELEMENT_PATTERN.test(templateHtml)) {
    throw new Error('Cannot generate blog artifacts: dist/index.html is missing #root.');
  }

  return templateHtml.replace(ROOT_ELEMENT_PATTERN, `<div id="root">\n${fallbackHtml}\n  </div>`);
}

export function renderRssXml({ buildCanonicalUrl, posts }) {
  const rssUrl = buildCanonicalUrl('/rss.xml');
  const siteUrl = buildCanonicalUrl('/');
  const latestDate = posts[0]?.meta.date ?? new Date().toISOString();
  const items = posts
    .map(post =>
      [
        '    <item>',
        `      <title>${escapeXml(post.meta.title)}</title>`,
        `      <link>${escapeXml(post.canonicalUrl)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(post.canonicalUrl)}</guid>`,
        `      <description>${escapeXml(post.meta.description)}</description>`,
        `      <category>${escapeXml(post.meta.category)}</category>`,
        ...post.meta.tags.map(tag => `      <category>${escapeXml(tag)}</category>`),
        `      <pubDate>${escapeXml(toRssDate(post.meta.date))}</pubDate>`,
        '    </item>',
      ].join('\n'),
    )
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeXml(RSS_TITLE)}</title>`,
    `    <link>${escapeXml(siteUrl)}</link>`,
    `    <description>${escapeXml(RSS_DESCRIPTION)}</description>`,
    `    <lastBuildDate>${escapeXml(toRssDate(latestDate))}</lastBuildDate>`,
    `    <atom:link href="${escapeXml(rssUrl)}" rel="self" type="application/rss+xml" />`,
    items,
    '  </channel>',
    '</rss>',
    '',
  ].join('\n');
}

export function renderSitemapXml({ buildCanonicalUrl, posts }) {
  const urls = [
    { lastmod: posts[0]?.meta.date, loc: buildCanonicalUrl('/') },
    { lastmod: posts[0]?.meta.date, loc: buildCanonicalUrl('/blog/') },
    ...posts.map(post => ({ lastmod: post.meta.date, loc: post.canonicalUrl })),
  ];
  const renderedUrls = urls
    .map(({ lastmod, loc }) =>
      [
        '  <url>',
        `    <loc>${escapeXml(loc)}</loc>`,
        lastmod ? `    <lastmod>${escapeXml(lastmod)}</lastmod>` : undefined,
        '  </url>',
      ]
        .filter(Boolean)
        .join('\n'),
    )
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    renderedUrls,
    '</urlset>',
    '',
  ].join('\n');
}

export function buildArtifactPlan({ authors, blogSiteUrl, posts, siteUrl, templateHtml }) {
  const resolvedSiteUrl = normalizeSiteUrl(siteUrl ?? blogSiteUrl);
  const buildCanonicalUrl = createCanonicalUrlBuilder(resolvedSiteUrl);
  const postsWithCanonicalUrls = posts.map(post => ({
    ...post,
    canonicalUrl: buildCanonicalUrl(`/${post.meta.slug}/`),
  }));
  const publishedPosts = assertPublishedPosts(postsWithCanonicalUrls);
  const rssUrl = buildCanonicalUrl('/rss.xml');
  const defaultImageUrl = resolveImageUrl(DEFAULT_IMAGE_PATH, resolvedSiteUrl);
  const indexHtml = injectRootFallback(
    injectHeadMetadata(
      templateHtml,
      createBlogIndexHeadTags({
        blogSiteUrl: resolvedSiteUrl,
        canonicalUrl: buildCanonicalUrl('/'),
        imageUrl: defaultImageUrl,
        rssUrl,
      }),
    ),
    renderBlogIndexFallback({ posts: publishedPosts }),
  );
  const notFoundHtml = injectRootFallback(
    injectHeadMetadata(
      templateHtml,
      createNotFoundHeadTags({
        canonicalUrl: buildCanonicalUrl('/404.html'),
        imageUrl: defaultImageUrl,
        rssUrl,
      }),
    ),
    renderNotFoundFallback(),
  );
  const artifacts = [
    {
      contents: renderRssXml({
        buildCanonicalUrl,
        posts: publishedPosts,
      }),
      path: 'rss.xml',
    },
    {
      contents: renderSitemapXml({
        buildCanonicalUrl,
        posts: publishedPosts,
      }),
      path: 'sitemap.xml',
    },
    { contents: indexHtml, path: 'index.html' },
    { contents: indexHtml, path: path.join('blog', 'index.html') },
    { contents: notFoundHtml, path: '404.html' },
  ];

  for (const post of publishedPosts) {
    const author = authors[post.meta.authorId] ?? authors.compounds;

    if (!author) {
      throw new Error(`Blog post "${post.meta.slug}" references an unknown author.`);
    }

    const imageUrl = resolveImageUrl(post.meta.image, resolvedSiteUrl);
    const articleHtml = injectRootFallback(
      injectHeadMetadata(templateHtml, createArticleHeadTags({ author, imageUrl, post, rssUrl })),
      renderArticleFallback({ author, post, siteUrl: resolvedSiteUrl }),
    );

    artifacts.push(
      { contents: articleHtml, path: path.join(post.meta.slug, 'index.html') },
      { contents: articleHtml, path: path.join('blog', post.meta.slug, 'index.html') },
    );
  }

  return artifacts;
}

async function loadBlogData() {
  const server = await createServer({
    appType: 'custom',
    configFile: path.join(PROJECT_ROOT, 'vite.config.ts'),
    logLevel: 'silent',
    optimizeDeps: {
      include: [],
      noDiscovery: true,
    },
    root: PROJECT_ROOT,
    server: { middlewareMode: true },
  });

  try {
    const [blogContent, authorsModule] = await Promise.all([
      server.ssrLoadModule('/src/blog/blogContent.ts'),
      server.ssrLoadModule('/src/blog/authors.ts'),
    ]);
    await server.waitForRequestsIdle();

    return {
      authors: authorsModule.BLOG_AUTHORS,
      blogSiteUrl: blogContent.BLOG_SITE_URL,
      posts: blogContent.getPublishedPosts(),
    };
  } finally {
    await server.close();
  }
}

async function writeArtifacts({ artifacts, outputDir }) {
  await Promise.all(
    artifacts.map(async artifact => {
      const destination = path.join(outputDir, artifact.path);

      await mkdir(path.dirname(destination), { recursive: true });
      await writeFile(destination, artifact.contents, 'utf8');
    }),
  );
}

export async function generateBlogArtifacts({
  blogData,
  outputDir = DEFAULT_OUTPUT_DIR,
  siteUrl,
  templatePath,
} = {}) {
  const resolvedTemplatePath = templatePath ?? path.join(outputDir, 'index.html');
  const [resolvedBlogData, templateHtml] = await Promise.all([
    blogData ?? loadBlogData(),
    readFile(resolvedTemplatePath, 'utf8'),
  ]);
  const artifacts = buildArtifactPlan({ ...resolvedBlogData, siteUrl, templateHtml });

  await writeArtifacts({ artifacts, outputDir });

  return artifacts;
}

function readOptionValue(argv, index, optionName, inlineValue) {
  if (inlineValue !== undefined) {
    if (!inlineValue) {
      throw new Error(`${optionName} requires a value.`);
    }

    return { nextIndex: index, value: inlineValue };
  }

  const nextValue = argv[index + 1];

  if (!nextValue || nextValue.startsWith('--')) {
    throw new Error(`${optionName} requires a value.`);
  }

  return { nextIndex: index + 1, value: nextValue };
}

export function parseArgs(argv) {
  const args = {
    outputDir: DEFAULT_OUTPUT_DIR,
    siteUrl: undefined,
    templatePath: undefined,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const [optionName, ...inlineValueParts] = arg.split('=');
    const inlineValue = inlineValueParts.length > 0 ? inlineValueParts.join('=') : undefined;

    if (optionName === '--out-dir' || optionName === '--distDir' || optionName === '--dist-dir') {
      const option = readOptionValue(argv, index, optionName, inlineValue);
      index = option.nextIndex;
      args.outputDir = path.resolve(option.value);
      continue;
    }

    if (optionName === '--template') {
      const option = readOptionValue(argv, index, optionName, inlineValue);
      index = option.nextIndex;
      args.templatePath = path.resolve(option.value);
      continue;
    }

    if (optionName === '--siteUrl' || optionName === '--site-url') {
      const option = readOptionValue(argv, index, optionName, inlineValue);
      index = option.nextIndex;
      args.siteUrl = normalizeSiteUrl(option.value);
      continue;
    }

    if (optionName === '--help') {
      console.log(
        'Usage: node scripts/generate-static-artifacts.mjs [--distDir dist] [--siteUrl https://blog.compounds.dev] [--out-dir dist] [--template dist/index.html]',
      );
      process.exit(0);
    }

    throw new Error(`Unknown argument: ${arg}`);
  }

  args.templatePath = args.templatePath ?? path.join(args.outputDir, 'index.html');

  return args;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const artifacts = await generateBlogArtifacts(args);

  console.log(`Generated ${artifacts.length} blog artifact(s).`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(error => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
