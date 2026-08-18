import {
  Children,
  isValidElement,
  type ReactNode,
  useEffect,
  useId,
  useState,
} from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';

import { createHeadingId } from './blogContent';

interface BlogMarkdownProps {
  markdown: string;
}

interface MermaidDiagramProps {
  chart: string;
}

let isMermaidInitialized = false;

function getNodeText(children: ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }

  if (Array.isArray(children)) {
    return children.map(getNodeText).join('');
  }

  if (isValidElement<{ children?: ReactNode }>(children)) {
    return getNodeText(children.props.children);
  }

  return '';
}

function isSafeUrl(url: string, kind: 'image' | 'link'): boolean {
  if (url.startsWith('#') || (url.startsWith('/') && !url.startsWith('//'))) {
    return true;
  }

  try {
    const parsed = new URL(url);
    const protocols = kind === 'image' ? ['http:', 'https:'] : ['http:', 'https:', 'mailto:'];

    return protocols.includes(parsed.protocol);
  } catch {
    return false;
  }
}

function isMarkdownImageElement(child: ReactNode): boolean {
  if (!isValidElement(child)) {
    return false;
  }

  const props = child.props as { src?: unknown };

  return typeof props.src === 'string';
}

function isImageOnlyParagraph(children: ReactNode): boolean {
  const meaningfulChildren = Children.toArray(children).filter(
    child => typeof child !== 'string' || child.trim().length > 0,
  );

  return meaningfulChildren.length === 1 && isMarkdownImageElement(meaningfulChildren[0]);
}

function MermaidDiagram(props: MermaidDiagramProps) {
  const { chart } = props;
  const reactId = useId().replace(/:/g, '');
  const [svg, setSvg] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    async function renderDiagram(): Promise<void> {
      try {
        const { default: mermaid } = await import('mermaid');

        if (!isMermaidInitialized) {
          mermaid.initialize({
            securityLevel: 'strict',
            startOnLoad: false,
            theme: 'neutral',
          });
          isMermaidInitialized = true;
        }

        const result = await mermaid.render(`blog-mermaid-${reactId}`, chart);

        if (!isCancelled) {
          setSvg(result.svg);
          setHasError(false);
        }
      } catch {
        if (!isCancelled) {
          setHasError(true);
        }
      }
    }

    void renderDiagram();

    return (): void => {
      isCancelled = true;
    };
  }, [chart, reactId]);

  return (
    <figure aria-label="Mermaid diagram" className="diagram-frame" role="img">
      {svg && !hasError ? (
        <div
          className="diagram-frame__svg"
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <pre className="diagram-frame__fallback">{chart}</pre>
      )}
    </figure>
  );
}

const markdownComponents: Components = {
  a({ children, href }) {
    if (!href || !isSafeUrl(href, 'link')) {
      return <span>{children}</span>;
    }

    const isExternal = href.startsWith('http://') || href.startsWith('https://');

    return (
      <a href={href} rel={isExternal ? 'noreferrer' : undefined} target={isExternal ? '_blank' : undefined}>
        {children}
      </a>
    );
  },
  blockquote({ children }) {
    return <blockquote>{children}</blockquote>;
  },
  code({ children, className }) {
    const content = String(children).replace(/\n$/, '');
    const language = /language-(\w+)/.exec(className ?? '')?.[1];
    const isBlock = Boolean(className) || content.includes('\n');

    if (language === 'mermaid') {
      return <MermaidDiagram chart={content} />;
    }

    if (!isBlock) {
      return <code>{children}</code>;
    }

    return (
      <pre>
        <code className={className}>{content}</code>
      </pre>
    );
  },
  h2({ children }) {
    const id = createHeadingId(getNodeText(children));

    return <h2 id={id}>{children}</h2>;
  },
  h3({ children }) {
    const id = createHeadingId(getNodeText(children));

    return <h3 id={id}>{children}</h3>;
  },
  img({ alt, src }) {
    if (!src || !isSafeUrl(src, 'image')) {
      return null;
    }

    return (
      <figure className="article-figure">
        <img alt={alt ?? ''} decoding="async" loading="lazy" src={src} />
        {alt ? <figcaption>{alt}</figcaption> : null}
      </figure>
    );
  },
  p({ children }) {
    if (isImageOnlyParagraph(children)) {
      return <>{children}</>;
    }

    return <p>{children}</p>;
  },
  pre({ children }) {
    return <>{children}</>;
  },
  table({ children }) {
    return (
      <div className="table-scroll">
        <table>{children}</table>
      </div>
    );
  },
};

export function BlogMarkdown(props: BlogMarkdownProps) {
  const { markdown } = props;

  return (
    <div className="markdown-flow">
      <ReactMarkdown components={markdownComponents} remarkPlugins={[remarkGfm]}>
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
