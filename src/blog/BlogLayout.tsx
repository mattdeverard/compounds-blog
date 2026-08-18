import { type ReactNode, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';

import { BLOG_SITE_URL } from './blogContent';
import { getBlogIndexPath } from './routes';

interface BlogLayoutProps {
  children: ReactNode;
}

export function BlogLayout(props: BlogLayoutProps) {
  const { children } = props;
  const location = useLocation();
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1));
      target?.scrollIntoView({ block: 'start' });
      return;
    }

    window.scrollTo({ top: 0 });
    mainRef.current?.focus({ preventScroll: true });
  }, [location]);

  return (
    <div className="site-frame">
      <a className="skip-link" href="#blog-main">
        Skip to blog content
      </a>

      <header className="site-header">
        <div className="site-header__inner">
          <Link className="brand-link" to={getBlogIndexPath()}>
            <span className="brand-link__mark">Compounds</span>
            <span className="brand-link__divider" aria-hidden="true" />
            <span className="brand-link__section">Blog</span>
          </Link>

          <nav aria-label="Blog navigation" className="site-nav">
            <a className="site-nav__link" href="/rss.xml">
              RSS
            </a>
            <a className="site-nav__link" href="https://compounds.dev">
              compounds.dev
            </a>
          </nav>
        </div>
      </header>

      <main className="site-main" id="blog-main" ref={mainRef} tabIndex={-1}>
        {children}
      </main>

      <footer className="site-footer">
        <div className="site-footer__inner">
          <p>
            Copyright 2026 <strong>Compounds</strong>. Canonical technical writing for agent
            infrastructure.
          </p>
          <a href={BLOG_SITE_URL}>blog.compounds.dev</a>
        </div>
      </footer>
    </div>
  );
}
