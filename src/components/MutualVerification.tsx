import React, { useState, useEffect, useRef } from "react";
import { Play, Pause, RefreshCw, Sparkles, ArrowRight, ArrowLeftRight, HelpCircle, Activity, Info } from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine
} from "recharts";

interface MutualCase {
  id: string;
  name: string;
  desc: string;
  exprF: string; // The rate function formula
  exprInt: string; // The accumulation function formula
  f: (x: number) => number;
  F: (x: number) => number;
  minX: number;
  maxX: number;
  minY_f: number;
  maxY_f: number;
  minY_F: number;
  maxY_F: number;
  f_label: string;
  F_label: string;
  physicalAnalogy: {
    title: string;
    fDesc: string; // Meaning of f(x)
    FDesc: string; // Meaning of F(x)
  };
}

const CASES: MutualCase[] = [
  {
    id: "linear_accel",
    name: "一阶线性变化率与二次抛物累积",
    desc: "最经典的基础模型：瞬时速度呈线性增加，其围成面积（三角形与梯形）按二次抛物线规律（时间平方）加速积聚。体现了最纯粹的 FTC 斜率-面积互证关系。",
    exprF: "f(x) = x",
    exprInt: "F(x) = 1/2 x²",
    f: (x) => x,
    F: (x) => 0.5 * x * x,
    minX: 0,
    maxX: 5,
    minY_f: -0.5,
    maxY_f: 5.5,
    minY_F: -0.5,
    maxY_F: 13,
    f_label: "导数 f(x)",
    F_label: "原函数 F(x)",
    physicalAnalogy: {
      title: "🧭 匀加速度运动学模型",
      fDesc: "瞬时速度 f(x)：质点速度随时间呈线性恒定变快 (x m/s)",
      FDesc: "位移路程 F(x) = ∫v dt：总行驶距离以抛物线加速积聚 (m)",
    }
  },
  {
    id: "constant_velocity",
    name: "恒定变化率与匀速线性增长",
    desc: "极简入门模型：变化率（速度）恒定。上图阴影是由纯矩形拓展，下图对应完美斜率恒定的直线爬升。这对应最简求积算式：底×高。",
    exprF: "f(x) = 2",
    exprInt: "F(x) = 2x",
    f: (x) => 2,
    F: (x) => 2 * x,
    minX: 0,
    maxX: 5,
    minY_f: -0.5,
    maxY_f: 3.5,
    minY_F: -0.5,
    maxY_F: 11,
    f_label: "导数 f(x)",
    F_label: "原函数 F(x)",
    physicalAnalogy: {
      title: "🚰 恒定水流灌溉模型",
      fDesc: "流速 f(x)：水龙头出水量保持恒定 2 L/s",
      FDesc: "储水量 F(x) = ∫q dt：储水量随时间线性匀速上升 (L)",
    }
  },
  {
    id: "sinusoidal_wave",
    name: "正弦波浪式起伏与余弦相位消长",
    desc: "极富动态张力的起降模型：当变化率先增后减，下方原函数面积随之涨落。流速达最高峰（正弦顶峰）时，原函数积聚曲线攀爬最陡；当流速跌落，原函数平缓，完美诠释极大值点与零点的咬合原理！",
    exprF: "f(x) = sin(x) + 1.2",
    exprInt: "F(x) = -cos(x) + 1.2x + 1",
    f: (x) => Math.sin(x) + 1.2,
    F: (x) => -Math.cos(x) + 1.2 * x + 1,
    minX: 0,
    maxX: 6.28,
    minY_f: -0.2,
    maxY_f: 2.6,
    minY_F: -0.2,
    maxY_F: 9.8,
    f_label: "导数 f(x)",
    F_label: "原函数 F(x)",
    physicalAnalogy: {
      title: "🌊 周期性潮汐蓄能系统",
      fDesc: "进水速率 f(x)：潮汐推拉导致的周期起伏流速 (L/s)",
      FDesc: "库区库容 F(x) = ∫v dt：涨落周期中蓄水总量的非线性消长",
    }
  },
  {
    id: "exponential_growth",
    name: "指数式加速扩张与自激反馈累积",
    desc: "生命与财富的模型：变化率随增长本身成正比例扩张。它揭示了著名的“利滚利”规律：高度越高，面积累积越陡；面积累加越快，又反向倒逼它的增长率极速攀爬，两者锁定上升。",
    exprF: "f(x) = e^(0.4x)",
    exprInt: "F(x) = 2.5 e^(0.4x) - 2.5",
    f: (x) => Math.exp(0.4 * x),
    F: (x) => 2.5 * Math.exp(0.4 * x) - 2.5,
    minX: 0,
    maxX: 5,
    minY_f: -0.2,
    maxY_f: 8.0,
    minY_F: -0.5,
    maxY_F: 18.5,
    f_label: "导数 f(x)",
    F_label: "原函数 F(x)",
    physicalAnalogy: {
      title: "🧬 细菌分裂与生物体量累积",
      fDesc: "繁殖速度 f(x)：由于基数变大而导致细菌繁殖速度极其狂飙",
      FDesc: "累积生物量 F(x)：群落总质量极速飞升的过程",
    }
  },
  {
    id: "parabolic_fountain",
    name: "拱桥形抛物波速与抛物积聚极限",
    desc: "有限资源限制模型：变化率呈拱桥状。流速一开始极快，然后到顶并回落到零。我们能清晰地看到，当流速大于0时下方面积一直递增；当流速降至0时，右侧原函数达到最完美的极大值顶峰！",
    exprF: "f(x) = -x² + 4x",
    exprInt: "F(x) = -1/3 x³ + 2x²",
    f: (x) => -x * x + 4 * x,
    F: (x) => -(1/3) * x * x * x + 2 * x * x,
    minX: 0,
    maxX: 4.15,
    minY_f: -0.8,
    maxY_f: 4.8,
    minY_F: -0.5,
    maxY_F: 11.5,
    f_label: "导数 f(x)",
    F_label: "原函数 F(x)",
    physicalAnalogy: {
      title: "🚀 烟花/火箭引擎喷射过载",
      fDesc: "瞬时推力/速度 f(x)：由于燃料烧结导致冲顶后平稳落幕",
      FDesc: "最终上升轨道 F(x)：当火箭冲力降至零的一瞬间，其高度顶天！",
    }
  }
];

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const xValLocal = payload[0].payload.x;
    const fValLocal = payload[0].payload.slope_f;
    const FValLocal = payload[0].payload.area_F;
    return (
      <div className="bg-slate-900 border border-slate-700 text-white p-3.5 rounded-md shadow-lg font-mono text-xs space-y-1.5 opacity-95">
        <div className="text-[10px] text-indigo-300 font-bold border-b border-slate-700 pb-1">
          📍 自变量测量点 x = {xValLocal.toFixed(3)}
        </div>
        <div className="flex items-center justify-between gap-6 pointer-events-none text-[11.5px]">
          <span className="text-indigo-200 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#4F46E5]" />
            导数高度 f(x):
          </span>
          <span className="font-extrabold text-[#9F9CFF]">{fValLocal.toFixed(4)}</span>
        </div>
        <div className="flex items-center justify-between gap-6 pointer-events-none text-[11.5px]">
          <span className="text-orange-200 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FA7014]" />
            累积面积 F(x):
          </span>
          <span className="font-extrabold text-[#FFB082]">{FValLocal.toFixed(4)}</span>
        </div>
        <div className="text-[9.5px] text-yellow-300 font-sans mt-1.5 leading-normal select-none max-w-[200px]">
          💡 FTC规律：导数 f(x) 决定了原函数 F(x) 的倾斜规律或瞬时斜率！
        </div>
      </div>
    );
  }
  return null;
};

