import {
  BLOG_SITE_URL,
  buildCanonicalUrl,
  estimateReadingTime,
  getFeaturedPost,
  getPostPath,
  getPublishedPosts,
} from './blog';

describe('blog helpers', () => {
  it('normalizes canonical and post URLs', () => {
    expect(buildCanonicalUrl('why-grep-is-not-a-code-intelligence-strategy')).toBe(
      `${BLOG_SITE_URL}/why-grep-is-not-a-code-intelligence-strategy/`,
    );
    expect(buildCanonicalUrl('/rss.xml')).toBe(`${BLOG_SITE_URL}/rss.xml`);
    expect(getPostPath('/graph-engineering-is-pointing-at-the-wrong-graph/')).toBe(
      '/graph-engineering-is-pointing-at-the-wrong-graph/',
    );
  });

  it('sorts published posts and selects the featured article', () => {
    const posts = [
      createPost('draft-post', 'Draft Post', '2026-08-18', 'draft'),
      createPost('older-post', 'Older Post', '2026-08-14', 'published'),
      createPost('featured-post', 'Featured Post', '2026-08-17', 'published', true),
    ];
    const published = getPublishedPosts(posts);

    expect(published.map((post) => post.data.slug)).toEqual(['featured-post', 'older-post']);
    expect(getFeaturedPost(posts)?.data.slug).toBe('featured-post');
  });

  it('estimates reading time without counting fenced code as prose', () => {
    const prose = Array.from({ length: 221 }, (_, index) => `word${index}`).join(' ');

    expect(estimateReadingTime(`${prose}\n\n\`\`\`ts\n${prose}\n\`\`\``)).toBe(2);
  });
});

function createPost(slug: string, title: string, date: string, status: string, featured = false) {
  return {
    data: {
      date: new Date(`${date}T00:00:00.000Z`),
      featured,
      slug,
      status,
      title,
    },
  };
}
