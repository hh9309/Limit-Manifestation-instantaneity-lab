import React, { useState, useEffect, useRef } from "react";
import { MathFunctionPreset } from "../types";
import { FUNCTIONS_PRESETS } from "../data";
import { compileExpression, estimateDerivative } from "../utils/mathParser";
import { Play, Pause, Sparkles, Flame, HelpCircle, Activity } from "lucide-react";

interface ControlPanelProps {
  currentFn: MathFunctionPreset;
  setCurrentFn: (fn: MathFunctionPreset) => void;
  x0: number;
  setX0: (val: number) => void;
  deltaX: number;
  setDeltaX: (val: number) => void;
  isSnapped: boolean;
  setIsSnapped: (val: boolean) => void;
  onDiagnose: () => Promise<void>;
  aiOutput: string;
  isAiLoading: boolean;
  isParadoxMode: boolean;
  toggleParadoxMode: () => void;
}

export const ControlPanel: React.FC<ControlPanelProps> = ({
  currentFn,
  setCurrentFn,
  x0,
  setX0,
  deltaX,
  setDeltaX,
  isSnapped,
  setIsSnapped,
  onDiagnose,
  aiOutput,
  isAiLoading,
  isParadoxMode,
  toggleParadoxMode,
}) => {
  const [customExpr, setCustomExpr] = useState("x^2 - x");
  const [error, setError] = useState<string | null>(null);

  const [animMode, setAnimMode] = useState<"off" | "convergence" | "swing" | "drift">("off");
  const animRef = useRef<number | null>(null);
  const animTimeRef = useRef<number>(0);
  const driftDirRef = useRef<number>(1);

  // Maintain refs of active values to resolve function call state-update restrictions
  const x0Ref = useRef(x0);
  const deltaXRef = useRef(deltaX);

  useEffect(() => {
    x0Ref.current = x0;
  }, [x0]);

  useEffect(() => {
    deltaXRef.current = deltaX;
  }, [deltaX]);

  // Stop animation if we switch presets
  useEffect(() => {
    setAnimMode("off");
  }, [currentFn]);

  // Differential Multi-Mode Animation Loop
  useEffect(() => {
    if (animMode !== "off") {
      animTimeRef.current = 0;
      let lastTime = performance.now();

      const animate = (now: number) => {
        const dt = Math.min(0.03, (now - lastTime) / 1000); // capped to avoid huge jumps
        lastTime = now;

        if (animMode === "convergence") {
          const prev = deltaXRef.current;
          const next = prev * 0.955;
          if (Math.abs(next) < 0.008) {
            setIsSnapped(true);
            setAnimMode("off");
            setDeltaX(0);

            // Brief elegant pause at pure tangent, then flip direction to converge from the other side
            setTimeout(() => {
              setDeltaX(prev > 0 ? -1.3 : 1.3);
              setIsSnapped(false);
              setAnimMode("convergence");
            }, 950);
          } else {
            setIsSnapped(false);
            setDeltaX(next);
          }
        } 
        else if (animMode === "swing") {
          animTimeRef.current += dt * 2.2; // swing speed
          const nextVal = 1.3 * Math.sin(animTimeRef.current);
          setDeltaX(nextVal);
          setIsSnapped(Math.abs(nextVal) < 0.015);
        } 
        else if (animMode === "drift") {
          const minBound = currentFn.rangeX[0] + 0.45;
          const maxBound = currentFn.rangeX[1] - 0.45;

          let next = x0Ref.current + driftDirRef.current * dt * 0.75;
          if (next <= minBound) {
            next = minBound;
            driftDirRef.current = 1;
          } else if (next >= maxBound) {
            next = maxBound;
            driftDirRef.current = -1;
          }
          setX0(next);
        }

        animRef.current = requestAnimationFrame(animate);
      };

      animRef.current = requestAnimationFrame(animate);
    } else {
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
      }
    }
    return () => {
      if (animRef.current) {
        cancelAnimationFrame(animRef.current);
      }
    };
  }, [animMode, currentFn]);

  const handleApplyCustom = () => {
    try {
      const raw = customExpr.trim();
      if (!raw) {
        setError("表达式不能为空");
        return;
      }
      const compiled = compileExpression(raw);
      const testVal = compiled(1.0);

      const customPreset: MathFunctionPreset = {
        id: "custom",
        name: `🔮 自定义：f(x) = ${raw}`,
        expression: `f(x) = ${raw}`,
        latexExpression: `f(x) = ${raw}`,
        info: "这是您自主输入的表达式模型。我们使用通用的高精度双侧割线极限（双侧差商导数估计法）自动预测其左右导数、尖点属性与可导特性！您可以任意平移 $x_0$ 探索切线收敛过程。",
        defaultX0: 1.0,
        rangeX: [-3.0, 3.0],
        rangeY: [-4.0, 4.0],
        isDifferentiableAt: (x) => {
          const d = estimateDerivative(compiled, x);
          return d !== null;
        },
        leftDerivativeAt: (x) => estimateDerivative(compiled, x, "left"),
        rightDerivativeAt: (x) => estimateDerivative(compiled, x, "right"),
        eval: compiled,
      };

      setCurrentFn(customPreset);
      setX0(1.0);
      setDeltaX(0.8);
      setIsSnapped(false);
      setError(null);
    } catch (err: any) {
      setError("公式语法错误，请检查括号与符号（如 2*x 需加 *）。");
    }
  };

  const handleInputChange = (val: string) => {
    setCustomExpr(val);
    setError(null);
  };

  // Generate Table data dynamically based on selected standard steps + active chosen slide.
  const computeTableRows = () => {
    // Standard delta steps to showcase progressiveness
    const showcaseSteps = [1.0, 0.1, 0.01, 0.001];
    
    // Also include current active deltaX if it isn't zero
    const finalSteps = [...showcaseSteps];
    if (Math.abs(deltaX) > 1e-4 && !showcaseSteps.includes(Math.abs(deltaX))) {
      // Put it sorted
      finalSteps.push(Number(deltaX.toFixed(4)));
      finalSteps.sort((a, b) => Math.abs(b) - Math.abs(a));
    }

    const yA = currentFn.eval(x0);
    const isDiff = currentFn.isDifferentiableAt(x0);
    const kTangent = isDiff ? currentFn.leftDerivativeAt(x0) : null;

    return finalSteps.map((dVal) => {
      const parentDx = dVal;
      const xB = x0 + parentDx;
      const yB = currentFn.eval(xB);
      
      const dy = yB - yA;
      const kSecant = parentDx !== 0 ? dy / parentDx : 0;
      
      let errorStr = "N/A";
      if (kTangent !== null) {
        errorStr = Math.abs(kSecant - kTangent).toFixed(4);
      } else {
        errorStr = "不可导";
      }

      return {
        stepDx: parentDx,
        coordB: `(${xB.toFixed(3)}, ${yB.toFixed(3)})`,
        kSec: kSecant.toFixed(4),
        err: errorStr,
      };
    });
  };

  const tableData = computeTableRows();

  // Reset to default on switching functions
  const handleFunctionChange = (id: string) => {
    const fn = FUNCTIONS_PRESETS.find((f) => f.id === id);
    if (fn) {
      setCurrentFn(fn);
      setX0(fn.defaultX0);
      setDeltaX(0.8);
      setIsSnapped(false);
    }
  };

  const handleDeltaChange = (val: number) => {
    setAnimMode("off");
    if (Math.abs(val) < 0.05) {
      setDeltaX(0);
      setIsSnapped(true);
    } else {
      setDeltaX(val);
      setIsSnapped(false);
    }
  };

  return (
    <div className="bg-[#FDFCFB] border border-[#E8E4E1] rounded-sm p-6 space-y-6 flex flex-col h-full overflow-y-auto">
      {/* Title */}
      <div className="border-b border-[#E8E4E1] pb-3">
        <h3 className="text-xs font-bold text-[#1A1A1A] tracking-wider uppercase">
          🕹️ 实验室控制主调器 (Control Deck)
        </h3>
        <p className="text-[11px] text-[#707070] mt-1 leading-normal">
          改变算子自变量, 并在显微镜及数值格查看微积分瞬时收敛性。
        </p>
      </div>

      {/* Paradox Mode Premium Control Card */}
      <div className={`p-4 rounded-sm border transition-shadow duration-300 ${
        isParadoxMode 
          ? "bg-[#160B24] border-[#8B5CF6] text-purple-100 shadow-[0_0_15px_rgba(139,92,246,0.2)]" 
          : "bg-white border-[#E8E4E1] text-[#2C3E50]"
      }`}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className={`text-base select-none ${isParadoxMode ? "animate-pulse text-purple-400" : "text-gray-400 font-bold"}`}>
              {isParadoxMode ? "👾" : "🧩"}
            </span>
            <div>
              <h4 className={`text-[11.5px] font-black uppercase tracking-wider ${isParadoxMode ? "text-purple-300" : "text-[#1A1A1A]"}`}>
                数学病态 悖论模式 (Paradox Mode)
              </h4>
              <p className={`text-[9.5px] ${isParadoxMode ? "text-purple-200/80" : "text-[#707070]"} mt-0.5 leading-tight`}>
                {isParadoxMode ? "病态连续不可导函数已激活" : "开启后，一键切换至处处连续但处处不可导的病态函数"}
              </p>
            </div>
          </div>

          {/* Fancy Toggle Switch */}
          <button
            onClick={toggleParadoxMode}
            className={`relative inline-flex h-5.5 w-10.5 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
              isParadoxMode ? "bg-[#8B5CF6]" : "bg-gray-200"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
                isParadoxMode ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {isParadoxMode && (
          <div className="mt-3.5 pt-3 border-t border-purple-900/40 space-y-2.5 text-[10.5px] text-purple-200 leading-relaxed font-sans">
            <div className="bg-purple-950/40 p-2.5 rounded border border-[#8B5CF6]/30 font-mono text-[9px] text-purple-200 select-none">
              🎯 <strong>挑战任务</strong>: 拖拽滑动 $\Delta x \to 0$ 或点击【一键合并】，观察端点 B 的割线斜率趋势。你能为它寻找一个唯一的“瞬时切线斜率”作为其导数吗？
              <div className="mt-1 text-yellow-300 font-bold flex items-center gap-1">
                <span>🤔 思考</span>: 哪怕微观无限放大，它为什么依然布满锯齿？
              </div>
            </div>
            
            <p className="opacity-95 leading-normal">
              <strong>悖论揭秘</strong>: 这是著名的 <strong>魏尔斯特拉斯函数 (Weierstrass Function)</strong>。它在全实数域连续，但由于它在每一个点都有局部的无限锯齿结构，导致在任何位置割线斜率都发开发散，<strong>处处不可导</strong>！人类传统的“以直代曲”直觉得到了终极挑战。
            </p>
            <div className="flex items-center gap-1.5 text-[9.5px] bg-[#8B5CF6]/20 text-purple-200 px-2.5 py-1 rounded border border-[#8B5CF6]/30 w-fit">
              <span className="w-1.5 h-1.5 bg-[#8B5CF6] rounded-full animate-ping" />
              <span>微分局部线性化极限在此失效 崩塌中</span>
            </div>
          </div>
        )}
      </div>

      {/* Preset Selector */}
      <div className="space-y-3">
        <label className="text-[10px] font-bold text-[#A0A0A0] uppercase tracking-[0.15em] block">
          第一步：切换探索函数
        </label>
        <div className="grid grid-cols-1 gap-2">
          {FUNCTIONS_PRESETS.map((item) => {
            const isSelected = currentFn.id === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleFunctionChange(item.id)}
                className={`py-2.5 px-4 rounded-sm text-xs font-bold text-left border transition-all flex items-center justify-between cursor-pointer ${
                  isSelected
                    ? "bg-[#F9F8F7] text-[#1A1A1A] border-[#2C3E50] shadow-2xs"
                    : "bg-white hover:bg-[#F9F8F7]/40 text-[#707070] border-[#E8E4E1]"
                }`}
              >
                <div className="space-y-0.5 max-w-[80%]">
                  <span className="block text-[11px] font-bold truncate">
                     {item.name}
                  </span>
                  <span className="block font-mono text-[9px] opacity-70">
                    {item.expression}
                  </span>
                </div>
                {isSelected ? (
                  <span className="text-[9px] uppercase tracking-wider text-[#2C3E50] font-bold bg-white border border-[#2C3E50]/40 px-2 py-0.5 rounded-sm">Selected</span>
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Custom Input Field */}
        <div className={`p-3.5 border rounded-sm space-y-2.5 transition-all ${
          currentFn.id === "custom" 
            ? "bg-[#F9F8F7] border-[#2C3E50] shadow-2xs" 
            : "bg-white border-[#E8E4E1]"
        }`}>
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-bold text-[#2C3E50] uppercase tracking-wider flex items-center gap-1">
              🧪 探索自定义函数 (Custom Formula)
            </span>
            {currentFn.id === "custom" && (
              <span className="text-[9px] uppercase tracking-wider text-[#2C3E50] font-bold bg-white border border-[#2C3E50]/40 px-2 py-0.5 rounded-sm">
                Selected
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-mono font-bold text-[#A0A0A0]">
                f(x) =
              </span>
              <input
                type="text"
                placeholder="x^2 - x"
                value={customExpr}
                onChange={(e) => handleInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleApplyCustom();
                  }
                }}
                className={`w-full pl-12 pr-3 py-1.5 border rounded-sm font-mono text-xs focus:outline-none focus:ring-1 focus:ring-[#2C3E50]/30 transition-all ${
                  error ? "border-[#E74C3C] bg-red-50/10" : "border-[#E8E4E1] bg-white focus:border-[#2C3E50]"
                }`}
              />
            </div>
            <button
              onClick={handleApplyCustom}
              className="px-3 py-1.5 bg-[#2C3E50] hover:bg-[#1A1A1A] text-white text-[11px] font-bold rounded-sm border border-[#2C3E50] cursor-pointer transition-all whitespace-nowrap active:scale-97 shadow-3xs"
            >
              应用探索
            </button>
          </div>
          {error ? (
            <p className="text-[9px] text-[#E74C3C] leading-normal">{error}</p>
          ) : (
            <p className="text-[9px] text-[#707070] leading-normal">
              支持：<code className="font-mono bg-gray-100 px-0.5 rounded text-[8px]">x</code>、<code className="font-mono bg-gray-100 px-0.5 rounded text-[8px]">+ - * / ^</code>、<code className="font-mono bg-gray-100 px-0.5 rounded text-[8px]">sin/cos/tan/abs/sqrt/exp/ln</code>。
            </p>
          )}
        </div>

        {/* Function education description block */}
        <div className="bg-[#F9F8F7] rounded-sm p-3.5 text-[11px] text-[#707070] leading-relaxed border border-[#E8E4E1] italic">
          <span className="font-bold text-[#2C3E50] block not-italic mb-1">ℹ️ 几何科普:</span>
          {currentFn.info}
        </div>
      </div>

      {/* Sliders Control area */}
      <div className="space-y-5 pt-1 border-t border-[#E8E4E1]">
        <label className="text-[10px] font-bold text-[#A0A0A0] uppercase tracking-[0.15em] block">
          第二步：多变量精细微调
        </label>

        {/* Slider for x0 */}
        <div className="space-y-2">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-[#2C3E50] text-[11px] uppercase tracking-wider">
              研究切点位置 $x_0$ (点 A):
            </span>
            <span className="font-mono font-bold text-[#E74C3C] bg-white border border-[#E8E4E1] px-2.5 py-0.5 rounded-sm text-[10px] shadow-3xs">
              A_x = {x0.toFixed(3)}
            </span>
          </div>
          <input
            id="slider-x0"
            type="range"
            min={currentFn.rangeX[0] + 0.3}
            max={currentFn.rangeX[1] - 0.3}
            step="0.01"
            value={x0}
            onChange={(e) => {
              setAnimMode("off");
              setX0(Number(e.target.value));
            }}
            className="w-full h-1 bg-[#E8E4E1] rounded-sm appearance-none cursor-pointer accent-[#E74C3C]"
          />
          <div className="flex justify-between text-[9px] font-mono text-[#A0A0A0]">
            <span>左限: {currentFn.rangeX[0].toFixed(1)}</span>
            <span>当前: {x0.toFixed(2)}</span>
            <span>右限: {currentFn.rangeX[1].toFixed(1)}</span>
          </div>
        </div>

        {/* Slider for Δx */}
        <div className="space-y-4 pt-1">
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <span className="font-bold text-[#2C3E50] text-[11px] uppercase tracking-wider">
                割差间距 $\Delta x$ (A-B纵横偏置):
              </span>
              <span className="font-mono font-bold text-[#3498DB] bg-white border border-[#E8E4E1] px-2.5 py-0.5 rounded-sm text-[10px] shadow-3xs">
                {isSnapped ? "→ 0 (极限界满)" : `Δx = ${deltaX.toFixed(4)}`}
              </span>
            </div>
            <input
              id="slider-delta"
              type="range"
              min="-1.5"
              max="1.5"
              step="0.005"
              value={deltaX}
              onChange={(e) => handleDeltaChange(Number(e.target.value))}
              className="w-full h-1 bg-[#E8E4E1] rounded-sm appearance-none cursor-pointer accent-[#3498DB]"
            />
          </div>

          {/* Differential Animation Theater Section */}
          <div className="bg-[#FAF8F5] border border-[#E8E4E1] p-3.5 rounded-sm space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-[10px] font-bold text-[#2C3E50] uppercase tracking-wider flex items-center gap-1">
                🎭 微分极限动画剧场 (Animation Theater)
              </span>
              {animMode !== "off" && (
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => {
                  if (animMode === "convergence") {
                    setAnimMode("off");
                  } else {
                    setIsSnapped(false);
                    setDeltaX(1.3);
                    setAnimMode("convergence");
                  }
                }}
                className={`p-2 rounded-sm border text-left transition-all cursor-pointer hover:scale-[1.01] ${
                  animMode === "convergence"
                    ? "bg-indigo-50 border-indigo-500 shadow-2xs text-indigo-950"
                    : "bg-white border-[#E8E4E1] hover:bg-[#F9F8F7]/40 text-[#707070]"
                }`}
                title="开启自动极近逼近 Δx → 0 演示"
              >
                <div className="font-bold text-[10px] flex items-center gap-1">
                  <span>📈</span> 极限界逼近
                </div>
                <span className="text-[8.5px] block opacity-90 mt-0.5 leading-normal">
                  微分极限微元动态逼近。
                </span>
              </button>

              <button
                onClick={() => {
                  if (animMode === "swing") {
                    setAnimMode("off");
                  } else {
                    setAnimMode("swing");
                  }
                }}
                className={`p-2 rounded-sm border text-left transition-all cursor-pointer hover:scale-[1.01] ${
                  animMode === "swing"
                    ? "bg-blue-50 border-blue-500 shadow-2xs text-blue-950"
                    : "bg-white border-[#E8E4E1] hover:bg-[#F9F8F7]/40 text-[#707070]"
                }`}
                title="开启割线大钟摆周期摆动"
              >
                <div className="font-bold text-[10px] flex items-center gap-1">
                  <span>⚖️</span> 割线大钟摆
                </div>
                <span className="text-[8.5px] block opacity-90 mt-0.5 leading-normal">
                  割线围绕切点发生周期往复摆动。
                </span>
              </button>

              <button
                onClick={() => {
                  if (animMode === "drift") {
                    setAnimMode("off");
                  } else {
                    setAnimMode("drift");
                  }
                }}
                className={`p-2 rounded-sm border text-left transition-all cursor-pointer hover:scale-[1.01] ${
                  animMode === "drift"
                    ? "bg-rose-50 border-rose-500 shadow-2xs text-rose-950"
                    : "bg-white border-[#E8E4E1] hover:bg-[#F9F8F7]/40 text-[#707070]"
                }`}
                title="切点 A 和切线沿曲线漫游"
              >
                <div className="font-bold text-[10px] flex items-center gap-1">
                  <span>🚘</span> 切线曲线漫游
                </div>
                <span className="text-[8.5px] block opacity-90 mt-0.5 leading-normal">
                  切点 A 带动切线沿曲线平滑运行。
                </span>
              </button>

              <button
                onClick={() => {
                  setAnimMode("off");
                  setDeltaX(0);
                  setIsSnapped(true);
                }}
                className={`p-2 rounded-sm border text-left transition-all cursor-pointer hover:scale-[1.01] flex flex-col justify-center ${
                  animMode === "off" && isSnapped
                    ? "bg-emerald-50 border-emerald-500 text-emerald-950"
                    : "bg-white border-[#E8E4E1] hover:bg-[#F9F8F7]/40 text-[#707070]"
                }`}
                title="一键将 Δx 分离逼近归零"
              >
                <div className="font-bold text-[10px] flex items-center gap-1">
                  <span>🎯</span> 一键合并 (Δx→0)
                </div>
                <span className="text-[8.5px] block opacity-90 mt-0.5 leading-normal">
                  零极限瞬时拼合重合生成切线。
                </span>
              </button>
            </div>

            {animMode !== "off" && (
              <div className="text-[9px] bg-white border border-[#E8E4E1] p-1.5 px-2.5 rounded-sm text-slate-500 flex justify-between items-center select-none animate-fade-in">
                <span className="flex items-center gap-1">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  放映中：<strong>{animMode === "convergence" ? "极限界逼近" : animMode === "swing" ? "割线大钟摆" : "切点漫游"}</strong>
                </span>
                <button 
                  onClick={() => setAnimMode("off")}
                  className="text-red-500 hover:text-red-700 font-bold underline text-[9.5px] cursor-pointer"
                >
                  停止放映
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Numeric Progressive table */}
      <div className="space-y-3 pt-2 border-t border-[#E8E4E1]">
        <label className="text-[10px] font-bold text-[#A0A0A0] uppercase tracking-[0.15em] block">
          第三步：数值渐进分析表 (Progressive Stream)
        </label>
        <div className="border border-[#E8E4E1] rounded-sm overflow-hidden bg-white">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#F9F8F7] border-b border-[#E8E4E1] text-[9px] font-bold text-[#707070] uppercase tracking-widest font-mono">
                <th className="py-2.5 px-3 border-r border-[#E8E4E1] w-[20%]">$\Delta x$</th>
                <th className="py-2.5 px-2 border-r border-[#E8E4E1]">端点 B 坐标</th>
                <th className="py-2.5 px-2 border-r border-[#E8E4E1]">割线斜率 $k$</th>
                <th className="py-2.5 px-3 text-right">误差 |k_割 - k_切|</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EFEE] font-mono text-[10px] text-[#2C3E50]">
              {tableData.map((row, idx) => {
                const isClientCurrent = Number(row.stepDx) === Number(deltaX);
                return (
                  <tr
                    key={idx}
                    className={`hover:bg-[#F9F8F7]/40 transition-colors ${
                      isClientCurrent ? "bg-[#F1F9FF] text-[#3498DB] font-bold" : ""
                    }`}
                  >
                    <td className="py-2 px-3 border-r border-[#E8E4E1] text-[#707070]">
                      {isClientCurrent ? `⭐ ${row.stepDx.toFixed(3)}` : row.stepDx.toFixed(3)}
                    </td>
                    <td className="py-2 px-2 border-r border-[#E8E4E1] text-[#A0A0A0] text-[9px]">{row.coordB}</td>
                    <td className="py-2 px-2 border-r border-[#E8E4E1] font-bold">{row.kSec}</td>
                    <td className="py-2 px-3 text-right text-[#E74C3C] font-semibold">{row.err}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-[9px] text-[#A0A0A0] leading-relaxed italic pl-0.5">
          * 浅蓝色背景单元格标注您滑块或直接拖动调节对应的实测 $\Delta x$ 比照行。
        </p>
      </div>

      {/* AI Diagnositc interface */}
      <div className="space-y-3.5 pt-4 border-t border-[#E8E4E1] flex-1 flex flex-col justify-end">
        <div className="flex items-center space-x-1.5">
          <span className="text-sm">✨</span>
          <span className="text-[10px] font-bold text-[#2C3E50] uppercase tracking-[0.12em]">
            第四步：大模型导师深度诊断
          </span>
        </div>

        {/* Diagnose execution button */}
        <button
          onClick={onDiagnose}
          disabled={isAiLoading}
          className={`w-full py-3 rounded-sm text-xs uppercase tracking-widest font-bold transition-all flex items-center justify-center space-x-2 border cursor-pointer ${
            isAiLoading
              ? "bg-[#F9F8F7] text-[#A0A0A0] border-[#E8E4E1] cursor-not-allowed"
              : "bg-[#2C3E50] hover:bg-[#1A1A1A] text-white border-[#2C3E50] active:scale-98 shadow-xs"
          }`}
        >
          {isAiLoading ? (
            <>
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-[#A0A0A0] font-sans" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <span>正在向神坛微积分思想者求索...</span>
            </>
          ) : (
            <>
              <span>💡 瞬时进行「AI 深度原理解析」</span>
            </>
          )}
        </button>

        {/* Quick info if AI not generated yet */}
        {!aiOutput && !isAiLoading && (
          <p className="text-[10px] text-[#707070] leading-relaxed pl-0.5">
            AI 导师深度剖析您当前参数位置 $x_0$ 及逼近演化，向您直角解构为何在该点能够“以直代曲”或为何此处发生不可导偏折。
          </p>
        )}
      </div>
    </div>
  );
};
