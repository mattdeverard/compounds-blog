# Compounds Blog

Canonical long-form publishing for Compounds at `blog.compounds.dev`.

This repository is a standalone static site. Content is file-based, design lives in the React app, and builds produce static assets suitable for GitHub Pages. There is no database, CMS, server runtime, or paywalled publishing platform.

## Commands

- `npm ci` installs the locked dependency graph.
- `npm run dev` starts the local Vite server.
- `npm run build` type-checks, builds the app, and runs static artifact generation.
- `npm run preview` serves the production build locally.
- `npm run lint` checks code quality.
- `npm run typecheck` checks TypeScript.
- `npm test` runs unit tests.
- `npm run e2e` runs Playwright smoke tests.
- `npm run validate` runs the main local validation suite.

## Content Workflow

Blog posts live in `src/blog/posts/` as Markdown/MDX content with typed JSON frontmatter. Register a new post in `src/blog/posts.ts`, run `npm run validate`, then push to `main`.

The app owns presentation, metadata, and reusable components. The artifact generation step emits static HTML fallbacks, RSS, sitemap, canonical URLs, Open Graph/Twitter metadata, and Article structured data from the same content files.

## Hosting

The site is designed for GitHub Pages with `blog.compounds.dev` configured as the custom domain via `public/CNAME`. Deployment is static and reproducible from the committed lockfile.
