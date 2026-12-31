import { useMemo } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { normalizeMathMarkdown } from './normalizeMath';

interface AIMarkdownProps {
  content: string;
}

export function AIMarkdown({ content }: AIMarkdownProps) {
  const normalized = useMemo(() => normalizeMathMarkdown(content), [content]);

  return (
    <div className="ai-markdown text-sm leading-relaxed text-[var(--text-primary)]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, [remarkMath, { singleDollarTextMath: true }]]}
        rehypePlugins={[
          [
            rehypeKatex,
            {
              throwOnError: false,
              strict: 'ignore',
              output: 'html',
            },
          ],
        ]}
        components={{
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
              <table className="w-full border-collapse text-left text-xs">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border-b border-[var(--border-subtle)] bg-white/5 px-3 py-2 font-semibold text-[var(--text-primary)]">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-[var(--border-subtle)] px-3 py-2 text-[var(--text-secondary)]">
              {children}
            </td>
          ),
          strong: ({ children }) => (
            <strong className="font-bold text-[var(--text-primary)]">{children}</strong>
          ),
        }}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}
