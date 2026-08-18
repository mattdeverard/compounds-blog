import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

export default defineConfig({
  integrations: [
    mdx(),
    sitemap({
      filter: (page) => !page.includes('/blog/'),
    }),
  ],
  output: 'static',
  site: 'https://blog.compounds.dev',
});
