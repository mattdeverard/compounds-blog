# Compounds Blog

Canonical long-form publishing for Compounds at `blog.compounds.dev`.

This repository is a standalone static site. Content is file-based, design lives in the React app, and builds produce static assets suitable for GitHub Pages. There is no database, CMS, server runtime, or paywalled publishing platform.

## Commands

- `npm install` installs the locked dependency graph.
- `npm run dev` starts the local Vite server.
- `npm run build` type-checks, builds the app, and runs static artifact generation.
- `npm run preview` serves the production build locally.
- `npm run lint` checks code quality.
- `npm run typecheck` checks TypeScript.
- `npm test` runs unit tests.
- `npm run e2e` runs Playwright smoke tests.
- `npm run validate` runs the main local validation suite.

## Content Workflow

Blog posts live in the source tree as Markdown/MDX content with typed frontmatter. The app owns presentation, metadata, and reusable components; authors should be able to add or update posts without touching layout code.

Future content tasks add the production post loader, RSS, sitemap, canonical URLs, Open Graph metadata, reusable diagrams, callouts, and evidence-graph visuals.

## Hosting

The site is designed for GitHub Pages with `blog.compounds.dev` configured as the custom domain. Deployment is static and reproducible from the committed lockfile.
