import React from "react";
import katex from "katex";

interface LatexProps {
  children?: string;
  text?: string;
  formula?: string;
  className?: string;
  block?: boolean;
}

export const Latex: React.FC<LatexProps> = ({ children, text, formula, className, block = false }) => {
  // Case 1: Pure single formula mode
  if (formula) {
    try {
      const html = katex.renderToString(formula, { displayMode: block, throwOnError: false });
      return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
    } catch {
      return <span className={className}>{formula}</span>;
    }
  }

  const rawText = children || text || "";
  if (!rawText) return null;

  // Case 2: Mixed text with inline $...$ or block $$...$$ delimiters
  // Split by block delimiters $$ first
  const blockParts = rawText.split(/\$\$(.*?)\$\$/gs);
  const elements: React.ReactNode[] = [];

  blockParts.forEach((part, index) => {
    // Even indices are plain text (or contain inline $...$)
    if (index % 2 === 0) {
      if (!part) return;
      // Split this segment by inline delimiters $
      const inlineParts = part.split(/\$(.*?)\$/gs);
      inlineParts.forEach((subPart, subIndex) => {
        if (subIndex % 2 === 0) {
          // Plain text
          if (subPart) {
            elements.push(<span key={`txt-${index}-${subIndex}`}>{subPart}</span>);
          }
        } else {
          // Inline math
          if (subPart) {
            try {
              const html = katex.renderToString(subPart, { displayMode: false, throwOnError: false });
              elements.push(
                <span
                  key={`inline-${index}-${subIndex}`}
                  dangerouslySetInnerHTML={{ __html: html }}
                />
              );
            } catch {
              elements.push(<code key={`inline-err-${index}-${subIndex}`}>{subPart}</code>);
            }
          }
        }
      });
    } else {
      // Block math
      if (part) {
        try {
          const html = katex.renderToString(part, { displayMode: true, throwOnError: false });
          elements.push(
            <div
              key={`block-${index}`}
              className="my-3 overflow-x-auto text-center py-1 bg-gray-50/50 border border-gray-100 rounded-sm"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        } catch {
          elements.push(
            <pre key={`block-err-${index}`} className="my-2 p-2 bg-gray-100 rounded text-center">
              {part}
            </pre>
          );
        }
      }
    }
  });

  return <span className={className}>{elements}</span>;
};
