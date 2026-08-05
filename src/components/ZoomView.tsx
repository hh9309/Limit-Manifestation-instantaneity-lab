import React, { useRef, useEffect, useState } from "react";
import { MathFunctionPreset } from "../types";

interface ZoomViewProps {
  currentFn: MathFunctionPreset;
  x0: number;
  deltaX: number;
  isSnapped: boolean;
}

export const ZoomView: React.FC<ZoomViewProps> = ({
  currentFn,
  x0,
  deltaX,
  isSnapped,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 220, height: 200 });

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        setDimensions({
          width: Math.max(width, 220),
          height: Math.max(height, 200),
        });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Compute Magnification Factor
  const absDelta = Math.abs(deltaX);
  // Zoom scales up as deltaX closes in on 0
  const zoomFactor = isSnapped || absDelta < 1e-4 
    ? 600 
    : Math.min(600, Math.max(10, 0.45 / absDelta));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = dimensions;
    ctx.clearRect(0, 0, width, height);

    // Compute coordinate box in Micro-world
    const yA = currentFn.eval(x0);
    const xRange = (currentFn.rangeX[1] - currentFn.rangeX[0]) / zoomFactor;
    const yRange = (currentFn.rangeY[1] - currentFn.rangeY[0]) / zoomFactor;

    const minMicroX = x0 - xRange / 2;
    const maxMicroX = x0 + xRange / 2;
    const minMicroY = yA - yRange / 2;
    const maxMicroY = yA + yRange / 2;

    const padding = 20;

    const toMicroX = (x: number) => {
      return padding + ((x - minMicroX) / (maxMicroX - minMicroX)) * (width - 2 * padding);
    };

    const toMicroY = (y: number) => {
      return height - (padding + ((y - minMicroY) / (maxMicroY - minMicroY)) * (height - 2 * padding));
    };

    // 1. Draw grid lines in micro-view
    ctx.strokeStyle = "#F0EFEE";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      // vertical grid
      const gx = minMicroX + (i / 5) * xRange;
      const sx = toMicroX(gx);
      ctx.beginPath();
      ctx.moveTo(sx, padding);
      ctx.lineTo(sx, height - padding);
      ctx.stroke();

      // horizontal grid
      const gy = minMicroY + (i / 5) * yRange;
      const sy = toMicroY(gy);
      ctx.beginPath();
      ctx.moveTo(padding, sy);
      ctx.lineTo(width - padding, sy);
      ctx.stroke();
    }

    // 2. Plot micro-curve f(x)
    ctx.strokeStyle = "#1A1A1A"; // Deep Charcoal
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    
    const samples = 150;
    let started = false;
    for (let i = 0; i <= samples; i++) {
      const mx = minMicroX + (i / samples) * xRange;
      const my = currentFn.eval(mx);
      if (!isNaN(my) && isFinite(my)) {
        const sx = toMicroX(mx);
        const sy = toMicroY(my);
        if (sy >= padding && sy <= height - padding) {
          if (!started) {
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            started = true;
          } else {
            ctx.lineTo(sx, sy);
          }
        }
      }
    }
    ctx.stroke();

    // 3. Plot Micro Secant Line
    const xB = x0 + deltaX;
    const yB = currentFn.eval(xB);
    const isSeparated = Math.abs(deltaX) > 1e-5;

    if (isSeparated) {
      const dy = yB - yA;
      const kSecant = dy / deltaX;
      
      ctx.strokeStyle = "rgba(52, 152, 219, 0.85)"; // Sky blue
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      
      // Draw standard line crossing A and B
      const xSecStart = x0 - xRange;
      const ySecStart = yA - xRange * kSecant;
      const xSecEnd = x0 + xRange;
      const ySecEnd = yA + xRange * kSecant;

      ctx.moveTo(toMicroX(xSecStart), toMicroY(ySecStart));
      ctx.lineTo(toMicroX(xSecEnd), toMicroY(ySecEnd));
      ctx.stroke();
    }

    // 4. Plot target point A center crosshair
    const sAx = toMicroX(x0);
    const sAy = toMicroY(yA);

    // Crosshair lines
    ctx.strokeStyle = "rgba(231, 76, 60, 0.25)";
    ctx.lineWidth = 1;

    // Horiz
    ctx.beginPath();
    ctx.moveTo(padding, sAy);
    ctx.lineTo(width - padding, sAy);
    ctx.stroke();

    // Vert
    ctx.beginPath();
    ctx.moveTo(sAx, padding);
    ctx.lineTo(sAx, height - padding);
    ctx.stroke();

    // Center Red Pulsing Spot
    ctx.fillStyle = "#E74C3C";
    ctx.beginPath();
    ctx.arc(sAx, sAy, 5, 0, 2 * Math.PI);
    ctx.fill();

    // Center blue spot (Point B) if visible in this view
    if (isSeparated && xB >= minMicroX && xB <= maxMicroX) {
      const sBx = toMicroX(xB);
      const sBy = toMicroY(yB);
      ctx.fillStyle = "#3498DB";
      ctx.beginPath();
      ctx.arc(sBx, sBy, 5, 0, 2 * Math.PI);
      ctx.fill();
    }
  }, [dimensions, currentFn, x0, deltaX, isSnapped, zoomFactor]);

  // Determine Microscope Diagnosis Badge and text
  const getDifferentiableState = () => {
    const isDiff = currentFn.isDifferentiableAt(x0);
    const leftSlope = currentFn.leftDerivativeAt(x0);
    const rightSlope = currentFn.rightDerivativeAt(x0);

    if (!isDiff) {
      if (leftSlope !== null && rightSlope !== null && Math.abs(leftSlope - rightSlope) > 0.05) {
        return {
          badge: "⚠️ 尖点不收敛",
          desc: `左右导数不一致（左: ${leftSlope.toFixed(2)}，右: ${rightSlope.toFixed(2)}）。无论放大多少倍，尖陡的‘折角’特征都无法被抚平。`,
          colorClass: "bg-amber-50/50 border-amber-200 text-amber-800",
        };
      }
      return {
        badge: "⚡️ 极限或导数未定义",
        desc: "瞬时斜率无限大，或者经历了极度复杂的混沌振荡（如无限折回），因此在微观视野下无法显现出平直切线性质。",
        colorClass: "bg-red-50/50 border-[#E74C3C]/50 text-[#E74C3C]",
      };
    }

    return {
      badge: "🟢 呈现「局部线性化」",
      desc: "正如期望的那样，原本弯曲的连续可导曲线，在微观局部视野下变成了平顺光滑、稳定连续的直线。",
      colorClass: "bg-emerald-50/50 border-emerald-200 text-emerald-800",
    };
  };

  const stateDetails = getDifferentiableState();

  return (
    <div className="bg-[#F9F8F7] border border-[#E8E4E1] rounded-sm p-5 flex flex-col items-center">
      {/* Header and indicator scale */}
      <div className="w-full justify-between items-center flex mb-3">
        <div className="flex items-center space-x-1.5">
          <span className="text-sm">🔍</span>
          <span className="text-xs uppercase tracking-wider font-bold text-[#2C3E50]">
            微观显微镜 (Micro Lens)
          </span>
        </div>
        <span className="text-[9px] uppercase tracking-wider font-bold font-mono border border-[#E8E4E1] bg-white text-[#707070] px-2 py-0.5 rounded-sm shadow-2xs">
          Zoom: {zoomFactor.toFixed(0)}×
        </span>
      </div>

      {/* Microscope View Canvas Container */}
      <div 
        ref={containerRef}
        className="relative w-full rounded-sm bg-white border border-[#E8E4E1] overflow-hidden shadow-inner flex items-center justify-center p-1"
        style={{ height: "180px" }}
      >
        {/* Reticle Overlay Graphic */}
        <div className="absolute inset-0 border border-[#E8E4E1]/30 rounded-sm pointer-events-none z-10">
          <div className="absolute top-1/2 left-2 right-2 border-t border-dashed border-[#E8E4E1]" />
          <div className="absolute left-1/2 top-2 bottom-2 border-l border-dashed border-[#E8E4E1]" />
          {/* Microscope circular scope frame overlay */}
          <div className="absolute inset-2 border-[1px] border-[#E8E4E1] rounded-full flex items-center justify-center pointer-events-none">
            <div className="w-4 h-4 rounded-full border border-[#E74C3C]/10" />
          </div>
        </div>

        <canvas
          ref={canvasRef}
          width={dimensions.width}
          height={dimensions.height}
          className="absolute inset-0 pointer-events-none z-0"
        />
      </div>

      {/* Local Linearity Diagnosis details */}
      <div className="w-full mt-3 space-y-1.5 text-left">
        <div className={`px-2.5 py-1 rounded-sm border text-[11px] font-bold flex items-center justify-between shadow-2xs ${stateDetails.colorClass}`}>
          <span>{stateDetails.badge}</span>
          <span className="text-[9px] opacity-75 font-mono">LOCAL LINEARITY</span>
        </div>
        <p className="text-[11px] text-[#707070] leading-relaxed pl-0.5">
          {stateDetails.desc}
        </p>
      </div>
    </div>
  );
};
