import { Link } from 'react-router-dom';

import { BLOG_AUTHORS, getBlogAuthor } from './authors';
import { buildCanonicalUrl, getFeaturedPost, getPublishedPosts } from './blogContent';
import { BlogLayout } from './BlogLayout';
import { BlogSeo } from './BlogSeo';
import { formatPostDate } from './format';
import { getBlogPostPath } from './routes';
import { BLOG_CATEGORIES } from './types';
import type { BlogPost } from './types';

const POSITIONING_LINE =
  'The future of coding agents is not bigger swarms. It is agents grounded in deterministic evidence graphs extracted from the codebase.';

function topicId(topic: string): string {
  return `topic-${topic.toLowerCase().replace(/\s+/g, '-')}`;
}

function TagList(props: { tags: readonly string[] }) {
  const { tags } = props;

  return (
    <ul aria-label="Article tags" className="tag-list">
      {tags.map(tag => (
        <li className="tag" key={tag}>
          {tag}
        </li>
      ))}
    </ul>
  );
}

function PostMetadata(props: { post: BlogPost }) {
  const { post } = props;
  const author = getBlogAuthor(post.meta.authorId);

  return (
    <div className="post-meta">
      <time dateTime={post.meta.date}>{formatPostDate(post.meta.date)}</time>
      <span>{post.readingTimeMinutes} min read</span>
      <span>{author.name}</span>
    </div>
  );
}

function FeaturedPost(props: { post: BlogPost }) {
  const { post } = props;

  return (
    <article className="featured-article">
      <div className="featured-article__meta">
        <span className="label">Featured</span>
        <PostMetadata post={post} />
      </div>
      <h2>
        <Link to={getBlogPostPath(post.meta.slug)}>{post.meta.title}</Link>
      </h2>
      <p>{post.meta.description}</p>
      <TagList tags={post.meta.tags} />
    </article>
  );
}

function PostListRow(props: { post: BlogPost }) {
  const { post } = props;

  return (
    <article className="post-row">
      <div className="post-row__body">
        <PostMetadata post={post} />
        <h2>
          <Link to={getBlogPostPath(post.meta.slug)}>{post.meta.title}</Link>
        </h2>
        <p>{post.meta.description}</p>
      </div>
      <TagList tags={post.meta.tags} />
    </article>
  );
}

export function BlogIndex() {
  const posts = getPublishedPosts();
  const featuredPost = getFeaturedPost() ?? posts[0];
  const remainingPosts = featuredPost
    ? posts.filter(post => post.meta.slug !== featuredPost.meta.slug)
    : posts;
  const [author] = Object.values(BLOG_AUTHORS);
  const topicCounts = BLOG_CATEGORIES.map(category => ({
    category,
    count: posts.filter(
      post => post.meta.category === category || post.meta.tags.includes(category),
    ).length,
  }));

  return (
    <BlogLayout>
      <BlogSeo
        canonicalUrl={buildCanonicalUrl('/')}
        description="Compounds Blog publishes serious technical writing on AI coding agents, deterministic program analysis, evidence graphs, and impact analysis."
        title="Compounds Blog | Evidence graphs for coding agents"
      />

      <section className="index-intro">
        <div className="index-intro__grid">
          <div>
            <p className="eyebrow">Codebase evidence graphs</p>
            <h1>Compounds Blog</h1>
            <p className="intro-copy">
              Long-form technical writing on coding agents, graph engineering, deterministic code
              analysis, and the infrastructure that keeps model-written code grounded.
            </p>
            <p className="positioning-line">{POSITIONING_LINE}</p>
          </div>

          <aside className="author-panel" aria-label="Author profile">
            <p className="panel-label">Author</p>
            <h2>{author.name}</h2>
            <p>{author.bio}</p>
            <a href={author.url}>{author.role}</a>
          </aside>
        </div>
      </section>

      <section className="content-section">
        {featuredPost ? <FeaturedPost post={featuredPost} /> : null}

        <nav aria-label="Blog topics" className="topics-nav">
          <h2>Topics</h2>
          <ul>
            {topicCounts.map(topic => (
              <li key={topic.category}>
                <a
                  aria-label={`${topic.category}: ${topic.count} ${
                    topic.count === 1 ? 'article' : 'articles'
                  }`}
                  href={`#${topicId(topic.category)}`}
                >
                  {topic.category}
                  <span>{topic.count}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="index-columns">
          <section aria-labelledby="latest-articles">
            <h2 id="latest-articles">Latest articles</h2>
            <div className="post-list">
              {remainingPosts.map(post => (
                <PostListRow key={post.meta.slug} post={post} />
              ))}
            </div>
          </section>

          <aside className="topic-counts" aria-label="Topic counts">
            {topicCounts.map(topic => (
              <section id={topicId(topic.category)} key={topic.category}>
                <h3>{topic.category}</h3>
                <p>
                  {topic.count === 0
                    ? 'No published essays yet.'
                    : `${topic.count} published ${topic.count === 1 ? 'essay' : 'essays'}.`}
                </p>
              </section>
            ))}
          </aside>
        </div>
      </section>
    </BlogLayout>
  );
}
