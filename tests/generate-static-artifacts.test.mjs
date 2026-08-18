// @vitest-environment node

import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';

import { afterEach, describe, expect, it } from 'vitest';

import { BLOG_AUTHORS } from '../src/blog/authors.ts';
import { getPublishedPosts } from '../src/blog/blogContent.ts';
import { generateBlogArtifacts } from '../scripts/generate-static-artifacts.mjs';

const execFileAsync = promisify(execFile);
const templateHtml = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Placeholder</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>`;

const temporaryDirectories = [];

async function createOutputDirectory() {
  const directory = await mkdtemp(join(tmpdir(), 'compounds-blog-artifacts-'));
  temporaryDirectories.push(directory);
  await writeFile(join(directory, 'index.html'), templateHtml, 'utf8');

  return directory;
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories.splice(0).map(directory => rm(directory, { force: true, recursive: true })),
  );
});

describe('generate-static-artifacts', () => {
  it('writes index, compatibility index, article pages, RSS, sitemap, and 404 artifacts', async () => {
    const outputDir = await createOutputDirectory();
    const posts = getPublishedPosts();

    const artifacts = await generateBlogArtifacts({
      blogData: {
        authors: BLOG_AUTHORS,
        blogSiteUrl: 'https://blog.compounds.dev',
        posts,
      },
      outputDir,
      siteUrl: 'https://blog.compounds.dev',
    });

    const artifactPaths = artifacts.map(artifact => artifact.path).sort();
    const featuredSlug = 'graph-engineering-is-pointing-at-the-wrong-graph';
    const articleHtml = await readFile(join(outputDir, featuredSlug, 'index.html'), 'utf8');
    const rssXml = await readFile(join(outputDir, 'rss.xml'), 'utf8');
    const sitemapXml = await readFile(join(outputDir, 'sitemap.xml'), 'utf8');
    const indexHtml = await readFile(join(outputDir, 'index.html'), 'utf8');

    expect(artifactPaths).toEqual(
      expect.arrayContaining([
        '404.html',
        'blog/index.html',
        'index.html',
        'rss.xml',
        'sitemap.xml',
        `${featuredSlug}/index.html`,
        `blog/${featuredSlug}/index.html`,
      ]),
    );
    expect(indexHtml).toContain('Compounds Blog');
    expect(articleHtml).toContain(
      '<link href="https://blog.compounds.dev/graph-engineering-is-pointing-at-the-wrong-graph/" rel="canonical" />',
    );
    expect(articleHtml).toContain(
      '<meta property="og:url" content="https://blog.compounds.dev/graph-engineering-is-pointing-at-the-wrong-graph/" />',
    );
    expect(articleHtml).toContain('<script type="application/ld+json">');
    expect(articleHtml).toContain('"@type":"BlogPosting"');
    expect(rssXml).toContain('<rss version="2.0"');
    expect(rssXml).toContain('https://blog.compounds.dev/why-grep-is-not-a-code-intelligence-strategy/');
    expect(sitemapXml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(sitemapXml).toContain(
      'https://blog.compounds.dev/deterministic-substrate-for-agentic-software-engineering/',
    );
  });

  it('exits non-zero when artifact generation cannot read the template', async () => {
    await expect(
      execFileAsync('node', [
        'scripts/generate-static-artifacts.mjs',
        '--out-dir',
        join(tmpdir(), 'missing-compounds-blog-dist'),
      ]),
    ).rejects.toMatchObject({
      code: 1,
    });
  });
});
