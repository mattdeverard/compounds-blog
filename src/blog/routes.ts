export function getBlogIndexPath(): string {
  return '/';
}

export function getBlogPostPath(slug: string): string {
  const normalizedSlug = slug.replace(/^\/+|\/+$/g, '');

  return `/${normalizedSlug}`;
}
