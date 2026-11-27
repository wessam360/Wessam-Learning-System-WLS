'use client';

import React from 'react';

interface FormattedContentProps {
  text: string;
  inline?: boolean;
  className?: string;
}

const CODE_LINE_PATTERN =
  /^\s{2,}|[{};]$|^(?:def |class |function |const |let |var |int |float |double |char |string |public |private |return |if\s*\(|for\s*\(|while\s*\(|import |from |#include|SELECT |INSERT |UPDATE |DELETE |CREATE |console\.|print\(|System\.out|cout\s*<<)/i;

/**
 * Renders inline backtick `code` spans inside a line of prose.
 */
function renderInlineCode(segment: string): React.ReactNode {
  const parts = segment.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-200 dark:bg-slate-800 text-blue-700 dark:text-sky-300 font-mono text-[0.9em] border border-slate-300/70 dark:border-slate-700"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/**
 * Renders a styled programming code block.
 */
function CodeBlock({ code, language }: { code: string; language?: string }) {
  return (
    <div className="my-2 rounded-xl overflow-hidden border border-slate-700/70 bg-[#0d1526] text-slate-100 shadow-sm">
      {language && (
        <div className="px-3 py-1 bg-slate-800/80 border-b border-slate-700/70 text-[10px] font-mono uppercase tracking-wider text-sky-400 font-semibold">
          {language}
        </div>
      )}
      <pre className="p-3.5 overflow-x-auto text-xs font-mono leading-relaxed text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

/**
 * Formats MCQ prompts & options with proper programming code blocks,
 * preserved indentation, and inline code highlights.
 */
export function FormattedContent({ text, inline = false, className = '' }: FormattedContentProps) {
  if (!text) return null;

  // Compact inline mode (used for MCQ option buttons)
  if (inline) {
    if (text.includes('\n')) {
      return (
        <pre className={`font-mono text-xs whitespace-pre-wrap leading-relaxed ${className}`}>
          {text}
        </pre>
      );
    }
    return <span className={className}>{renderInlineCode(text)}</span>;
  }

  // 1. Check for markdown fenced code blocks: ```lang ... ```
  if (text.includes('```')) {
    const tokens = text.split(/(```[\s\S]*?```)/g);
    return (
      <div className={`space-y-1.5 ${className}`}>
        {tokens.map((token, idx) => {
          if (token.startsWith('```') && token.endsWith('```')) {
            const inner = token.slice(3, -3);
            const firstNewline = inner.indexOf('\n');
            let lang = '';
            let code = inner;
            if (firstNewline !== -1) {
              const maybeLang = inner.slice(0, firstNewline).trim();
              if (/^[a-zA-Z0-9_+#-]+$/.test(maybeLang)) {
                lang = maybeLang;
                code = inner.slice(firstNewline + 1);
              }
            }
            return <CodeBlock key={idx} code={code.replace(/^\n+|\n+$/g, '')} language={lang || 'code'} />;
          }
          const trimmed = token.trim();
          if (!trimmed) return null;
          return (
            <p key={idx} className="whitespace-pre-wrap leading-relaxed">
              {renderInlineCode(trimmed)}
            </p>
          );
        })}
      </div>
    );
  }

  // 2. Multi-line un-fenced text: auto-group consecutive code-like lines into a clean code block
  if (text.includes('\n')) {
    const lines = text.split('\n');
    const blocks: { type: 'prose' | 'code'; lines: string[] }[] = [];

    for (const line of lines) {
      const isCode = CODE_LINE_PATTERN.test(line);
      const kind: 'prose' | 'code' = isCode ? 'code' : 'prose';
      const last = blocks[blocks.length - 1];
      if (last && last.type === kind) {
        last.lines.push(line);
      } else {
        blocks.push({ type: kind, lines: [line] });
      }
    }

    return (
      <div className={`space-y-1.5 ${className}`}>
        {blocks.map((block, idx) =>
          block.type === 'code' ? (
            <CodeBlock key={idx} code={block.lines.join('\n')} />
          ) : (
            <p key={idx} className="whitespace-pre-wrap leading-relaxed">
              {renderInlineCode(block.lines.join('\n'))}
            </p>
          )
        )}
      </div>
    );
  }

  // 3. Single-line prose (with optional inline `code`)
  return <span className={className}>{renderInlineCode(text)}</span>;
}
