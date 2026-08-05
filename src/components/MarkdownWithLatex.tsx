import React from "react";
import Markdown from "react-markdown";
import { Latex } from "./Latex";

interface MarkdownWithLatexProps {
  children: string;
}

const childrenToText = (children: React.ReactNode): string => {
  if (children === null || children === undefined) return "";
  if (typeof children === "string" || typeof children === "number" || typeof children === "boolean") {
    return children.toString();
  }
  if (Array.isArray(children)) {
    return children.map(childrenToText).join("");
  }
  if (React.isValidElement(children)) {
    return childrenToText((children as any).props.children);
  }
  return "";
};

export const MarkdownWithLatex: React.FC<MarkdownWithLatexProps> = ({ children }) => {
  return (
    <Markdown
      components={{
        p: ({ children }) => {
          const text = childrenToText(children);
          return <p className="mb-2 leading-relaxed"><Latex>{text}</Latex></p>;
        },
        li: ({ children }) => {
          const text = childrenToText(children);
          return <li className="mb-1"><Latex>{text}</Latex></li>;
        },
        h1: ({ children }) => {
          const text = childrenToText(children);
          return <h1 className="text-xl font-bold font-serif my-2 text-[#1A1A1A]"><Latex>{text}</Latex></h1>;
        },
        h2: ({ children }) => {
          const text = childrenToText(children);
          return <h2 className="text-lg font-bold font-serif my-2 text-[#1A1A1A]"><Latex>{text}</Latex></h2>;
        },
        h3: ({ children }) => {
          const text = childrenToText(children);
          return <h3 className="text-md font-bold font-serif my-1 text-[#1A1A1A]"><Latex>{text}</Latex></h3>;
        },
        td: ({ children }) => {
          const text = childrenToText(children);
          return <td className="px-2 py-1"><Latex>{text}</Latex></td>;
        },
        th: ({ children }) => {
          const text = childrenToText(children);
          return <th className="px-2 py-1 font-bold"><Latex>{text}</Latex></th>;
        }
      }}
    >
      {children}
    </Markdown>
  );
};
