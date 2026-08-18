import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

import { BLOG_CATEGORIES, BLOG_TAGS, PUBLICATION_STATUSES } from './lib/taxonomy';

const localImagePath = z
  .string()
  .regex(/^\/(?!\/).+/u, 'Use an absolute local path like /blog/image.svg');

const posts = defineCollection({
  loader: glob({
    base: './src/content/posts',
    pattern: '**/*.{md,mdx}',
  }),
  schema: z.object({
    authorId: z.string().min(1),
    category: z.enum(BLOG_CATEGORIES),
    date: z.coerce.date(),
    description: z.string().min(1),
    featured: z.boolean().optional(),
    image: z.union([z.url(), localImagePath]).optional(),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u),
    status: z.enum(PUBLICATION_STATUSES),
    tags: z.array(z.enum(BLOG_TAGS)).min(1),
    title: z.string().min(1),
  }),
});

export const collections = { posts };
