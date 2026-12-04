import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface MarkdownTextProps {
  content: string;
}

export const MarkdownText: React.FC<MarkdownTextProps> = ({ content }) => {
  const [copiedBlock, setCopiedBlock] = useState<number | null>(null);

  const blocks = content.split(/(```[\s\S]*?```)/g);

  const handleCopyCode = async (code: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedBlock(idx);
      setTimeout(() => setCopiedBlock(null), 1500);
    } catch {
      // Ignore clipboard failures silently
    }
  };

  const renderInline = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={i} className="font-semibold text-slate-100">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={i}
            className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-900/90 border border-cyan-500/20 text-cyan-300 text-[0.85em] font-mono"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
      if (linkMatch) {
        return (
          <a
            key={i}
            href={linkMatch[2]}
            target="_blank"
            rel="noopener noreferrer"
            className="text-cyan-400 underline underline-offset-2 hover:text-cyan-300"
          >
            {linkMatch[1]}
          </a>
        );
      }
      return <React.Fragment key={i}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-2.5 text-sm leading-relaxed text-slate-200">
      {blocks.map((block, blockIdx) => {
        if (block.startsWith('```') && block.endsWith('```')) {
          const lines = block.slice(3, -3).split('\n');
          const lang = lines[0]?.trim() || 'code';
          const codeBody = lines.slice(1).join('\n');
          return (
            <div
              key={blockIdx}
              className="rounded-lg overflow-hidden border border-cyan-500/20 bg-[#050914]"
            >
              <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800/80 bg-slate-900/60 text-xs font-mono text-slate-400">
                <span>{lang}</span>
                <button
                  type="button"
                  onClick={() => handleCopyCode(codeBody, blockIdx)}
                  className="inline-flex items-center gap-1.5 text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer"
                >
                  {copiedBlock === blockIdx ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 overflow-x-auto text-xs font-mono text-cyan-100 leading-relaxed">
                <code>{codeBody}</code>
              </pre>
            </div>
          );
        }

        const paragraphs = block.split(/\n{2,}/).filter((p) => p.trim().length > 0);
        return paragraphs.map((para, pIdx) => {
          const lines = para.split('\n');
          const isList = lines.every((l) => /^\s*[-*•]\s+/.test(l) || /^\s*\d+\.\s+/.test(l));

          if (isList) {
            return (
              <ul key={`${blockIdx}-${pIdx}`} className="space-y-1.5 pl-4 list-disc marker:text-cyan-400">
                {lines.map((line, lIdx) => (
                  <li key={lIdx} className="text-slate-200">
                    {renderInline(line.replace(/^\s*(?:[-*•]|\d+\.)\s+/, ''))}
                  </li>
                ))}
              </ul>
            );
          }

          return (
            <div key={`${blockIdx}-${pIdx}`} className="space-y-1">
              {lines.map((line, lIdx) => {
                if (line.startsWith('### ')) {
                  return (
                    <h4 key={lIdx} className="text-sm font-semibold text-cyan-200 pt-1">
                      {renderInline(line.slice(4))}
                    </h4>
                  );
                }
                if (line.startsWith('## ')) {
                  return (
                    <h3 key={lIdx} className="text-base font-semibold text-white pt-1.5">
                      {renderInline(line.slice(3))}
                    </h3>
                  );
                }
                if (line.startsWith('# ')) {
                  return (
                    <h2 key={lIdx} className="text-lg font-semibold text-white pt-1.5">
                      {renderInline(line.slice(2))}
                    </h2>
                  );
                }
                return <p key={lIdx}>{renderInline(line)}</p>;
              })}
            </div>
          );
        });
      })}
    </div>
  );
};
