import { Link, useParams } from 'react-router-dom';

import { getBlogAuthor } from './authors';
import { getPostBySlug } from './blogContent';
import { BlogLayout } from './BlogLayout';
import { BlogMarkdown } from './BlogMarkdown';
import { BlogNotFound } from './BlogNotFound';
import { BlogSeo } from './BlogSeo';
import { BlogTableOfContents } from './BlogTableOfContents';
import { formatPostDate } from './format';
import { getBlogIndexPath } from './routes';

export function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const post = slug ? getPostBySlug(slug) : undefined;

  if (!post) {
    return <BlogNotFound />;
  }

  const author = getBlogAuthor(post.meta.authorId);

  return (
    <BlogLayout>
      <BlogSeo
        article={{ author, post }}
        canonicalUrl={post.canonicalUrl}
        description={post.meta.description}
        image={post.meta.image}
        title={`${post.meta.title} | Compounds Blog`}
      />

      <article className="article-page">
        <Link className="back-link" to={getBlogIndexPath()}>
          Back to blog
        </Link>

        <header className="article-header">
          <p className="eyebrow">{post.meta.category}</p>
          <h1>{post.meta.title}</h1>
          <p>{post.meta.description}</p>
          <div className="post-meta post-meta--article">
            <span>{author.name}</span>
            <time dateTime={post.meta.date}>{formatPostDate(post.meta.date)}</time>
            <span>{post.readingTimeMinutes} min read</span>
          </div>
          <ul aria-label="Article tags" className="tag-list">
            {post.meta.tags.map(tag => (
              <li className="tag" key={tag}>
                {tag}
              </li>
            ))}
          </ul>
        </header>

        <div className="article-grid">
          <BlogMarkdown markdown={post.body} />
          <BlogTableOfContents items={post.tableOfContents} />
        </div>
      </article>
    </BlogLayout>
  );
}
