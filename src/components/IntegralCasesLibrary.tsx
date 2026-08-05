import React, { useState, useEffect, useRef } from "react";
import { Play, Pause, RotateCcw, Columns, Table, Activity, TrendingUp, Info } from "lucide-react";

interface IntCase {
  id: string;
  name: string;
  formula: string;
  desc: string;
  a: number;
  b: number;
  evalFn: (x: number) => number;
  exactArea: number;
  analogy: string;
}

const INT_CASES: IntCase[] = [
  {
    id: "constant",
    name: "📐 零度变率原野 (常数恒定水流)",
    formula: "f(x) = 2",
    desc: "变化率为完美水平线。无论将其分割成多少个等份，或采用左点、中点、右点取样，所得的小矩形之和都精准扣死解析面积（2 × 2 = 4）。在此没有任何锯齿误差偏置！",
    a: 0.0,
    b: 2.0,
    evalFn: () => 2.0,
    exactArea: 4.0,
    analogy: "🚰 满格恒温水箱：以恒定 2L/s 充水，任何时间区内的积水量都可以完美地用底乘高矩形刻画。"
  },
  {
    id: "linear_tri",
    name: "📐 均匀线性爬升 (三角形与端点对折)",
    formula: "f(x) = x",
    desc: "变化率恒速递增。在闭区间内围成规则三角形。此时，左端点总会算漏一个三角形（低估），右端点总会多算一个（高估）。而神奇的【中点求和】则完美地切分对角，实现空缺与多余的瞬时局部中和，获得完美结果！",
    a: 0.0,
    b: 3.0,
    evalFn: (x) => x,
    exactArea: 4.5,
    analogy: "⏱️ 匀加速行驶：速度平稳变快。中端采样的平均速度乘时间恰好无损融化两边的速度起伏，给出纯真位移量。"
  },
  {
    id: "quadratic_curv",
    name: "🌊 非线性抛物面积 (曲边梯形的几何极限)",
    formula: "f(x) = x²",
    desc: "典型的曲边几何。曲度因二次幂极速爬升，锯齿矩形无法精准削出其光滑弧顶。中点法虽然不再无损，但其收敛精度（二次收敛）仍傲视左、右端点。展现了极限在逼近过程中的无缝契合姿态。",
    a: 0.0,
    b: 2.5,
    evalFn: (x) => x * x,
    exactArea: 5.208333,
    analogy: "💸 狂飙复利累积：高度飞速攀升。只能用无限变细、微小如线丝的小条组合来填充和解构曲向大堤。"
  },
  {
    id: "co_ext_wave",
    name: "🌀 奇妙波动：穿透横轴的正负平衡对平",
    formula: "f(x) = 2.4 sin(x) - 1.2",
    desc: "富含极性特征。定积分不仅是物理上的正面积，更在代数上表征【代数符号面积和】。上半区积分为正（大坝蓄水），下半区积分为负（用电消耗），两相冲销可能直接归零，体现高度守恒。",
    a: 0.0,
    b: 3.14159,
    evalFn: (x) => 2.4 * Math.sin(x) - 1.2,
    exactArea: 1.03026,
    analogy: "🔋 电池循环循环：前期满载注入（曲线高于地面），后期平稳消耗。定积分代表最后的净剩余电荷容量。"
  }
];

