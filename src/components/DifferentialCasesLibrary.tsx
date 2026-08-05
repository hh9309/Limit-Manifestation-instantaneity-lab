import React, { useState, useEffect, useRef } from "react";
import { Play, Pause, HelpCircle, AlertTriangle, CheckCircle, ArrowRight, RefreshCw, Zap } from "lucide-react";

interface DiffCase {
  id: string;
  name: string;
  formula: string;
  desc: string;
  x0: number;
  evalFn: (x: number) => number;
  derivFn: (x: number) => number;
  limitDesc: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  pointName: string;
  behavior: "smooth" | "sharp" | "oscillate" | "vertical";
}

const DIFF_CASES: DiffCase[] = [
  {
    id: "parabola",
    name: "🏆 光滑抛物线：局部线性化之模范",
    formula: "f(x) = x²",
    desc: "最柔美平衡的基础连续函数。在选定点处，切线与曲线极其贴合。随着 Δx 缩短，割线匀速平滑偏转，两斜率差呈线性极快收窄，完美展示「以直代曲」的理论美感阶梯。",
    x0: 1.0,
    evalFn: (x) => x * x,
    derivFn: (x) => 2 * x,
    limitDesc: "当极限逼近时，割线斜率k_sec平滑收敛于导数k_tan = 2.00。残离高度(误差)以二次方效率快速消融至绝对零度。",
    minX: -0.2,
    maxX: 2.2,
    minY: -0.2,
    maxY: 4.5,
    pointName: "A (1, 1)",
    behavior: "smooth"
  },
  {
    id: "abs_val",
    name: "⚡ 绝对值折线：不可逾越的折拐尖点",
    formula: "f(x) = |x|",
    desc: "经典不可导的奇异点。两边割线在此点交错对撞。无论 $\\Delta x$ 缩小得多么微茫，一侧斜率永保恒负，另一侧恒正。极限发散，揭示局部不可线性化的「机械硬壳」边界。",
    x0: 0.0,
    evalFn: (x) => Math.abs(x),
    derivFn: (x) => 0.0, // Indeterminate but we will handle slopes left and right in logic
    limitDesc: "左极限逼近斜率恒定为 -1，右极限逼近斜率恒定为 +1。由于左右导数无法妥协合并，尖折点处切线斜率终究不能成立！",
    minX: -1.2,
    maxX: 1.2,
    minY: -0.2,
    maxY: 1.4,
    pointName: "不可导尖点 A (0, 0)",
    behavior: "sharp"
  },
  {
    id: "sin_one_over_x",
    name: "🌀 高频拓扑正弦：无穷狂野的振荡发散",
    formula: "f(x) = sin(1.5/x)",
    desc: "极致恐怖且诱人的拓扑发散黑洞。当自变量逼近零点，其频率狂飙至无穷。任何微小的 $\\Delta x$ 改变都会使切剖割线在正负斜率高耸极值间疯狂横跳，形成无序的极限崩塌。",
    x0: 0.15,
    evalFn: (x) => Math.sin(1.5 / (x === 0 ? 1e-5 : x)),
    derivFn: (x) => -1.5 * Math.cos(1.5 / x) / (x * x),
    limitDesc: "极限极其狂野地振荡，割线旋转斜率在 -12.5 与 +12.5 之间高频高幅振荡，导数极限完全发散不存在！",
    minX: 0.02,
    maxX: 0.45,
    minY: -1.2,
    maxY: 1.2,
    pointName: "高频测试点 A (0.15, -0.54)",
    behavior: "oscillate"
  },
  {
    id: "cube_root",
    name: "🧱 奇峭立方根：九十度通天垂直切线",
    formula: "f(x) = x^(1/3)",
    desc: "垂直切线奇异案例。中心点两侧极其陡峻如万丈绝壁。当在零点缩减偏置时，过切斜率单调暴增。直到偏置归零瞬间，切线角度撞向 pure 90°，斜率登天至无穷大。",
    x0: 0.0,
    evalFn: (x) => {
      if (x < 0) return -Math.pow(-x, 1/3);
      return Math.pow(x, 1/3);
    },
    derivFn: (x) => 1.0, // Limit goes to infinity
    limitDesc: "当 Δx 趋于0时，割线斜率爆表攀升：k_sec ＝ 15.0 → 200.0 → ＋∞。虽然切线确实矗立，但对应的代数斜率导数值不存在。",
    minX: -1.0,
    maxX: 1.0,
    minY: -1.1,
    maxY: 1.1,
    pointName: "零驻点 A (0, 0)",
    behavior: "vertical"
  }
];