export const MutualVerification: React.FC = () => {
  const [selectedCaseId, setSelectedCaseId] = useState<string>("linear_accel");
  const [xVal, setXVal] = useState<number>(2.5);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [hoveredLink, setHoveredLink] = useState<"area-height" | "slope-height" | null>(null);
  
  const animationRef = useRef<number | null>(null);
  const prevTimeRef = useRef<number | null>(null);

  const activeCase = CASES.find((c) => c.id === selectedCaseId) || CASES[0];

  const chartData = React.useMemo(() => {
    const points = [];
    const count = 80;
    const { minX, maxX, f, F } = activeCase;
    for (let i = 0; i <= count; i++) {
      const x = minX + (i / count) * (maxX - minX);
      points.push({
        x: Number(x.toFixed(4)),
        slope_f: f(x),
        area_F: F(x),
      });
    }
    return points;
  }, [activeCase]);

  // Boundaries correction on case swap
  useEffect(() => {
    if (xVal > activeCase.maxX) {
      setXVal(activeCase.maxX);
    } else if (xVal < activeCase.minX) {
      setXVal(activeCase.minX);
    }
  }, [selectedCaseId, activeCase]);

  // Synchronized Dynamic Loop Execution
  useEffect(() => {
    if (isPlaying) {
      const step = (timestamp: number) => {
        if (!prevTimeRef.current) prevTimeRef.current = timestamp;
        const delta = timestamp - prevTimeRef.current;
        prevTimeRef.current = timestamp;

        setXVal((prev) => {
          // Adjust advance rate by frame delta
          const speedFactor = (activeCase.maxX - activeCase.minX) / 4500; // Complete drive in 4.5s
          let next = prev + speedFactor * delta;
          if (next > activeCase.maxX) {
            next = activeCase.minX; // Loop
          }
          return next;
        });
        animationRef.current = requestAnimationFrame(step);
      };
      animationRef.current = requestAnimationFrame(step);
    } else {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      prevTimeRef.current = null;
    }

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isPlaying, activeCase]);

  // Coordinates Mapping System in single 1100x300 container space
  // Left Canvas coordinate maps x to [65, 475], y to [265, 35]
  // Right Canvas coordinate maps x to [625, 1035], y to [265, 35]
  // Central corridor is [475, 625] (Width = 150)
  const masterWidth = 1100;
  const masterHeight = 310;
  
  const canvasWidth = 410;
  const canvasHeight = 220;
  const topOffset = 35;
  const leftChartStart = 65;
  const rightChartStart = 625;

  const getSvgPoint = (mathX: number, mathY: number, isRightPanel: boolean) => {
    const c = activeCase;
    const xPct = (mathX - c.minX) / (c.maxX - c.minX);
    const startX = isRightPanel ? rightChartStart : leftChartStart;
    const plotX = startX + xPct * canvasWidth;

    const minY = isRightPanel ? c.minY_F : c.minY_f;
    const maxY = isRightPanel ? c.maxY_F : c.maxY_f;
    const yPct = (mathY - minY) / (maxY - minY);
    const plotY = (topOffset + canvasHeight) - yPct * canvasHeight;

    return { x: plotX, y: plotY };
  };

  // Reversed click-to-coordinate mapping for interactive clicking inside SVG canvases
  const handleMasterSvgClick = (e: React.MouseEvent<SVGSVGElement, MouseEvent>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickPctAcross = clickX / rect.width;
    const coordX = clickPctAcross * masterWidth;

    let isRightSide = coordX > 550;
    const activeStart = isRightSide ? rightChartStart : leftChartStart;
    const fraction = (coordX - activeStart) / canvasWidth;

    if (fraction >= 0 && fraction <= 1) {
      const mathX = activeCase.minX + fraction * (activeCase.maxX - activeCase.minX);
      setXVal(mathX);
      setIsPlaying(false); // Pause on interaction
    }
  };

  // Generate complete smooth math curves paths
  const steps = 110;
  const generateCurvePath = (isRightPanel: boolean) => {
    const pts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const xMath = activeCase.minX + (i / steps) * (activeCase.maxX - activeCase.minX);
      const yMath = isRightPanel ? activeCase.F(xMath) : activeCase.f(xMath);
      const svgPt = getSvgPoint(xMath, yMath, isRightPanel);
      pts.push(`${svgPt.x},${svgPt.y}`);
    }
    return `M ${pts.join(" L ")}`;
  };

  // Left Shaded Integral Area generator Path [minX to xVal]
  const generateShadedAreaPath = () => {
    const pts: string[] = [];
    const basePtLeft = getSvgPoint(activeCase.minX, 0, false);
    pts.push(`${basePtLeft.x},${basePtLeft.y}`);

    const curFraction = (xVal - activeCase.minX) / (activeCase.maxX - activeCase.minX);
    const chunkSteps = Math.ceil(curFraction * steps);
    const realChunk = Math.max(1, chunkSteps);

    for (let i = 0; i <= realChunk; i++) {
      const xMath = activeCase.minX + (i / realChunk) * (xVal - activeCase.minX);
      const yMath = activeCase.f(xMath);
      const svgPt = getSvgPoint(xMath, yMath, false);
      pts.push(`${svgPt.x},${svgPt.y}`);
    }

    const basePtRight = getSvgPoint(xVal, 0, false);
    pts.push(`${basePtRight.x},${basePtRight.y}`);
    pts.push(`${basePtLeft.x},${basePtLeft.y}`); // Close shape loop
    return `M ${pts.join(" L ")}`;
  };

  // Calculation parameters for bottom/right tangent slope triangle
  const getRightTangentDetails = () => {
    const curX = xVal;
    const curF = activeCase.F(curX);
    const slope = activeCase.f(curX); // FTC rule: F'(x) = f(x)

    // Tangent drawing spans
    const dxSpan = 0.9;
    const startX = Math.max(activeCase.minX, curX - dxSpan);
    const endX = Math.min(activeCase.maxX, curX + dxSpan);

    const startY = curF + slope * (startX - curX);
    const endY = curF + slope * (endX - curX);

    const svgSt = getSvgPoint(startX, startY, true);
    const svgEd = getSvgPoint(endX, endY, true);

    // Tangent point on right curve
    const svgPt = getSvgPoint(curX, curF, true);

    // Dynamic right-angle Triangle showing rates dx and dy
    const mathDx = Math.min(0.55, activeCase.maxX - curX);
    const mathDy = slope * mathDx;

    const svgCorner = getSvgPoint(curX + mathDx, curF, true);
    const svgTop = getSvgPoint(curX + mathDx, curF + mathDy, true);

    return {
      linePath: `M ${svgSt.x},${svgSt.y} L ${svgEd.x},${svgEd.y}`,
      pt: svgPt,
      trianglePath: `M ${svgPt.x},${svgPt.y} L ${svgCorner.x},${svgCorner.y} L ${svgTop.x},${svgTop.y} Z`,
      dxLabelPt: { x: (svgPt.x + svgCorner.x) / 2, y: svgPt.y + 11 },
      dyLabelPt: { x: svgCorner.x + 7, y: (svgCorner.y + svgTop.y) / 2 },
      slope,
      curF,
      mathDx,
      mathDy
    };
  };

  const rightDetails = getRightTangentDetails();
  const currentY_f = activeCase.f(xVal);
  const currentY_F = activeCase.F(xVal);

  // Connection Bridge math coordinates
  // Link 1: Shaded integration Area on Left -> Cumulative height ordinate on Right
  const startAreaPt = getSvgPoint(activeCase.minX + (xVal - activeCase.minX) * 0.45, currentY_f * 0.42, false); 
  const endHeightPt = getSvgPoint(xVal, currentY_F, true);

  // Curve 1 (Areas Accumulation Flow)
  const linkAreaPath = `M ${startAreaPt.x},${startAreaPt.y} C ${(startAreaPt.x + endHeightPt.x) / 2},${startAreaPt.y} ${(startAreaPt.x + endHeightPt.x) / 2},${endHeightPt.y} ${endHeightPt.x},${endHeightPt.y}`;

  // Link 2: Height value of f(x) on Left -> Tangent line slope rate on Right
  const startHeightPt = getSvgPoint(xVal, currentY_f, false);
  const endSlopePt = rightDetails.pt;

  // Curve 2 (Rates Slope Flow)
  const linkSlopePath = `M ${startHeightPt.x},${startHeightPt.y} C ${(startHeightPt.x + endSlopePt.x) / 2},${startHeightPt.y} ${(startHeightPt.x + endSlopePt.x) / 2},${endSlopePt.y} ${endSlopePt.x},${endSlopePt.y}`;

  // Render uniform elegant ticks/axes grids for either side
  const renderGridAxes = (isRight: boolean) => {
    const els = [];
    const c = activeCase;
    const ticksX = 5;
    const ticksY = 4;
    const zeroYPt = getSvgPoint(0, 0, isRight);

    // Render underlying coordinates grid dashes
    for (let i = 1; i < ticksX; i++) {
      const mathX = c.minX + (i / ticksX) * (c.maxX - c.minX);
      const pTop = getSvgPoint(mathX, isRight ? c.maxY_F : c.maxY_f, isRight);
      const pBtm = getSvgPoint(mathX, isRight ? c.minY_F : c.minY_f, isRight);
      els.push(
        <line
          key={`g_x_${isRight ? "r" : "l"}_${i}`}
          x1={pTop.x} y1={pTop.y}
          x2={pBtm.x} y2={pBtm.y}
          stroke="#EFECDF"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
      );
    }

    const mMinY = isRight ? c.minY_F : c.minY_f;
    const mMaxY = isRight ? c.maxY_F : c.maxY_f;
    for (let i = 1; i < ticksY; i++) {
      const mathY = mMinY + (i / ticksY) * (mMaxY - mMinY);
      const pL = getSvgPoint(c.minX, mathY, isRight);
      const pR = getSvgPoint(c.maxX, mathY, isRight);
      els.push(
        <line
          key={`g_y_${isRight ? "r" : "l"}_${i}`}
          x1={pL.x} y1={pL.y}
          x2={pR.x} y2={pR.y}
          stroke="#EFECDF"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
      );
    }

    // Horizontal baseline (X-Axis)
    const startX = isRight ? rightChartStart : leftChartStart;
    els.push(
      <line
        key={`x_axis_${isRight ? "r" : "l"}`}
        x1={startX}
        y1={zeroYPt.y}
        x2={startX + canvasWidth}
        y2={zeroYPt.y}
        stroke="#2E3A43"
        strokeWidth="1.5"
      />
    );

    // Vertical baseline (Y-Axis)
    const yAxisX = getSvgPoint(activeCase.minX, 0, isRight).x;
    const topYBoundary = getSvgPoint(activeCase.minX, mMaxY, isRight).y;
    const btmYBoundary = getSvgPoint(activeCase.minX, mMinY, isRight).y;
    els.push(
      <line
        key={`y_axis_${isRight ? "r" : "l"}`}
        x1={yAxisX}
        y1={topYBoundary - 5}
        x2={yAxisX}
        y2={btmYBoundary}
        stroke="#2E3A43"
        strokeWidth="1.5"
      />
    );

    return els;
  };

  const leftXProgressX = getSvgPoint(xVal, 0, false).x;
  const rightXProgressX = getSvgPoint(xVal, 0, true).x;

  return (
    <div className="bg-[#FAF9F5] p-5 rounded-md border border-[#EBE7DF] shadow-xs space-y-6">
      
      {/* Visual Launcher & Interactive Grid Selector Header */}
      <div className="border-b border-[#EBE7DF] pb-5 space-y-4">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
          <div className="flex items-center space-x-3">
            <div className="text-2xl p-2 bg-gradient-to-br from-[#4F46E5] to-[#FA7014] text-white rounded-lg shadow-sm font-extrabold animate-pulse">
              FTC
            </div>
            <div>
              <h2 className="text-[14px] font-black text-[#1F2937] tracking-wider flex items-center gap-2">
                微积双向几何互证空间
                <span className="bg-[#FA7014]/10 text-[#FA7014] text-[9.5px] font-mono font-black px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Leibniz Dual-Linking Live
                </span>
              </h2>
              <p className="text-[11.5px] text-[#5C6F7D] font-medium leading-relaxed mt-0.5">
                拉动黄金滑块或点击播放，实时检视<strong>左侧导数高度如何控制右侧切线斜率</strong>，以及<strong>左侧覆盖面积如何同步转化为右侧累计坐标</strong>。
              </p>
            </div>
          </div>

          <div className="flex bg-[#F2ECE4] p-1.5 rounded-md gap-1.5 w-full lg:w-auto overflow-x-auto select-none border border-[#E3DCD3]">
            {CASES.map((c) => (
              <button
                key={c.id}
                onClick={() => setSelectedCaseId(c.id)}
                className={`flex-1 lg:flex-none text-[10.5px] font-extrabold px-3.5 py-1.5 rounded-md cursor-pointer transition-all whitespace-nowrap ${
                  selectedCaseId === c.id
                    ? "bg-white text-[#4F46E5] shadow-xs border border-[#EAE3DB]"
                    : "text-[#5C6F7D] hover:text-[#111] hover:bg-[#FAF8F5]/50"
                }`}
              >
                {c.id === "linear_accel" && "📈 匀加速梯形"}
                {c.id === "constant_velocity" && "📊 恒流水泵"}
                {c.id === "sinusoidal_wave" && "🌊 波浪蓄能"}
                {c.id === "exponential_growth" && "🧬 指数爆发"}
                {c.id === "parabolic_fountain" && "🚀 火箭顶峰"}
              </button>
            ))}
          </div>
        </div>

        {/* Selected Interactive Description Panel */}
        <div className="bg-white border border-[#E3DCD3] rounded-md p-3.5 shadow-3xs leading-relaxed flex items-start gap-3">
          <span className="text-base">💡</span>
          <div>
            <p className="text-[11.5px] text-slate-800 font-extrabold">{activeCase.name}</p>
            <p className="text-[11px] text-[#555] mt-1 pr-6 leading-relaxed">
              {activeCase.desc}
            </p>
          </div>
        </div>
      </div>

      {/* Cross-linking Master Dual-Sided SVG Showcase Container */}
      <div className="bg-white border border-[#E9E4DB] rounded-md p-4 shadow-3xs relative flex flex-col items-center">
        
        {/* Helper legends above the canvas */}
        <div className="w-full flex justify-between px-10 text-[11px] font-extrabold text-[#374151] select-none border-b border-[#F5F2EA] pb-1.5 mb-1.5">
          <span className="flex items-center gap-1.5 text-[#4F46E5]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#4F46E5]" />
            上游导数面 $f(x)$ 〔几何物理速率〕
          </span>
          <span className="text-slate-400 font-serif italic text-[10px]">
            FUNDAMENTAL THEOREM OF CALCULUS INTERACTIVE BRIDGE
          </span>
          <span className="flex items-center gap-1.5 text-[#FA7014]">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FA7014]" />
            下游原函数面 $F(x) = \int f(x)dx$ 〔总面积之容器〕
          </span>
        </div>

        {/* Overflow wrap to ensure gorgeous layout is scrollable on narrow mobile grids */}
        <div className="w-full overflow-x-auto scrollbar-thin select-none">
          <svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${masterWidth} ${masterHeight}`}
            className="min-w-[1040px] h-[310px] select-none cursor-[#EAFAFF]"
            onClick={handleMasterSvgClick}
          >
            {/* SVG Global Definitions */}
            <defs>
              {/* Dynamic glowing shadow effect filter */}
              <filter id="glow-indigo" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
              <filter id="glow-orange" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feComposite in="SourceGraphic" in2="blur" operator="over" />
              </filter>
              
              {/* Shading Area orange gradient fill */}
              <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FB923C" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#FFF7ED" stopOpacity="0.1" />
              </linearGradient>

              {/* Linking dashed curves stroke markers */}
              <marker id="arrow-indigo" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#312E81" />
              </marker>
              <marker id="arrow-orange" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#7C2D12" />
              </marker>
            </defs>

            {/* ==================== LEFT CANVAS rendering area ==================== */}
            {renderGridAxes(false)}

            {/* Left Integration Area Shading */}
            <path
              d={generateShadedAreaPath()}
              fill="url(#areaGrad)"
              className="transition-all duration-75 text-orange-500"
            />

            {/* Left Curve: f(x) */}
            <path
              d={generateCurvePath(false)}
              fill="none"
              stroke="#4F46E5"
              strokeWidth="3.2"
            />

            {/* Left Height vertical line at x0 */}
            <line
              x1={leftXProgressX}
              y1={getSvgPoint(xVal, 0, false).y}
              x2={leftXProgressX}
              y2={startHeightPt.y}
              stroke="#4F46E5"
              strokeWidth="1.8"
              strokeDasharray="2 2"
            />

            {/* Dot at f(x) on curve */}
            <circle
              cx={startHeightPt.x}
              cy={startHeightPt.y}
              r="6.5"
              fill="#4F46E5"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              className="drop-shadow-sm"
            />

            {/* Dynamic ordinate callouts */}
            <g transform={`translate(${Math.max(65, Math.min(startHeightPt.x - 55, 430))}, ${Math.max(48, startHeightPt.y - 25)})`}>
              <rect width="112" height="20" rx="3" fill="#1E293B" opacity="0.9" />
              <text x="56" y="13.5" fill="#FFFFFF" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                纵坐标 f(x) = {currentY_f.toFixed(3)}
              </text>
            </g>

            {/* Left Axis Annotation labels */}
            <text x={leftChartStart + canvasWidth - 10} y={getSvgPoint(0, 0, false).y + 14} fontSize="9" fill="#64748B" fontWeight="extrabold">x轴 (自变量)</text>
            <text x={leftChartStart - 28} y={topOffset} fontSize="9" fill="#64748B" fontWeight="extrabold">纵轴 f</text>
            <text x={leftChartStart - 5} y={getSvgPoint(0, 0, false).y + 12} fontSize="9" fill="#1e293b" fontWeight="black" textAnchor="end">0</text>
            <text x={leftChartStart + 16} y={getSvgPoint(activeCase.minX, 0, false).y - 6} fontSize="9" fill="#94A3B8" fontWeight="bold">积分起点 A</text>


            {/* ==================== RIGHT CANVAS rendering area ==================== */}
            {renderGridAxes(true)}

            {/* Active cumulative curve F(x) */}
            <path
              d={generateCurvePath(true)}
              fill="none"
              stroke="#FA7014"
              strokeWidth="3.2"
            />

            {/* Tangent line representation */}
            <path
              d={rightDetails.linePath}
              fill="none"
              stroke="#EF4444"
              strokeWidth="2"
              strokeDasharray="2 2"
            />

            {/* Derivative rate tangent dynamic triangle */}
            <path
              d={rightDetails.trianglePath}
              fill="#FFFBEB"
              stroke="#D97706"
              strokeWidth="1.2"
              strokeDasharray="2 2"
              opacity="0.85"
            />

            <text
              x={rightDetails.dxLabelPt.x}
              y={rightDetails.dxLabelPt.y + 1}
              fontSize="8.5"
              fill="#B45309"
              fontWeight="extrabold"
              textAnchor="middle"
            >
              dx={rightDetails.mathDx.toFixed(2)}
            </text>
            <text
              x={rightDetails.dyLabelPt.x}
              y={rightDetails.dyLabelPt.y}
              fontSize="8.5"
              fill="#D97706"
              fontWeight="extrabold"
              textAnchor="start"
            >
              dy
            </text>

            {/* Right Height indicator vertical line */}
            <line
              x1={rightXProgressX}
              y1={getSvgPoint(xVal, 0, true).y}
              x2={rightXProgressX}
              y2={endHeightPt.y}
              stroke="#FA7014"
              strokeWidth="1.8"
              strokeDasharray="2 2"
            />

            {/* Node marking point on right curve */}
            <circle
              cx={endHeightPt.x}
              cy={endHeightPt.y}
              r="6.5"
              fill="#FA7014"
              stroke="#FFFFFF"
              strokeWidth="2.5"
              className="drop-shadow-sm"
            />

            {/* Right parameter callout tooltip */}
            <g transform={`translate(${Math.max(625, Math.min(endHeightPt.x - 55, 990))}, ${Math.max(48, endHeightPt.y - 25)})`}>
              <rect width="112" height="20" rx="3" fill="#1F2937" opacity="0.9" />
              <text x="56" y="13.5" fill="#FEF3C7" fontSize="9.5" fontWeight="bold" textAnchor="middle" fontFamily="monospace">
                函数值 F(x) = {currentY_F.toFixed(3)}
              </text>
            </g>

            {/* Right Axis labels */}
            <text x={rightChartStart + canvasWidth - 10} y={getSvgPoint(0, 0, true).y + 14} fontSize="9" fill="#64748B" fontWeight="extrabold">x轴 (自变量)</text>
            <text x={rightChartStart - 28} y={topOffset} fontSize="9" fill="#64748B" fontWeight="extrabold">纵轴 F</text>
            <text x={rightChartStart - 5} y={getSvgPoint(0, 0, true).y + 12} fontSize="9" fill="#1e293b" fontWeight="black" textAnchor="end">0</text>


            {/* ==================== CENTRAL CORRIDOR OVERLAY DYN CONNECTORS ==================== */}
            
            {/* 1. Area -> Height accumulation Flow (The Integrator Link) */}
            <path
              d={linkAreaPath}
              fill="none"
              stroke={hoveredLink === "area-height" ? "#F97316" : "#FB923C"}
              strokeWidth={hoveredLink === "area-height" ? "3.2" : "2.0"}
              strokeDasharray={hoveredLink === "area-height" ? "0" : "5 5"}
              className="transition-all duration-200 cursor-help"
              markerEnd="url(#arrow-orange)"
              onMouseEnter={() => setHoveredLink("area-height")}
              onMouseLeave={() => setHoveredLink(null)}
              filter={hoveredLink === "area-height" ? "url(#glow-orange)" : ""}
            />

            {/* 2. Height -> Tangent rate Flow (The Derivative Link) */}
            <path
              d={linkSlopePath}
              fill="none"
              stroke={hoveredLink === "slope-height" ? "#312E81" : "#818CF8"}
              strokeWidth={hoveredLink === "slope-height" ? "3.2" : "2.0"}
              strokeDasharray={hoveredLink === "slope-height" ? "0" : "5 5"}
              className="transition-all duration-200 cursor-help"
              markerEnd="url(#arrow-indigo)"
              onMouseEnter={() => setHoveredLink("slope-height")}
              onMouseLeave={() => setHoveredLink(null)}
              filter={hoveredLink === "slope-height" ? "url(#glow-indigo)" : ""}
            />

            {/* Dynamic floating badge bubbles in central Corridor of size x=475-625 (Center is 550) */}
            {/* Areas link label */}
            <g 
              transform="translate(550, 115)" 
              className="transition-all duration-200 cursor-pointer select-none"
              onMouseEnter={() => setHoveredLink("area-height")}
              onMouseLeave={() => setHoveredLink(null)}
            >
              <rect x="-70" y="-14" width="140" height="28" rx="14" fill={hoveredLink === "area-height" ? "#7C2D12" : "#9A3412"} stroke="#FFEAE2" strokeWidth="1" />
              <text x="0" y="3" fill="#FFFFFF" fontSize="9.5" fontWeight="black" textAnchor="middle">
                面积求积 ∫f(t)dt ＝ 刻度 F(x)
              </text>
            </g>

            {/* Slopes/Rate link label */}
            <g 
              transform="translate(550, 185)" 
              className="transition-all duration-200 cursor-pointer select-none"
              onMouseEnter={() => setHoveredLink("slope-height")}
              onMouseLeave={() => setHoveredLink(null)}
            >
              <rect x="-70" y="-14" width="140" height="28" rx="14" fill={hoveredLink === "slope-height" ? "#1E1B4B" : "#312E81"} stroke="#E0E7FF" strokeWidth="1" />
              <text x="0" y="3" fill="#FFFFFF" fontSize="9.5" fontWeight="black" textAnchor="middle">
                瞬时速度 f(x) ＝ 斜率 F&#39;(x)
              </text>
            </g>

            {/* Connection indicators on top of exact nodes */}
            {hoveredLink === "area-height" && (
              <>
                <circle cx={startAreaPt.x} cy={startAreaPt.y} r="10" fill="none" stroke="#F97316" strokeWidth="2" className="animate-ping" />
                <circle cx={endHeightPt.x} cy={endHeightPt.y} r="10" fill="none" stroke="#F97316" strokeWidth="2" className="animate-ping" />
              </>
            )}

            {hoveredLink === "slope-height" && (
              <>
                <circle cx={startHeightPt.x} cy={startHeightPt.y} r="10" fill="none" stroke="#4F46E5" strokeWidth="2" className="animate-ping" />
                <circle cx={endSlopePt.x} cy={endSlopePt.y} r="10" fill="none" stroke="#4F46E5" strokeWidth="2" className="animate-ping" />
              </>
            )}
          </svg>
        </div>

        {/* Floating FTC Rule info box */}
        <div className="absolute top-2 right-4 text-[9px] text-[#718096] flex items-center gap-1 font-bold pointer-events-none select-none bg-slate-100/80 p-1 rounded-sm">
          <Info className="w-3 h-3 text-slate-500" />
          <span>点击画布曲线，可瞬移切片对准特定位置</span>
        </div>
      </div>

      {/* Recharts Dual-Y-Axis Interactive Chart Card */}
      <div className="bg-white border border-[#E9E4DB] rounded-md p-5 shadow-3xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-[#F5F2EA] pb-3 gap-2">
          <div>
            <h3 className="text-[12px] font-black text-[#1F2937] tracking-wider flex items-center gap-2 select-none">
              <Activity className="w-4 h-4 text-[#4F46E5] animate-pulse" />
              <span>微积双坐标轴共轭联动分析图表 (Recharts FTC Probe Sync Plot)</span>
            </h3>
            <p className="text-[10px] text-[#5C6F7D] font-medium leading-relaxed mt-0.5">
              在下方图表中<strong>左右移动鼠标</strong>：图表将捕获高精滑移，并<strong>实时双向同步上方的几何图形与控制台数据</strong>。左轴对应导数高度（斜率变化率），右轴对应原函数值（总累加面积）。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 text-[9.5px] font-black select-none text-slate-700">
            <span className="flex items-center gap-1.5 bg-indigo-50/50 text-[#4F46E5] px-2 py-0.5 rounded-full border border-indigo-100">
              <span className="w-1.5 h-1.5 bg-[#4F46E5] rounded-full" />
              导数斜率 f(x) (左轴)
            </span>
            <span className="flex items-center gap-1.5 bg-orange-50/50 text-[#FA7014] px-2 py-0.5 rounded-full border border-orange-100">
              <span className="w-1.5 h-1.5 bg-[#FA7014] rounded-full" />
              原函数高度 F(x) (右轴)
            </span>
            <span className="bg-rose-50 text-[#EF4444] px-2 py-0.5 rounded-full border border-rose-100 font-mono">
              互证探针 x = {xVal.toFixed(3)}
            </span>
          </div>
        </div>

        <div className="w-full h-[255px] pr-2 select-none cursor-crosshair">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={chartData}
              onMouseMove={(state: any) => {
                if (state && state.activePayload && state.activePayload.length > 0) {
                  const activePtX = state.activePayload[0].payload.x;
                  if (typeof activePtX === "number") {
                    setXVal(activePtX);
                    if (isPlaying) {
                      setIsPlaying(false);
                    }
                  }
                }
              }}
              margin={{ top: 15, right: 10, left: 10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#F4F1EA" />
              <XAxis
                dataKey="x"
                type="number"
                domain={[activeCase.minX, activeCase.maxX]}
                tickFormatter={(val) => val.toFixed(2)}
                stroke="#64748B"
                fontSize={9}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                orientation="left"
                domain={[activeCase.minY_f, activeCase.maxY_f]}
                tickFormatter={(val) => val.toFixed(1)}
                stroke="#4F46E5"
                fontSize={9}
                tickLine={false}
                width={35}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[activeCase.minY_F, activeCase.maxY_F]}
                tickFormatter={(val) => val.toFixed(1)}
                stroke="#FA7014"
                fontSize={9}
                tickLine={false}
                width={35}
              />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine
                x={xVal}
                stroke="#EF4444"
                strokeWidth={1.8}
                strokeDasharray="3 3"
              />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="slope_f"
                stroke="#4F46E5"
                strokeWidth={2.8}
                dot={false}
                activeDot={{ r: 5, strokeWidth: 1.5, fill: "#FFF" }}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="area_F"
                stroke="#FA7014"
                strokeWidth={2.8}
                dot={false}
                activeDot={{ r: 5, strokeWidth: 1.5, fill: "#FFF" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Control Console Desk and FTC Verification Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        
        {/* Left Interactive controls: 5 cols */}
        <div className="lg:col-span-5 bg-white border border-[#E9E4DB] rounded-md p-4 flex flex-col justify-between space-y-4 shadow-3xs">
          
          <div className="space-y-3">
            <span className="text-[10.5px] uppercase font-black tracking-widest text-[#B45309] block flex items-center gap-1 select-none">
              <Activity className="w-3.5 h-3.5" /> 实验扫频控制台 (Sweep Control Panel)
            </span>

            <div className="flex items-center space-x-3 bg-[#FCFAF7] p-3 rounded-md border border-[#EBE7DF]">
              <button
                onClick={() => setIsPlaying(!isPlaying)}
                className={`p-2.5 rounded-full cursor-pointer transition-all ${
                  isPlaying 
                    ? "bg-[#EF4444] hover:bg-red-600 shadow-2xs text-white" 
                    : "bg-[#4F46E5] hover:bg-indigo-700 shadow-2xs text-white"
                }`}
                title={isPlaying ? "暂停演练" : "启动原函数积分变化率动态扫频"}
              >
                {isPlaying ? <Pause className="w-4.5 h-4.5" /> : <Play className="w-4.5 h-4.5 fill-current" />}
              </button>

              <div className="flex-1">
                <div className="flex justify-between text-[11px] font-black text-slate-700 mb-1">
                  <span>实时测试坐标 x₀ = <span className="font-mono text-[#4F46E5] bg-indigo-50 px-1.5 py-0.5 rounded-sm font-bold">{xVal.toFixed(3)}</span></span>
                  <span className="text-[#888]">极值区间 [{activeCase.minX}, {activeCase.maxX}]</span>
                </div>
                <input
                  type="range"
                  min={activeCase.minX}
                  max={activeCase.maxX}
                  step="0.005"
                  value={xVal}
                  onChange={(e) => {
                    setXVal(parseFloat(e.target.value));
                    setIsPlaying(false); // Pause on manual sliding
                  }}
                  className="w-full accent-[#4F46E5] cursor-ew-resize h-1 bg-[#EEEDE9] rounded-sm outline-none"
                />
              </div>

              <button
                onClick={() => {
                  setXVal((activeCase.minX + activeCase.maxX) / 2);
                  setIsPlaying(false);
                }}
                className="p-1 px-2.5 border border-[#EBE7DF] hover:bg-gray-100 rounded-md text-[10px] font-bold cursor-pointer text-slate-600 flex items-center gap-1 transition-all"
                title="重置到正中对称面"
              >
                <RefreshCw className="w-3.5 h-3.5" /> 重置
              </button>
            </div>
          </div>

          {/* Micro Physics Analogy card */}
          <div className="bg-[#EEF6FF] border border-blue-200 p-3.5 rounded-md text-[11.5px] leading-relaxed text-[#1F2937]">
            <span className="font-bold text-blue-900 block text-[11.5px] uppercase tracking-wider mb-1.5 flex items-center gap-1 select-none">
              {activeCase.physicalAnalogy.title}
            </span>
            <ul className="space-y-1.5 text-slate-700 font-medium list-disc pl-4 text-[11px]">
              <li>{activeCase.physicalAnalogy.fDesc}</li>
              <li>{activeCase.physicalAnalogy.FDesc}</li>
            </ul>
          </div>
        </div>

        {/* Right Verification and Equation cards: 7 cols */}
        <div className="lg:col-span-7 bg-white border border-[#E9E4DB] rounded-md p-4 flex flex-col justify-between shadow-3xs">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Section A: Integrator math logic */}
            <div className="bg-gradient-to-r from-orange-50/40 to-white p-3 border-l-2 border-[#FA7014] rounded-r-md">
              <span className="block font-black text-orange-950 text-[11px] uppercase tracking-wider mb-1 flex items-center gap-1 select-none">
                🏛️ 积分学对应：【面积阴影累积】
              </span>
              <p className="text-[#555] text-[10.5px] leading-normal pt-0.5">
                左侧图表在区间线 <span className="font-mono font-bold bg-orange-100/50 px-1 py-0.2 rounded-sm text-orange-850">[{activeCase.minX}, {xVal.toFixed(2)}]</span> 内围成的
                <strong className="text-[#EA580C]"> 橙黄色阴影面积 </strong> 为：
              </p>
              
              <div className="font-mono text-[11.5px] font-black text-orange-800 bg-white border border-dashed border-orange-200 rounded-md p-1.5 my-1.5 text-center shadow-3xs">
                ∫_{activeCase.minX}^{xVal.toFixed(2)} f(t)dt ＝ {currentY_F.toFixed(4)}
              </div>
              
              <p className="text-slate-500 text-[10px] leading-normal italic">
                💡 指标完全等价于：右侧图表在此刻对应的曲线高度即原函数座标值 <span className="font-mono font-bold text-orange-700 bg-white px-1 border border-[#F2ECE4] rounded-sm">F({xVal.toFixed(2)}) = {currentY_F.toFixed(4)}</span>。
              </p>
            </div>

            {/* Section B: Differential math logic */}
            <div className="bg-gradient-to-r from-indigo-50/40 to-white p-3 border-l-2 border-[#4F46E5] rounded-r-md">
              <span className="block font-black text-indigo-950 text-[11px] uppercase tracking-wider mb-1 flex items-center gap-1 select-none">
                ⚡ 微分学对应：【极限瞬时斜率】
              </span>
              <p className="text-[#555] text-[10.5px] leading-normal pt-0.5">
                右侧图表在测量切点 <span className="font-mono font-bold bg-indigo-100/50 px-1 py-0.2 rounded-sm text-indigo-850">x = {xVal.toFixed(2)}</span> 处的
                <strong className="text-[#4F46E5]"> 切向瞬时高度斜率 </strong> 为：
              </p>

              <div className="font-mono text-[11.5px] font-black text-indigo-800 bg-white border border-dashed border-indigo-200 rounded-md p-1.5 my-1.5 text-center shadow-3xs">
                dy / dx ＝ F&#39;(x) ＝ {rightDetails.slope.toFixed(4)}
              </div>

              <p className="text-slate-500 text-[10px] leading-normal italic">
                💡 指标完全等价于：左侧图表在此刻精确对应的函数高度速率值即 <span className="font-mono font-bold text-indigo-700 bg-white px-1 border border-[#F2ECE4] rounded-sm">f({xVal.toFixed(2)}) = {currentY_f.toFixed(4)}</span>。我们可以说：高度本身即是其变化的动力！
              </p>
            </div>

          </div>

          {/* Master FTC Formula Banner in Dark Slate */}
          <div className="mt-4 p-3 bg-[#1e293b] text-[#FAF9F5] rounded-md font-mono space-y-1.5 border border-slate-900 shadow-inner select-all">
            <div className="flex justify-between items-center text-[9px] tracking-widest text-[#94A3B8] font-sans font-black uppercase">
              <span>Newton-Leibniz Fundamental Formula (微积分基本定理)</span>
              <span className="text-cyan-400 bg-cyan-950/50 px-1.5 py-0.2 rounded-full font-mono text-[8.5px]">FTC - THE POINT OF SYNERGY</span>
            </div>
            
            <div className="text-center bg-slate-900/80 p-2.5 rounded-md font-extrabold text-cyan-300 text-[12.5px] tracking-wider shadow-inner">
              {"d/dx [ ∫₀^x f(t) dt ] = f(x)"}
            </div>
            <p className="text-[10px] text-slate-400 font-sans leading-relaxed text-center font-medium">
              “导数求积，求积还原。原函数上极微小单元的切线斜率对应了增量速率，反之，增量速率的累加铺展开了完美的面积。微积分正是这两种看似对立的几何形态的高维统一。”
            </p>
          </div>

        </div>

      </div>

      {/* Dynamic Accordion comment */}
      <div className="bg-white border border-[#E9E4DB] p-4 rounded-md shadow-3xs">
        <h3 className="text-[11.5px] font-black text-slate-800 uppercase tracking-widest flex items-center gap-1 mb-2.5 select-none">
          🎯 互证深度剖析：为什么能左右合一、逆向对消？
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] leading-relaxed text-slate-600">
          <div className="bg-[#FAF9F6] border border-[#ECE8DF] p-3 rounded-md">
            <span className="font-extrabold text-slate-800 block mb-1">🔗 双线并行的几何密码</span>
            <p className="leading-relaxed">
              当你将左侧的<strong>瞬时高度（速度） $f(x)$</strong> 叠放灌溉进时间轴，你得到的总面积刚好记录在右侧的<strong>纵坐标 $F(x)$</strong> 之中。如果你计算右侧曲线在某一点极小周期内的纵横变化比（即 $dy/dx$），这个局部的陡峭度又完美等于左侧曲线该位置对应的柱体高度——这种精确的咬合不是巧合，而是微分与积分是“向两端互逆拉伸”的数学铁证。
            </p>
          </div>
          <div className="bg-[#FAF9F6] border border-[#ECE8DF] p-3 rounded-md">
            <span className="font-extrabold text-slate-800 block mb-1">🌠 FTC 基本定理在物理中的真迹</span>
            <p className="leading-relaxed">
              以<b>匀加速运动</b>为例，若其瞬时加速度或速度持续飙升（左侧），其累加通过时间后得到的三角形面积（即总移动距离）就按平方攀爬（右侧抛物线）。这也解释了：当你在斜坡上滑落，坡度越陡（左侧速度越高），你下方记录的实时累积轨迹曲线就以越陡峭的姿态（右侧斜率）疯狂加速。
            </p>
          </div>
        </div>
      </div>

    </div>
  );
};
