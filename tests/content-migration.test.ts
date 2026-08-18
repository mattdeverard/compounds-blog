import { access, readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const expectedPostFiles = [
  'deterministic-substrate-for-agentic-software-engineering.mdx',
  'graph-engineering-is-pointing-at-the-wrong-graph.mdx',
  'why-grep-is-not-a-code-intelligence-strategy.mdx',
];

const expectedTitles = [
  'Graph Engineering Is Pointing at the Wrong Graph',
  'The Deterministic Substrate for Agentic Software Engineering',
  'Why Grep Is Not a Code Intelligence Strategy',
];

const projectRoot = process.cwd();
const postsDirectory = join(projectRoot, 'src/content/posts');
const assetsDirectory = join(projectRoot, 'public/blog');

type PostFrontmatter = {
  title: string;
  slug: string;
  description: string;
  date: string;
  authorId: string;
  tags: string[];
  category: string;
  status: string;
  image?: string;
};

function parseFrontmatter(source: string): PostFrontmatter {
  const frontmatterMatch = /^---\n([\s\S]*?)\n---/.exec(source);

  if (!frontmatterMatch) {
    throw new Error('Post is missing YAML frontmatter.');
  }

  const frontmatter: Record<string, string | string[]> = {};
  let activeArrayKey: string | undefined;

  for (const line of frontmatterMatch[1].split('\n')) {
    const arrayItemMatch = /^\s+-\s+(.+)$/.exec(line);

    if (arrayItemMatch && activeArrayKey) {
      const currentValue = frontmatter[activeArrayKey];
      frontmatter[activeArrayKey] = [
        ...(Array.isArray(currentValue) ? currentValue : []),
        stripQuotes(arrayItemMatch[1]),
      ];
      continue;
    }

    const keyMatch = /^([A-Za-z][A-Za-z0-9]*):(?:\s*(.*))?$/.exec(line);

    if (!keyMatch) {
      activeArrayKey = undefined;
      continue;
    }

    const [, key, rawValue] = keyMatch;
    activeArrayKey = rawValue ? undefined : key;
    frontmatter[key] = rawValue ? stripQuotes(rawValue) : [];
  }

  return frontmatter as PostFrontmatter;
}

function stripQuotes(value: string): string {
  return value.trim().replace(/^"|"$/g, '');
}

function extractMarkdownImages(source: string) {
  return [...source.matchAll(/!\[([^\]]+)]\(([^)]+)\)/g)].map((match) => ({
    alt: match[1],
    src: match[2],
  }));
}

async function assertLocalBlogAssetExists(assetPath: string) {
  if (!assetPath.startsWith('/blog/')) {
    return;
  }

  await access(join(projectRoot, 'public', assetPath.slice(1)));
}

describe('migrated blog content', () => {
  it('includes the three launch posts', async () => {
    const files = await readdir(postsDirectory);

    expect(files.sort()).toEqual(expectedPostFiles.sort());
  });

  it('keeps parseable frontmatter for every post', async () => {
    const posts = await Promise.all(
      expectedPostFiles.map(async (fileName) => {
        const source = await readFile(join(postsDirectory, fileName), 'utf8');
        return parseFrontmatter(source);
      }),
    );

    expect(posts.map((post) => post.title).sort()).toEqual(expectedTitles.sort());
    posts.forEach((post) => {
      expect(post.slug).toMatch(/^[a-z0-9-]+$/);
      expect(`${post.slug}.mdx`).toBe(
        expectedPostFiles.find((fileName) => fileName === `${post.slug}.mdx`),
      );
      expect(post.description).not.toHaveLength(0);
      expect(post.authorId).toBe('compounds');
      expect(post.tags.length).toBeGreaterThan(0);
      expect(post.status).toBe('published');
    });
  });

  it('keeps referenced blog images accessible with alt text', async () => {
    const assetFiles = await readdir(assetsDirectory);
    const imageReferences = [];

    for (const fileName of expectedPostFiles) {
      const source = await readFile(join(postsDirectory, fileName), 'utf8');
      imageReferences.push(...extractMarkdownImages(source));
    }

    expect(assetFiles.sort()).toEqual([
      'blog-publishing-evidence-graph.svg',
      'workflow-vs-evidence-graph.svg',
    ]);

    expect(imageReferences.length).toBeGreaterThan(0);

    for (const image of imageReferences) {
      expect(image.alt.trim()).not.toHaveLength(0);
      await assertLocalBlogAssetExists(image.src);
    }
  });
});