export const DifferentialCasesLibrary: React.FC = () => {
  const [activeCaseId, setActiveCaseId] = useState<string>("parabola");
  const [deltaX, setDeltaX] = useState<number>(0.65);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const animationRef = useRef<number | null>(null);

  const activeCase = DIFF_CASES.find((c) => c.id === activeCaseId) || DIFF_CASES[0];

  // Convergence auto play simulation
  useEffect(() => {
    if (isPlaying) {
      let start: number | null = null;
      const animate = (timestamp: number) => {
        if (!start) start = timestamp;
        const elapsed = timestamp - start;
        
        // Loop every 3.2 seconds
        const progress = (elapsed % 3200) / 3200;
        
        // Smooth exponential snap down to ~0.01 and loops back
        let val = 0.65 * Math.pow(0.04, progress);
        if (progress > 0.92) {
          val = 0.001; // Snap to zero limit preview
        }
        setDeltaX(val);

        animationRef.current = requestAnimationFrame(animate);
      };
      animationRef.current = requestAnimationFrame(animate);
    } else {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying]);

  // Handle case change
  const handleCaseChange = (id: string) => {
    setActiveCaseId(id);
    setIsPlaying(false);
    // Reset delta values reasonably for specific cases context
    if (id === "sin_one_over_x") {
      setDeltaX(0.08); // Smaller range for highly explosive wave
    } else {
      setDeltaX(0.65);
    }
  };

  // SVG coordinate conversions
  const svgW = 480;
  const svgH = 220;
  const padding = 25;

  const toSvgCoords = (xMath: number, yMath: number) => {
    const c = activeCase;
    const xPct = (xMath - c.minX) / (c.maxX - c.minX);
    const yPct = (yMath - c.minY) / (c.maxY - c.minY);

    const plotX = padding + xPct * (svgW - 2 * padding);
    const plotY = (svgH - padding) - yPct * (svgH - 2 * padding);
    return { x: plotX, y: plotY };
  };

  // Generate math curve rendering path
  const curveSteps = 160;
  const generateCurvePath = () => {
    const c = activeCase;
    const pts: string[] = [];
    for (let i = 0; i <= curveSteps; i++) {
      const xMath = c.minX + (i / curveSteps) * (c.maxX - c.minX);
      const yMath = c.evalFn(xMath);
      const pt = toSvgCoords(xMath, yMath);
      if (pt.y >= 5 && pt.y <= svgH - 5) {
        pts.push(`${pt.x},${pt.y}`);
      }
    }
    return `M ${pts.join(" L ")}`;
  };

  // Draw secant line connecting A (x0) and B (x0 + deltaX)
  const getSecantAndTangentDetails = () => {
    const c = activeCase;
    const x0 = c.x0;
    const x1 = x0 + deltaX;

    const y0 = c.evalFn(x0);
    const y1 = c.evalFn(x1);

    const ptA = toSvgCoords(x0, y0);
    const ptB = toSvgCoords(x1, y1);

    // Compute empirical actual slope
    const secantSlope = (y1 - y0) / deltaX;

    // True derivative slope
    let trueSlope = 0;
    if (c.behavior === "sharp") {
      trueSlope = deltaX >= 0 ? 1 : -1;
    } else if (c.behavior === "vertical") {
      trueSlope = 999; // Represents limit climb
    } else {
      trueSlope = c.derivFn(x0);
    }

    // Extend secant line for rendering
    const secLineStartX = c.minX;
    const secLineEndX = c.maxX;
    const secLineStartY = y0 + secantSlope * (secLineStartX - x0);
    const secLineEndY = y0 + secantSlope * (secLineEndX - x0);

    const ptSecStart = toSvgCoords(secLineStartX, secLineStartY);
    const ptSecEnd = toSvgCoords(secLineEndX, secLineEndY);

    // True Tangent Line
    let tangentProp = ``;
    if (c.behavior === "vertical") {
      // Perfectly Vertical line
      const ptSlopeVStart = toSvgCoords(x0, c.minY);
      const ptSlopeVEnd = toSvgCoords(x0, c.maxY);
      tangentProp = `M ${ptSlopeVStart.x},${ptSlopeVStart.y} L ${ptSlopeVEnd.x},${ptSlopeVEnd.y}`;
    } else {
      const tanStartY = y0 + trueSlope * (secLineStartX - x0);
      const tanEndY = y0 + trueSlope * (secLineEndX - x0);
      const ptTanStart = toSvgCoords(secLineStartX, tanStartY);
      const ptTanEnd = toSvgCoords(secLineEndX, tanEndY);
      tangentProp = `M ${ptTanStart.x},${ptTanStart.y} L ${ptTanEnd.x},${ptTanEnd.y}`;
    }

    // High fidelity error representation (Residual triangle at x1 point)
    // Residual y value = Secant height(x1) - Curve height(x1)
    const expectedTangentY_at_x1 = c.behavior === "vertical" ? y1 : y0 + trueSlope * deltaX;
    const ptTangentForecastAtX1 = toSvgCoords(x1, expectedTangentY_at_x1);

    return {
      ptA,
      ptB,
      secantSlope,
      trueSlope,
      secantPath: `M ${ptSecStart.x},${ptSecStart.y} L ${ptSecEnd.x},${ptSecEnd.y}`,
      tangentPath: tangentProp,
      residualPath: `M ${ptB.x},${ptB.y} L ${ptB.x},${ptTangentForecastAtX1.y}`,
      ptForecast: ptTangentForecastAtX1
    };
  };

  const details = getSecantAndTangentDetails();

  // Draw axis lines
  const zeroPt = toSvgCoords(0, 0);

  return (
    <div className="bg-white border border-[#E8E4E1] rounded-sm p-4.5 space-y-4 shadow-3xs">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-[#F5F2EE] pb-3 select-none">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-sm">
            实验室特辑 / Experimental Collection
          </span>
          <h3 className="text-[12.5px] font-black text-[#1A1A1A] tracking-wide mt-1 flex items-center gap-1.5">
            典型极限与导数案例库
          </h3>
        </div>

        {/* Tab switch buttons */}
        <div className="grid grid-cols-2 md:flex bg-[#FAF9F6] p-1 border border-[#EBE7DF] rounded-md gap-1 w-full md:w-auto">
          {DIFF_CASES.map((c) => (
            <button
              key={c.id}
              onClick={() => handleCaseChange(c.id)}
              className={`text-[9.5px] font-black px-2.5 py-1 rounded-sm cursor-pointer transition-all whitespace-nowrap ${
                activeCaseId === c.id
                  ? "bg-[#2C3E50] text-white shadow-3xs"
                  : "text-[#707070] hover:text-black hover:bg-slate-100"
              }`}
            >
              {c.id === "parabola" && "抛物线"}
              {c.id === "abs_val" && "折骨点"}
              {c.id === "sin_one_over_x" && "高频正弦"}
              {c.id === "cube_root" && "尖绝壁"}
            </button>
          ))}
        </div>
      </div>

      {/* Case brief info card */}
      <div className="p-3 bg-[#FCFAF7] border-l-2 border-indigo-500 rounded-r-md text-[11px] leading-relaxed select-none">
        <div className="flex justify-between font-bold text-slate-800">
          <span>{activeCase.name}</span>
          <span className="font-mono text-indigo-700 bg-white px-1.5 py-0.2 rounded border border-[#EBE7DF]">{activeCase.formula}</span>
        </div>
        <p className="text-[#64748B] mt-1 leading-relaxed">
          {activeCase.desc}
        </p>
      </div>

      {/* Canvas and info box side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        
        {/* Visual Live Interactive SVG: 7 cols */}
        <div className="lg:col-span-7 bg-[#FCFAF7] border border-[#E8E4E1] rounded-sm p-2 flex flex-col justify-between h-[250px] relative select-none">
          <div className="absolute top-2 left-2 flex items-center gap-1 text-[8.5px] text-[#A0A0A0] font-mono tracking-wide z-10">
            <Zap className="w-3 h-3 text-amber-500" /> GRAPHICAL STAGE (ZOOM ADAPTIVE)
          </div>

          <div className="flex-1 w-full relative h-[180px]">
            <svg width="100%" height="100%" viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full">
              {/* Grid axes */}
              <line x1={padding} y1={zeroPt.y} x2={svgW - padding} y2={zeroPt.y} stroke="#EBE7DI" strokeWidth="1" strokeDasharray="3 3" />
              <line x1={zeroPt.x} y1={padding} x2={zeroPt.x} y2={svgH - padding} stroke="#EBE7DI" strokeWidth="1" strokeDasharray="3 3" />

              {/* Function Curve */}
              <path
                d={curveSteps ? generateCurvePath() : ""}
                fill="none"
                stroke="#1A1A1A"
                strokeWidth="2.2"
              />

              {/* True Tangent Line (Green dash) */}
              <path
                d={details.tangentPath}
                fill="none"
                stroke="#10B981"
                strokeWidth="1.2"
                strokeDasharray="4 3"
              />

              {/* Dynamic Secant line (Indigo Solid) */}
              <path
                d={details.secantPath}
                fill="none"
                stroke="#4F46E5"
                strokeWidth="1.6"
              />

              {/* Residual Vertical Error Gap line */}
              {activeCase.behavior !== "vertical" && (
                <path
                  d={details.residualPath}
                  fill="none"
                  stroke="#EF4444"
                  strokeWidth="2"
                />
              )}

              {/* Point A (Baseline) */}
              <circle
                cx={details.ptA.x}
                cy={details.ptA.y}
                r="4.5"
                fill="#10B981"
                stroke="#FFF"
                strokeWidth="1.5"
              />

              {/* Point B (Converging) */}
              <circle
                cx={details.ptB.x}
                cy={details.ptB.y}
                r="4.5"
                fill="#4F46E5"
                stroke="#FFF"
                strokeWidth="1.5"
                className={isPlaying ? "animate-pulse" : ""}
              />

              {/* Text labels on points */}
              <text x={details.ptA.x + 8} y={details.ptA.y - 4} fontSize="7.5" fill="#10B981" fontWeight="bold">{activeCase.pointName}</text>
              <text x={details.ptB.x + 8} y={details.ptB.y + 11} fontSize="7.5" fill="#4F46E5" fontWeight="bold">B (x₀+Δx)</text>
            </svg>
          </div>

          {/* SVG footer legend */}
          <div className="flex justify-between border-t border-[#F2EFEF] pt-1 px-1.5 text-[8.5px] font-mono text-[#A0A0A0]">
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" /> 导向切线 (True Tan)</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5]" /> 测量割线 (Secant)</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#EF4444]" /> 逼近残 error 差距</span>
          </div>
        </div>

        {/* Numeric comparison dashboard: 5 cols */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-3 p-3 bg-[#FAF8F5] border border-[#E8E4E1] rounded-sm select-none">
          
          {/* Delta control widget */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-[9.5px] font-black text-[#2C3E50] uppercase tracking-wider">
                🔬 差商宽度测度偏置:
              </span>
              <span className="font-mono text-[9px] font-bold text-indigo-700 bg-white border px-1.5 py-0.5 rounded-sm">
                Δx = {deltaX.toFixed(4)}
              </span>
            </div>

            <input
              type="range"
              min={activeCase.id === "sin_one_over_x" ? "0.001" : "0.005"}
              max={activeCase.id === "sin_one_over_x" ? "0.15" : "0.95"}
              step="0.002"
              value={deltaX}
              onChange={(e) => {
                setDeltaX(parseFloat(e.target.value));
                setIsPlaying(false);
              }}
              className="w-full h-1 bg-gray-200 accent-[#4F46E5] rounded-sm appearance-none cursor-pointer"
            />

            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className={`py-1 rounded-sm text-[9px] font-extrabold flex items-center justify-center gap-1 select-none text-white transition-all cursor-pointer ${
                  isPlaying ? "bg-red-500 hover:bg-red-600" : "bg-indigo-600 hover:bg-indigo-700"
                }`}
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
                <span>{isPlaying ? "暂停逼近" : "自动收敛动画"}</span>
              </button>
              
              <button
                onClick={() => {
                  setIsPlaying(false);
                  setDeltaX(0.001); // Snap to threshold
                }}
                className="py-1 rounded-sm text-[9px] font-bold border border-[#E9E4DB] select-none text-slate-750 hover:bg-slate-50 transition-all cursor-pointer"
              >
                一键极限 (Δx→0)
              </button>
            </div>
          </div>

          {/* Slopes comparison panel */}
          <div className="bg-white border border-[#E8E4E1] rounded-xs p-2.5 space-y-2 text-[10.5px]">
            <div className="flex justify-between font-mono">
              <span className="text-slate-500">割线斜率 k_sec:</span>
              <span className="font-bold text-[#4F46E5]">
                {activeCase.behavior === "vertical" 
                  ? ((activeCase.evalFn(activeCase.x0 + deltaX) - activeCase.evalFn(activeCase.x0))/deltaX).toFixed(3)
                  : details.secantSlope.toFixed(4)
                }
              </span>
            </div>
            
            <div className="flex justify-between font-mono pb-1 border-b border-dashed border-gray-100">
              <span className="text-slate-500">切线斜率 k_tan (导数):</span>
              <span className="font-bold text-[#10B981]">
                {activeCase.behavior === "sharp" 
                  ? "不存在 (极点突变)" 
                  : activeCase.behavior === "vertical" 
                    ? "∞ (垂直切线)"
                    : details.trueSlope.toFixed(4)
                }
              </span>
            </div>

            {/* Error triangle convergence evaluation bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-[8px] font-mono font-bold">
                <span className="uppercase text-slate-400">逼近高阶无穷余度:</span>
                {activeCase.behavior === "sharp" ? (
                  <span className="text-amber-500 flex items-center gap-0.5"><AlertTriangle className="w-2.5 h-2.5" /> 奇异发散无法线性化</span>
                ) : activeCase.behavior === "oscillate" ? (
                  <span className="text-rose-500 flex items-center gap-0.5"><AlertTriangle className="w-2.5 h-2.5" /> 疯狂横跳不收敛</span>
                ) : (
                  <span className={`${deltaX < 0.05 ? "text-emerald-500" : "text-amber-500"}`}>
                    {deltaX < 0.05 ? "✨ 完美以直代曲" : "Δx偏置误差过高"}
                  </span>
                )}
              </div>

              {/* Progress bar representing convergence tightness */}
              <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
                <div 
                  className={`h-full transition-all duration-100 ${
                    activeCase.behavior === "sharp" || activeCase.behavior === "oscillate"
                      ? "bg-amber-400 w-full"
                      : "bg-emerald-500"
                  }`}
                  style={{
                    width: activeCase.behavior === "sharp" || activeCase.behavior === "oscillate"
                      ? "100%"
                      : `${Math.max(2, Math.min(100, (1 - deltaX / 0.95) * 100))}%`
                  }}
                />
              </div>
            </div>
          </div>

          {/* Educational logic recap */}
          <div className="p-2 bg-indigo-50/40 rounded-xs text-[9.5px] leading-relaxed text-[#4F46E5] font-medium pre-wrap border border-indigo-100/35">
            <strong>🎓 极限探秘：</strong>
            {activeCase.limitDesc}
          </div>

        </div>

      </div>
    </div>
  );
};
