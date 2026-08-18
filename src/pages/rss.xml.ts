import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';

import {
  BLOG_DESCRIPTION,
  BLOG_SITE_URL,
  getAbsoluteImageUrl,
  getPublishedPosts,
} from '../lib/blog';

export async function GET() {
  const posts = getPublishedPosts(await getCollection('posts'));

  return rss({
    customData: '<language>en-us</language>',
    description: BLOG_DESCRIPTION,
    items: posts.map((post) => ({
      categories: [...post.data.tags],
      description: post.data.description,
      link: `/${post.data.slug}/`,
      pubDate: post.data.date,
      title: post.data.title,
      ...(post.data.image
        ? {
            customData: `<enclosure url="${getAbsoluteImageUrl(post.data.image)}" type="image/svg+xml" />`,
          }
        : {}),
    })),
    site: BLOG_SITE_URL,
    title: 'Compounds Blog',
  });
}
