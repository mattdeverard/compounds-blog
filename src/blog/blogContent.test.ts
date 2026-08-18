import { BLOG_SITE_URL, getPublishedPosts, parseBlogPost, sanitizeMarkdownUrls } from './blogContent';

const baseFrontmatter = {
  authorId: 'compounds',
  category: 'Program Analysis',
  date: '2026-08-18',
  description: 'A short description of a deterministic blog post.',
  status: 'published',
  tags: ['Program Analysis', 'Coding Agents'],
  title: 'A Deterministic Test Post',
};

function createPost(frontmatter: Record<string, unknown>, body = '## First heading\n\nBody text.') {
  return `---\n${JSON.stringify(frontmatter, null, 2)}\n---\n\n${body}`;
}

describe('blogContent', () => {
  it('parses frontmatter, generated slugs, reading time, canonical URLs, and table of contents', () => {
    const post = parseBlogPost(createPost(baseFrontmatter));

    expect(post.meta.slug).toBe('a-deterministic-test-post');
    expect(post.canonicalUrl).toBe(`${BLOG_SITE_URL}/a-deterministic-test-post/`);
    expect(post.readingTimeMinutes).toBe(1);
    expect(post.tableOfContents).toEqual([
      { id: 'first-heading', level: 2, title: 'First heading' },
    ]);
  });

  it('rejects unsupported category and tag values', () => {
    expect(() =>
      parseBlogPost(
        createPost({
          ...baseFrontmatter,
          category: 'AI Takes',
        }),
      ),
    ).toThrow(/category/);

    expect(() =>
      parseBlogPost(
        createPost({
          ...baseFrontmatter,
          tags: ['Program Analysis', 'AI Takes'],
        }),
      ),
    ).toThrow(/supported taxonomy/);
  });

  it('sanitizes unsafe Markdown link and image URLs', () => {
    const markdown = [
      '[safe](https://compounds.dev)',
      '[unsafe](javascript:alert(1))',
      '![diagram](/blog/workflow-vs-evidence-graph.svg)',
      '![bad image](javascript:alert(1))',
    ].join('\n');

    const sanitized = sanitizeMarkdownUrls(markdown);

    expect(sanitized).toContain('[safe](https://compounds.dev/)');
    expect(sanitized).toContain('![diagram](/blog/workflow-vs-evidence-graph.svg)');
    expect(sanitized).not.toContain('javascript:');
    expect(sanitized).toContain('unsafe');
    expect(sanitized).toContain('bad image');
  });

  it('collects only published launch posts in reverse chronological order', () => {
    const posts = getPublishedPosts();

    expect(posts).toHaveLength(3);
    expect(posts.map(post => post.meta.slug)).toEqual([
      'graph-engineering-is-pointing-at-the-wrong-graph',
      'why-grep-is-not-a-code-intelligence-strategy',
      'deterministic-substrate-for-agentic-software-engineering',
    ]);
  });
});
