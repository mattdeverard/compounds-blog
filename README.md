# Compounds Blog

Canonical long-form publishing for Compounds at `blog.compounds.dev`.

This repository is a standalone Astro + MDX static site. Content is file-based, design lives in Astro layouts/components, and builds produce static assets suitable for GitHub Pages. There is no database, CMS, server runtime, or paywalled publishing platform.

## Commands

- `npm ci` installs the locked dependency graph.
- `npm run dev` starts the local Astro server.
- `npm run build` type-checks and builds the static site.
- `npm run preview` serves the production build locally.
- `npm run lint` checks code quality.
- `npm run typecheck` checks TypeScript.
- `npm test` runs unit tests.
- `npm run e2e` runs Playwright smoke tests.
- `npm run validate` runs the main local validation suite.

## Content Workflow

Blog posts live in `src/content/posts/` as Markdown/MDX content with typed YAML frontmatter. Add a new `.mdx` file, run `npm run validate`, then push to `main`.

Use the house voice guide in `docs/voice.md` before drafting or revising posts.

Astro owns presentation, metadata, and reusable MDX components. The build emits static HTML, RSS, sitemap entries, canonical URLs, Open Graph/Twitter metadata, and Article structured data from the same content files.

Reusable MDX components live in `src/components/`. Use them only when a post needs richer technical presentation, such as callouts, edge maps, expandable walkthroughs, or evidence graph visualizations. Plain Markdown remains the default authoring path.

## Hosting

The site is designed for GitHub Pages with `blog.compounds.dev` configured as the custom domain via `public/CNAME`. Deployment is static and reproducible from the committed lockfile.