export const IntegralCasesLibrary: React.FC = () => {
  const [activeCaseId, setActiveCaseId] = useState<string>("linear_tri");
  const [N, setN] = useState<number>(4);
  const [prevN, setPrevN] = useState<number>(4);
  const [animProgress, setAnimProgress] = useState<number>(1.0);

  const prevNRef = useRef<number>(4);

  useEffect(() => {
    if (N !== prevNRef.current) {
      setPrevN(prevNRef.current);
      setAnimProgress(0.0);
      prevNRef.current = N;
    }
  }, [N]);

  useEffect(() => {
    if (animProgress >= 1.0) return;
    let animFrame: number;
    let lastTime = performance.now();
    const duration = 400; // 400ms is perfectly smooth for split

    const animate = (time: number) => {
      const delta = time - lastTime;
      lastTime = time;
      setAnimProgress((prev) => {
        const next = prev + delta / duration;
        if (next >= 1.0) {
          return 1.0;
        }
        animFrame = requestAnimationFrame(animate);
        return next;
      });
    };

    animFrame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animFrame);
  }, [animProgress]);

  const [sumType, setSumType] = useState<"left" | "right" | "mid">("left");
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const animationRef = useRef<number | null>(null);

  const activeCase = INT_CASES.find((c) => c.id === activeCaseId) || INT_CASES[1];

  // Convergence animation play
  useEffect(() => {
    if (isPlaying) {
      let lastTime = 0;
      const animate = (timestamp: number) => {
        if (!lastTime) lastTime = timestamp;
        const diff = timestamp - lastTime;

        if (diff > 550) {
          // step up N progressively
          setN((prev) => {
            if (prev >= 64) return 4; // Reset to loop
            if (prev < 12) return prev + 2;
            if (prev < 24) return prev + 4;
            return prev + 10;
          });
          lastTime = timestamp;
        }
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

  // Handle case swop
  const handleCaseChange = (id: string) => {
    setActiveCaseId(id);
    setIsPlaying(false);
    setN(4);
    setSumType(id === "linear_tri" ? "left" : "mid");
  };

  // Compute Riemann sum approximating area
  const computeRiemannSum = (): number => {
    const { a, b, evalFn } = activeCase;
    const dx = (b - a) / N;
    let sum = 0;
    for (let i = 0; i < N; i++) {
      let xEval = a;
      if (sumType === "left") {
        xEval = a + i * dx;
      } else if (sumType === "right") {
        xEval = a + (i + 1) * dx;
      } else {
        xEval = a + (i + 0.5) * dx;
      }
      sum += evalFn(xEval) * dx;
    }
    return sum;
  };

  const approxArea = computeRiemannSum();
  const exactArea = activeCase.exactArea;
  const errorVal = Math.abs(approxArea - exactArea);

  // SVG dimensions
  const svgW = 480;
  const svgH = 210;
  const padding = 25;

  const toSvgCoords = (xMath: number, yMath: number) => {
    // Limits
    const minX = -0.2;
    const maxX = 3.5;
    const minY = -1.6;
    const maxY = 6.5;

    const xPct = (xMath - minX) / (maxX - minX);
    const yPct = (yMath - minY) / (maxY - minY);

    const sx = padding + xPct * (svgW - 2 * padding);
    const sy = (svgH - padding) - yPct * (svgH - 2 * padding);
    return { x: sx, y: sy };
  };

  // Generate curve path
  const generateCurvePath = () => {
    const pts: string[] = [];
    const steps = 110;
    const minRange = -0.15;
    const maxRange = 3.35;
    for (let i = 0; i <= steps; i++) {
      const xMath = minRange + (i / steps) * (maxRange - minRange);
      const yMath = activeCase.evalFn(xMath);
      const pt = toSvgCoords(xMath, yMath);
      pts.push(`${pt.x},${pt.y}`);
    }
    return `M ${pts.join(" L ")}`;
  };

  const zeroLineY = toSvgCoords(0, 0).y;

  return (
    <div className="bg-white border border-[#E8E4E1] rounded-sm p-4.5 space-y-4 shadow-3xs">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-[#F5F2EE] pb-3 select-none">
        <div>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#E86F00] bg-orange-50 px-2 py-0.5 rounded-sm">
            黎曼积聚经典 / Riemann Sum Collection
          </span>
          <h3 className="text-[12.5px] font-black text-[#1A1A1A] tracking-wide mt-1 flex items-center gap-1.5">
            典型黎曼求和与定积分案例库
          </h3>
        </div>

        {/* Tab widgets */}
        <div className="grid grid-cols-2 md:flex bg-[#FAF9F6] p-1 border border-[#EBE7DF] rounded-md gap-1 w-full md:w-auto">
          {INT_CASES.map((c) => (
            <button
              key={c.id}
              onClick={() => handleCaseChange(c.id)}
              className={`text-[9.5px] font-black px-2.5 py-1 rounded-sm cursor-pointer transition-all whitespace-nowrap ${
                activeCaseId === c.id
                  ? "bg-[#E67E22] text-white shadow-3xs"
                  : "text-[#707070] hover:text-black hover:bg-slate-150"
              }`}
            >
              {c.id === "constant" && "恒定常数"}
              {c.id === "linear_tri" && "线性匀加"}
              {c.id === "quadratic_curv" && "曲边抛物"}
              {c.id === "co_ext_wave" && "波动相消"}
            </button>
          ))}
        </div>
      </div>

      {/* Case brief panel */}
      <div className="p-3 bg-[#FCFAF7] border-l-2 border-[#E67E22] rounded-r-md text-[11px] leading-relaxed select-none">
        <div className="flex justify-between font-bold text-slate-800">
          <span>{activeCase.name}</span>
          <span className="font-mono text-[#E67E22] bg-white px-2 py-0.2 rounded border border-[#EBE7DF]">{activeCase.formula}</span>
        </div>
        <p className="text-[#64748B] mt-1 leading-relaxed">
          {activeCase.desc}
        </p>
      </div>

      {/* SVG rendering column + Parameter column */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        
        {/* Draw panel: 7 cols */}
        <div className="lg:col-span-7 bg-[#FCFAF7] border border-[#E8E4E1] rounded-sm p-2 flex flex-col justify-between h-[250px] relative select-none">
          <div className="absolute top-2 left-2 flex items-center gap-1 text-[8.5px] text-[#A0A0A0] font-mono tracking-wide z-10">
            <TrendingUp className="w-3 h-3 text-[#E67E22]" /> GRAPHICAL RIEMANN BLOCKS
          </div>

          <div className="flex-1 w-full relative h-[180px]">
            <svg width="100%" height="100%" viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full">
              {/* horizontal line baseline (y = 0) */}
              <line x1={0} y1={zeroLineY} x2={svgW} y2={zeroLineY} stroke="#BDC3C7" strokeWidth="1.2" />

              {/* Draw Riemann Blocks */}
              {(() => {
                const { a, b, evalFn } = activeCase;
                const t = animProgress;
                const dxTarget = (b - a) / N;
                const dxPrev = (b - a) / prevN;

                return Array.from({ length: N }).map((_, j) => {
                  let rxL: number;
                  let rxR: number;
                  let rxEval: number;

                  if (t >= 1.0) {
                    rxL = a + j * dxTarget;
                    rxR = a + (j + 1) * dxTarget;
                    if (sumType === "left") rxEval = rxL;
                    else if (sumType === "right") rxEval = rxR;
                    else rxEval = rxL + 0.5 * dxTarget;
                  } else {
                    const targetLeft = a + j * dxTarget;
                    const targetRight = a + (j + 1) * dxTarget;
                    const targetMid = (targetLeft + targetRight) / 2;

                    const parentIdx = Math.max(0, Math.min(prevN - 1, Math.floor((targetMid - a) / dxPrev)));
                    const parentLeft = a + parentIdx * dxPrev;
                    const parentRight = a + (parentIdx + 1) * dxPrev;

                    rxL = (1 - t) * parentLeft + t * targetLeft;
                    rxR = (1 - t) * parentRight + t * targetRight;

                    let parentEval: number;
                    if (sumType === "left") parentEval = parentLeft;
                    else if (sumType === "right") parentEval = parentRight;
                    else parentEval = parentLeft + 0.5 * dxPrev;

                    let targetEval: number;
                    if (sumType === "left") targetEval = targetLeft;
                    else if (sumType === "right") targetEval = targetRight;
                    else targetEval = targetLeft + 0.5 * dxTarget;

                    rxEval = (1 - t) * parentEval + t * targetEval;
                  }

                  const ry = evalFn(rxEval);
                  const ptL = toSvgCoords(rxL, 0);
                  const ptR = toSvgCoords(rxR, 0);
                  const ptT = toSvgCoords(rxL, ry);

                  const rectW = Math.max(0.1, ptR.x - ptL.x);
                  const rectH = zeroLineY - ptT.y;

                  // Styling
                  const fillCol = ry >= 0 ? "rgba(52, 152, 219, 0.16)" : "rgba(230, 126, 34, 0.14)";
                  const strokeCol = ry >= 0 ? "rgba(52, 152, 219, 0.65)" : "rgba(230, 126, 34, 0.65)";

                  return (
                    <g key={j}>
                      <rect
                        x={ptL.x}
                        y={ry >= 0 ? ptT.y : zeroLineY}
                        width={rectW}
                        height={Math.abs(rectH)}
                        fill={fillCol}
                        stroke={strokeCol}
                        strokeWidth="1"
                      />
                      {/* Node point marker */}
                      <circle
                        cx={toSvgCoords(rxEval, ry).x}
                        cy={toSvgCoords(rxEval, ry).y}
                        r="2"
                        fill={ry >= 0 ? "#2980B9" : "#D35400"}
                      />
                    </g>
                  );
                });
              })()}

              {/* Smooth absolute function curve */}
              <path
                d={generateCurvePath()}
                fill="none"
                stroke="#2C3E50"
                strokeWidth="2.2"
              />

              {/* Left boundary a label */}
              <line
                x1={toSvgCoords(activeCase.a, -1.5).x}
                y1={toSvgCoords(activeCase.a, -1.5).y}
                x2={toSvgCoords(activeCase.a, 6.0).x}
                y2={toSvgCoords(activeCase.a, 6.0).y}
                stroke="#7F8C8D"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />

              {/* Right boundary b label */}
              <line
                x1={toSvgCoords(activeCase.b, -1.5).x}
                y1={toSvgCoords(activeCase.b, -1.5).y}
                x2={toSvgCoords(activeCase.b, 6.0).x}
                y2={toSvgCoords(activeCase.b, 6.0).y}
                stroke="#7F8C8D"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />

              {/* Texts */}
              <text x={toSvgCoords(activeCase.a, 0).x - 6} y={zeroLineY + 11} fontSize="8" fill="#7F8C8D" fontStyle="italic" textAnchor="end">a = {activeCase.a.toFixed(1)}</text>
              <text x={toSvgCoords(activeCase.b, 0).x + 6} y={zeroLineY + 11} fontSize="8" fill="#7F8C8D" fontStyle="italic" textAnchor="start">b = {activeCase.b.toFixed(2)}</text>
            </svg>
          </div>

          <div className="flex justify-between border-t border-[#F2EFEF] pt-1 px-1.5 text-[8.5px] font-mono text-[#A0A0A0]">
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#2C3E50]" /> 真实曲边 (Curve)</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#1F70B8]" /> 正向黎曼求和块 (Positive)</span>
            <span className="flex items-center gap-1"><span className="w-1.5 h-1.5 rounded-full bg-[#E67E22]" /> 负向冲减积累块 (Negative)</span>
          </div>
        </div>

        {/* Dashboard parameters desk: 5 cols */}
        <div className="lg:col-span-5 flex flex-col justify-between space-y-3 p-3 bg-[#FAF8F5] border border-[#E8E4E1] rounded-sm select-none">
          
          {/* Controls: N and endpoint */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-[10px] font-serif font-black text-slate-800">
              <span className="uppercase text-[9.5px] font-bold text-[#2C3E50]">📚 细等分割数 N:</span>
              <span className="font-mono text-cyan-800 bg-white px-2 py-0.5 rounded border border-[#EBE7DF]">N = {N} 等份</span>
            </div>

            <input
              type="range"
              min="2"
              max="64"
              step={N < 16 ? "1" : "2"}
              value={N}
              onChange={(e) => {
                setN(parseInt(e.target.value));
                setIsPlaying(false);
              }}
              className="w-full h-1 bg-gray-200 accent-[#E67E22] rounded-xs cursor-pointer appearance-none"
            />

            {/* Play controls */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className={`py-1 rounded-sm text-[9px] font-extrabold flex items-center justify-center gap-1 select-none text-white transition-all cursor-pointer ${
                  isPlaying ? "bg-red-500 hover:bg-red-600" : "bg-[#E67E22] hover:bg-[#D35400]"
                }`}
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3 fill-current" />}
                <span>{isPlaying ? "暂停极限" : "动态逼近演示"}</span>
              </button>

              <button
                onClick={() => {
                  setIsPlaying(false);
                  setN(60);
                }}
                className="py-1 rounded-sm text-[9px] font-bold border border-[#E9E4DB] select-none text-slate-750 hover:bg-slate-50 transition-all cursor-pointer"
              >
                一键细化 (N=60)
              </button>
            </div>
          </div>

          {/* Sum Type selector */}
          <div className="space-y-1">
            <span className="text-[8.5px] uppercase font-bold text-slate-400 block tracking-wider">划分求和点取值逻辑:</span>
            <div className="grid grid-cols-3 gap-1">
              {(["left", "mid", "right"] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => {
                    setSumType(mode);
                    setIsPlaying(false);
                  }}
                  className={`py-1 px-1.5 rounded-sm text-[8.5px]  font-bold cursor-pointer transition-all uppercase border text-center ${
                    sumType === mode
                      ? "bg-[#2C3E50] text-white border-transparent shadow-3xs"
                      : "bg-white hover:bg-slate-50 border-[#E8E4E1] text-[#707070]"
                  }`}
                >
                  {mode === "left" && "左端点"}
                  {mode === "mid" && "中点法"}
                  {mode === "right" && "右端点"}
                </button>
              ))}
            </div>
          </div>

          {/* Area Comparison and error panel */}
          <div className="bg-white border border-[#E8E4E1] rounded-xs p-2.5 space-y-1.5 text-[10.5px]">
            <div className="flex justify-between font-mono">
              <span className="text-slate-500">黎曼近似和 I(N):</span>
              <span className="font-bold text-[#E67E22]">{approxArea.toFixed(5)}</span>
            </div>
            
            <div className="flex justify-between font-mono pb-1 border-b border-dashed border-gray-100">
              <span className="text-slate-500">精确解析定积分 I:</span>
              <span className="font-bold text-emerald-600">{exactArea.toFixed(5)}</span>
            </div>

            <div className="flex justify-between font-mono text-[9px]">
              <span className="text-slate-400">积聚绝对偏差 (Err):</span>
              <span className="font-bold text-red-500">{errorVal.toFixed(5)}</span>
            </div>

            {/* Error bar representation */}
            <div className="space-y-1 pt-1">
              <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all duration-155"
                  style={{
                    width: `${Math.max(1, Math.min(100, (1 - Math.min(1.0, errorVal / 1.5)) * 100))}%`
                  }}
                />
              </div>
            </div>
          </div>

          {/* Analogy bubble */}
          <div className="p-2 bg-orange-50/45 border border-orange-100/35 rounded-xs text-[9.5px] text-orange-950 font-medium leading-relaxed">
            <strong>🔭 物理直觉：</strong>
            {activeCase.analogy}
          </div>

        </div>

      </div>

    </div>
  );
};
