import React from "react";
import { MathFunctionPreset } from "../types";
import { Latex } from "./Latex";

interface MathFormulaProps {
  currentFn: MathFunctionPreset;
  x0: number;
  deltaX: number;
  isSnapped: boolean;
}

export const MathFormula: React.FC<MathFormulaProps> = ({
  currentFn,
  x0,
  deltaX,
  isSnapped,
}) => {
  const y0 = currentFn.eval(x0);
  const xB = x0 + deltaX;
  const yB = currentFn.eval(xB);
  const dy = yB - y0;

  const formulaSnap = `f'(${x0.toFixed(2)}) = \\lim_{\\Delta x \\to 0} \\frac{\\Delta y}{\\Delta x} = ${
    currentFn.isDifferentiableAt(x0) && currentFn.leftDerivativeAt(x0) !== null
      ? currentFn.leftDerivativeAt(x0)!.toFixed(4)
      : "\\text{不存在(不可导)}"
  }`;

  const formulaExplore = `\\frac{\\Delta y}{\\Delta x} = \\frac{f(${xB.toFixed(3)}) - f(${x0.toFixed(3)})}{${deltaX.toFixed(3)}} = ${
    deltaX !== 0 ? (dy / deltaX).toFixed(4) : "\\text{未定义}"
  }`;

  return (
    <div className="bg-[#FDFCFB] border border-[#E8E4E1] rounded-sm p-5 flex flex-col justify-between shadow-none">
      <div className="flex items-center space-x-2 pb-2.5 border-b border-[#E8E4E1] mb-3">
        <span className="text-sm">🧮</span>
        <span className="text-xs uppercase tracking-wider font-bold text-[#2C3E50]">
          数学原理演化 (Formula Transition)
        </span>
      </div>

      <div className="flex-1 flex flex-col justify-center items-center space-y-4 py-3">
        {/* Dynamic Transition Box */}
        {isSnapped ? (
          <div className="flex flex-col items-center space-y-2.5 animate-fade-in text-center w-full">
            <span className="text-[10px] font-bold bg-white text-[#E74C3C] px-2.5 py-0.5 rounded-sm border border-[#E74C3C]/50 uppercase tracking-widest">
               瞬时演变：导数极限诞生
            </span>
            <div className="py-2 w-full overflow-x-auto">
              <Latex formula={formulaSnap} block className="text-lg md:text-xl text-[#E74C3C] font-bold" />
            </div>
            <p className="text-[11px] text-[#707070] max-w-xs leading-relaxed">
              当 Δx 恰好闭合归零时，割线平均斜率达到了极限状态，退化为了牛顿局部切线的微分率。
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center space-y-2.5 text-center w-full">
            <span className="text-[10px] font-bold bg-white text-[#3498DB] px-2.5 py-0.5 rounded-sm border border-[#3498DB]/50 uppercase tracking-widest">
               过程探索：割线差商比值
            </span>
            <div className="py-2 w-full overflow-x-auto">
              <Latex formula={formulaExplore} block className="text-lg md:text-xl text-[#3498DB] font-bold" />
            </div>
            <p className="text-[11px] text-[#707070] max-w-xs leading-relaxed">
              当前计算割线 AB 的平均坡度。调节 Δx 越小，割线斜率的值越靠近实际切线。
            </p>
          </div>
        )}
      </div>

      {/* Footer Latex math representation */}
      <div className="bg-[#F9F8F7] rounded-sm p-3 text-center border border-[#E8E4E1] w-full overflow-hidden">
        <span className="text-[9px] text-[#A0A0A0] uppercase tracking-wider font-bold font-mono block mb-1">
          LaTeX 严谨数学定义 (Formal Def)
        </span>
        <div className="text-xs text-[#2C3E50] font-mono py-1 overflow-x-auto w-full">
          <Latex
            formula={
              isSnapped
                ? `f'(x_0) = \\lim_{\\Delta x \\to 0} \\frac{f(x_0 + \\Delta x) - f(x_0)}{\\Delta x}`
                : `\\frac{\\Delta y}{\\Delta x} = \\frac{f(x_0 + \\Delta x) - f(x_0)}{\\Delta x}`
            }
            block
          />
        </div>
      </div>
    </div>
  );
};
