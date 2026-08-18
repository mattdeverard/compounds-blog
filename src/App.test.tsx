import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { BlogApp } from './App';
import { BlogMarkdown } from './blog/BlogMarkdown';

function renderRoute(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <BlogApp />
    </MemoryRouter>,
  );
}

describe('BlogApp', () => {
  it('renders the blog index at root and /blog', () => {
    const { rerender } = renderRoute('/');

    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Compounds Blog' })).toBeVisible();
    expect(screen.getByRole('link', { name: /Graph Engineering Is Pointing/i })).toBeVisible();
    expect(
      within(screen.getByRole('navigation', { name: 'Blog topics' })).getByRole('link', {
        name: 'Evidence Graphs: 2 articles',
      }),
    ).toBeVisible();
    expect(
      within(screen.getByRole('navigation', { name: 'Blog topics' })).getByRole('link', {
        name: 'Coding Agents: 2 articles',
      }),
    ).toBeVisible();

    rerender(
      <MemoryRouter initialEntries={['/blog']} key="/blog">
        <BlogApp />
      </MemoryRouter>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Compounds Blog' })).toBeVisible();
  });

  it('renders article pages at root slug and /blog slug', () => {
    const { rerender } = renderRoute('/graph-engineering-is-pointing-at-the-wrong-graph');

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Graph Engineering Is Pointing at the Wrong Graph',
      }),
    ).toBeVisible();
    expect(screen.getByRole('navigation', { name: 'Article contents' })).toBeVisible();

    rerender(
      <MemoryRouter
        initialEntries={['/blog/why-grep-is-not-a-code-intelligence-strategy']}
        key="/blog/why-grep-is-not-a-code-intelligence-strategy"
      >
        <BlogApp />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Why Grep Is Not a Code Intelligence Strategy' }),
    ).toBeVisible();
  });

  it('renders a not-found page for unknown paths', () => {
    renderRoute('/missing-edge');

    expect(screen.getByRole('heading', { level: 1, name: 'Article not found' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Back to blog' })).toHaveAttribute('href', '/');
  });
});

describe('BlogMarkdown', () => {
  it('renders markdown tables, code blocks, images, and safe links without unsafe hrefs', () => {
    render(
      <BlogMarkdown
        markdown={[
          '## Section',
          '',
          '[safe](https://compounds.dev) [bad](javascript:alert(1))',
          '',
          '![Diagram](/blog/workflow-vs-evidence-graph.svg)',
          '',
          '| Left | Right |',
          '| --- | --- |',
          '| node | edge |',
          '',
          '```ts',
          'const edge = "calls";',
          '```',
        ].join('\n')}
      />,
    );

    const section = screen.getByRole('heading', { level: 2, name: 'Section' });
    const safeLink = screen.getByRole('link', { name: 'safe' });
    const table = screen.getByRole('table');

    expect(section).toHaveAttribute('id', 'section');
    expect(safeLink).toHaveAttribute('href', 'https://compounds.dev');
    expect(screen.queryByRole('link', { name: 'bad' })).not.toBeInTheDocument();
    expect(screen.getByAltText('Diagram')).toHaveAttribute(
      'src',
      '/blog/workflow-vs-evidence-graph.svg',
    );
    expect(within(table).getByText('node')).toBeVisible();
    expect(screen.getByText('const edge = "calls";')).toBeVisible();
  });
});
