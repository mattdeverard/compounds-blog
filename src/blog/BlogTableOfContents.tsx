import type { BlogTableOfContentsItem } from './types';

interface BlogTableOfContentsProps {
  items: BlogTableOfContentsItem[];
}

export function BlogTableOfContents(props: BlogTableOfContentsProps) {
  const { items } = props;

  if (items.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Article contents" className="toc">
      <p className="toc__title">Contents</p>
      <ol className="toc__list">
        {items.map(item => (
          <li className={item.level === 3 ? 'toc__item toc__item--nested' : 'toc__item'} key={item.id}>
            <a href={`#${item.id}`}>{item.title}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
