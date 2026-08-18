import { Link } from 'react-router-dom';

import { buildCanonicalUrl } from './blogContent';
import { BlogLayout } from './BlogLayout';
import { BlogSeo } from './BlogSeo';
import { getBlogIndexPath } from './routes';

export function BlogNotFound() {
  return (
    <BlogLayout>
      <BlogSeo
        canonicalUrl={buildCanonicalUrl('/')}
        description="The requested Compounds Blog article could not be found."
        title="Article not found | Compounds Blog"
      />
      <section className="not-found">
        <p className="eyebrow">Missing edge</p>
        <h1>Article not found</h1>
        <p>
          This route does not map to a published Compounds article. Return to the index for the
          current evidence graph.
        </p>
        <Link className="button-link" to={getBlogIndexPath()}>
          Back to blog
        </Link>
      </section>
    </BlogLayout>
  );
}
