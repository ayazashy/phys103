import React from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
  displayLatex?: string;
  dir?: 'ltr' | 'rtl';
}

function renderKatexSafe(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expr, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
    });
  } catch {
    return expr;
  }
}

export const LatexBlock: React.FC<{ tex: string; displayMode?: boolean; className?: string }> = ({
  tex,
  displayMode = true,
  className = '',
}) => {
  const html = renderKatexSafe(tex, displayMode);
  return (
    <div
      dir="ltr"
      className={`max-w-full overflow-x-auto overflow-y-hidden py-0.5 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};

export const MathText: React.FC<MathTextProps> = ({ text, className = '', dir = 'ltr' }) => {
  if (!text) return null;

  // Split by $$...$$ first, then inline $...$
  const tokens = text.split(/(\$\$[^$]+\$\$|\$[^$\n]+\$)/g);

  return (
    <span dir={dir} className={`inline leading-relaxed break-words ${className}`}>
      {tokens.map((tok, idx) => {
        if (!tok) return null;
        if (tok.startsWith('$$') && tok.endsWith('$$') && tok.length > 4) {
          const expr = tok.slice(2, -2).trim();
          return (
            <span
              key={idx}
              dir="ltr"
              className="block my-1.5 max-w-full overflow-x-auto overflow-y-hidden"
              dangerouslySetInnerHTML={{ __html: renderKatexSafe(expr, true) }}
            />
          );
        }
        if (tok.startsWith('$') && tok.endsWith('$') && tok.length > 2) {
          const expr = tok.slice(1, -1).trim();
          return (
            <span
              key={idx}
              dir="ltr"
              className="math-inline"
              dangerouslySetInnerHTML={{ __html: renderKatexSafe(expr, false) }}
            />
          );
        }
        return <React.Fragment key={idx}>{tok}</React.Fragment>;
      })}
    </span>
  );
};
