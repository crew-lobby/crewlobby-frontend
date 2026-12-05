import type { ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";

type Children = { children?: ReactNode };

const components = {
  h1: ({ children }: Children) => <h1 className="font-display text-xl font-semibold text-foreground">{children}</h1>,
  h2: ({ children }: Children) => <h2 className="font-display text-lg font-semibold text-foreground">{children}</h2>,
  h3: ({ children }: Children) => <h3 className="font-display text-base font-semibold text-foreground">{children}</h3>,
  p: ({ children }: Children) => <p className="leading-7">{children}</p>,
  ul: ({ children }: Children) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
  ol: ({ children }: Children) => <ol className="list-decimal space-y-1 pl-5">{children}</ol>,
  li: ({ children }: Children) => <li>{children}</li>,
  a: ({ href, children }: Children & { href?: string }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="text-primary hover:text-primary/80">
      {children}
    </a>
  ),
  blockquote: ({ children }: Children) => <blockquote className="border-l-2 border-border pl-4 italic">{children}</blockquote>,
  code: ({ children }: Children) => <code className="rounded bg-muted px-1.5 py-0.5 text-xs text-foreground">{children}</code>,
};

/**
 * Renders Markdown. react-markdown does not run raw HTML, so user text cannot
 * inject markup or scripts.
 */
export function MarkdownView({ value }: { value: string }) {
  return (
    <div className="space-y-3 text-sm text-muted-foreground">
      <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks]} components={components}>
        {value}
      </ReactMarkdown>
    </div>
  );
}
