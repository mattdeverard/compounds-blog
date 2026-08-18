export interface BlogAuthor {
  bio: string;
  id: string;
  name: string;
  role: string;
  url: string;
}

export const BLOG_AUTHORS: Record<string, BlogAuthor> = {
  compounds: {
    bio: 'Compounds publishes technical writing on deterministic code intelligence, codebase evidence graphs, and agent infrastructure for serious software teams.',
    id: 'compounds',
    name: 'Compounds',
    role: 'Engineering team',
    url: 'https://compounds.dev',
  },
};

export function getBlogAuthor(authorId: string): BlogAuthor {
  return BLOG_AUTHORS[authorId] ?? BLOG_AUTHORS.compounds;
}
