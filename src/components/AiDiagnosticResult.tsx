import React from "react";
import { MarkdownWithLatex } from "./MarkdownWithLatex";

interface AiDiagnosticResultProps {
  explanation: string;
  isLoading: boolean;
  onClear: () => void;
}

export const AiDiagnosticResult: React.FC<AiDiagnosticResultProps> = ({
  explanation,
  isLoading,
  onClear,
}) => {
  if (!explanation && !isLoading) return null;

  return (
    <div className="bg-[#FDFCFB] border-l-4 border-l-[#2C3E50] border-t border-r border-b border-[#E8E4E1] rounded-sm p-6 relative flex flex-col justify-between shadow-2xs">
      {/* Container Header */}
      <div className="flex items-center justify-between border-b border-[#E8E4E1] pb-3 mb-4">
        <div className="flex items-center space-x-2">
          <span className="text-lg">🎓</span>
          <div>
            <h4 className="text-xs font-bold text-[#1A1A1A] uppercase tracking-widest font-serif italic">
               AI 导师瞬时极限洞察报告
            </h4>
            <span className="text-[9px] text-[#A0A0A0] font-mono tracking-wider block">
              Calculus Semantic Diagnostics & Explainer
            </span>
          </div>
        </div>
        {explanation && (
          <button
            onClick={onClear}
            className="text-[9px] uppercase tracking-wider font-bold bg-[#F9F8F7] border border-[#E8E4E1] text-[#707070] hover:text-[#1A1A1A] px-3 py-1.5 rounded-sm transition-all cursor-pointer shadow-3xs active:scale-95"
          >
            清除诊断
          </button>
        )}
      </div>

      {/* Render AI Content */}
      <div className="flex-1 overflow-y-auto max-h-[300px] pr-1 scrollbar-thin">
        {isLoading ? (
          <div className="py-8 flex flex-col items-center justify-center space-y-3">
            <div className="flex space-x-2 justify-center items-center">
              <div className="w-2 h-2 bg-[#2C3E50] rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
              <div className="w-2 h-2 bg-[#2C3E50] rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
              <div className="w-2 h-2 bg-[#2C3E50] rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
            </div>
            <p className="text-[11px] text-[#707070] font-serif italic tracking-wide">
               正在求索极限真理与瞬时切率诊断... 
            </p>
          </div>
        ) : (
          <div className="markdown-body text-[#2C3E50] text-xs md:text-sm leading-relaxed space-y-3">
            <MarkdownWithLatex>{explanation}</MarkdownWithLatex>
          </div>
        )}
      </div>

      {/* Footer Decoration */}
      <div className="mt-4 pt-3 border-t border-[#E8E4E1]/80 flex justify-between items-center text-[9px] uppercase tracking-widest font-bold text-[#A0A0A0]">
        <span>基于 Google Gemini 模型进行微积分深度诊断</span>
        <span>瞬时之幻实验室 © 2026</span>
      </div>
    </div>
  );
};
