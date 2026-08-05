import React, { useState, useEffect, useRef } from "react";
import { MathFunctionPreset } from "../types";
import { FUNCTIONS_PRESETS } from "../data";
import { Sliders, RefreshCw, Layers, Table, Play, Pause, TrendingUp, Activity } from "lucide-react";
import { KnowledgeGuides } from "./KnowledgeGuides";
import { IntegralCasesLibrary } from "./IntegralCasesLibrary";
import { Latex } from "./Latex";

interface IntegralCanvasProps {
  currentFn: MathFunctionPreset;
  setCurrentFn: (fn: MathFunctionPreset) => void;
}

export const IntegralCanvas: React.FC<IntegralCanvasProps> = ({
  currentFn,
  setCurrentFn,
}) => {
  // Integral boundaries
  const [a, setA] = useState<number>(0.0);
  const [b, setB] = useState<number>(1.8);
  // Number of segments
  const [N, setN] = useState<number>(12);
  const [prevN, setPrevN] = useState<number>(12);
  const [animProgress, setAnimProgress] = useState<number>(1.0);

  const prevNRef = useRef<number>(12);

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
    const duration = 400; // 400ms duration for transition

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

  // Type of Riemann Sum
  const [sumType, setSumType] = useState<"left" | "right" | "mid">("mid");
  // Animation state for limit step-up
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [animationStep, setAnimationStep] = useState<number>(0);

  // Riemann Sum Accumulation Playback N timer
  const [isAccumulatingPlay, setIsAccumulatingPlay] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(80); // ms per step (e.g. 30ms - 300ms)

  // Riemann Sum Accumulation Playback loop (N: 1 -> 100)
  useEffect(() => {
    if (!isAccumulatingPlay) return;
    setIsAnimating(false); // Stop limit convergence if accumulation starts

    const interval = setInterval(() => {
      setN((prev) => {
        if (prev >= 100) {
          setIsAccumulatingPlay(false);
          clearInterval(interval);
          return 100;
        }
        return prev + 1;
      });
    }, playbackSpeed);

    return () => clearInterval(interval);
  }, [isAccumulatingPlay, playbackSpeed]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [dimensions, setDimensions] = useState({ width: 500, height: 350 });

  // Zoom and focus states for the Microscopic Slicing view
  const zoomCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const zoomContainerRef = useRef<HTMLDivElement | null>(null);
  const [zoomDimensions, setZoomDimensions] = useState({ width: 500, height: 230 });
  const [zoomLevel, setZoomLevel] = useState<number>(4);
  const [focusPercent, setFocusPercent] = useState<number>(50);

  // Update canvas size
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setDimensions({
          width: Math.max(entry.contentRect.width, 300),
          height: Math.max(entry.contentRect.height, 300),
        });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // ResizeObserver for zoom container
  useEffect(() => {
    if (!zoomContainerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setZoomDimensions({
          width: Math.max(entry.contentRect.width, 300),
          height: Math.max(entry.contentRect.height, 200),
        });
      }
    });
    observer.observe(zoomContainerRef.current);
    return () => observer.disconnect();
  }, []);

  // Limit convergence animation loop
  useEffect(() => {
    if (!isAnimating) return;
    setIsAccumulatingPlay(false); // Stop accumulation playback if limit animation starts
    const steps = [4, 8, 16, 32, 64, 96, 128, 150];
    let currentIdx = steps.findIndex((val) => val >= N);
    if (currentIdx === -1) currentIdx = 0;

    const interval = setInterval(() => {
      if (currentIdx >= steps.length - 1) {
        setIsAnimating(false);
        setN(steps[steps.length - 1]);
        clearInterval(interval);
        return;
      }
      currentIdx++;
      setN(steps[currentIdx]);
    }, 850);

    return () => clearInterval(interval);
  }, [isAnimating]);

  // Handle boundary sorting automatically
  const handleASlider = (val: number) => {
    if (val >= b - 0.1) {
      setA(val);
      setB(Math.min(val + 1.2, currentFn.rangeX[1]));
    } else {
      setA(val);
    }
  };

  const handleBSlider = (val: number) => {
    if (val <= a + 0.1) {
      setB(val);
      setA(Math.max(val - 1.2, currentFn.rangeX[0]));
    } else {
      setB(val);
    }
  };

  // High precision reference Simpson integration (4000 intervals)
  const computeExactIntegral = (): number => {
    const steps = 4000;
    const h = (b - a) / steps;
    let sum = 0.5 * (currentFn.eval(a) + currentFn.eval(b));
    for (let i = 1; i < steps; i++) {
      const x = a + i * h;
      const yStr = currentFn.eval(x);
      if (isFinite(yStr) && !isNaN(yStr)) {
        sum += yStr;
      }
    }
    return sum * h;
  };

  // Calculate Riemann Sum helper
  const computeRiemannSum = (partsCount: number): number => {
    const dx = (b - a) / partsCount;
    let sum = 0;
    for (let i = 0; i < partsCount; i++) {
      let xEval = a;
      if (sumType === "left") {
        xEval = a + i * dx;
      } else if (sumType === "right") {
        xEval = a + (i + 1) * dx;
      } else {
        // mid
        xEval = a + (i + 0.5) * dx;
      }
      const yVal = currentFn.eval(xEval);
      if (isFinite(yVal) && !isNaN(yVal)) {
        sum += yVal * dx;
      }
    }
    return sum;
  };

  const exactVal = computeExactIntegral();
  const approxVal = computeRiemannSum(N);
  const errorVal = Math.abs(exactVal - approxVal);

  // Generate dense series of Riemann sums to plot convergence trend against exact integral
  const trendNs = [2, 4, 6, 8, 12, 16, 20, 24, 30, 40, 50, 60, 75, 90, 110, 130, 150];
  const trendPoints = trendNs.map((nVal) => ({
    n: nVal,
    val: computeRiemannSum(nVal),
  }));

  // Find boundaries for Trend Graph plotting layout
  const allYValues = [...trendPoints.map((p) => p.val), exactVal];
  const trendYMax = Math.max(...allYValues);
  const trendYMin = Math.min(...allYValues);
  const trendYRange = trendYMax - trendYMin;
  const paddingY = trendYRange === 0 ? 0.5 : trendYRange * 0.15; // 15% edge cushion
  const plotMinY = trendYMin - paddingY;
  const plotMaxY = trendYMax + paddingY;

  // Convert SVG coordinates
  const svgW = 340;
  const svgH = 120;
  const graphPadLeft = 45;
  const graphPadRight = 15;
  const graphPadTop = 15;
  const graphPadBottom = 20;

  const getSvgX = (n: number) => {
    // Map N (from 2 to 150) to horizontal width
    const ratio = (n - 2) / (150 - 2);
    return graphPadLeft + ratio * (svgW - graphPadLeft - graphPadRight);
  };

  const getSvgY = (val: number) => {
    // Map function output value to vertical viewport height (inverted)
    const den = plotMaxY - plotMinY;
    const ratio = den === 0 ? 0.5 : (val - plotMinY) / den;
    return svgH - graphPadBottom - ratio * (svgH - graphPadTop - graphPadBottom);
  };

  // SVG exact line and path
  const exactLineY = getSvgY(exactVal);
  const trendPathD = trendPoints
    .map((p, idx) => {
      const sx = getSvgX(p.n);
      const sy = getSvgY(p.val);
      return `${idx === 0 ? "M" : "L"} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
    })
    .join(" ");

  // Draw Riemann Integration on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = dimensions;
    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    ctx.clearRect(0, 0, width, height);

    // Padding inside the viewport
    const padding = 40;
    const { rangeX, rangeY } = currentFn;
    const minY = rangeY[0];
    const maxY = rangeY[1];
    const minX = rangeX[0];
    const maxX = rangeX[1];

    // Coordinate Conversion Helpers
    const toScreenX = (x: number) => {
      return padding + ((x - minX) / (maxX - minX)) * (width - 2 * padding);
    };
    const toScreenY = (y: number) => {
      return padding + (1 - (y - minY) / (maxY - minY)) * (height - 2 * padding);
    };

    // Draw Axes grid
    ctx.save();
    ctx.strokeStyle = "#ECE9E6";
    ctx.lineWidth = 1;
    // Draw vertical grid lines
    for (let gx = Math.ceil(minX); gx <= Math.floor(maxX); gx++) {
      if (gx === 0) continue;
      const sx = toScreenX(gx);
      ctx.beginPath();
      ctx.moveTo(sx, padding);
      ctx.lineTo(sx, height - padding);
      ctx.stroke();
    }
    // Draw horizontal grid lines
    for (let gy = Math.ceil(minY); gy <= Math.floor(maxY); gy++) {
      if (gy === 0) continue;
      const sy = toScreenY(gy);
      ctx.beginPath();
      ctx.moveTo(padding, sy);
      ctx.lineTo(width - padding, sy);
      ctx.stroke();
    }

    // Draw solid axes lines
    const originY = toScreenY(0);
    const originX = toScreenX(0);

    ctx.strokeStyle = "#BDC3C7";
    ctx.lineWidth = 1.4;
    // X axis
    if (originY >= padding && originY <= height - padding) {
      ctx.beginPath();
      ctx.moveTo(padding, originY);
      ctx.lineTo(width - padding, originY);
      ctx.stroke();
    }
    // Y axis
    if (originX >= padding && originX <= width - padding) {
      ctx.beginPath();
      ctx.moveTo(originX, padding);
      ctx.lineTo(originX, height - padding);
      ctx.stroke();
    }
    ctx.restore();

    // 1. Draw Riemann Rectangles
    ctx.save();
    const t = animProgress;
    const dxTarget = (b - a) / N;
    const dxPrev = (b - a) / prevN;

    for (let j = 0; j < N; j++) {
      let rxLeft: number;
      let rxRight: number;
      let rxEval: number;

      if (t >= 1.0) {
        rxLeft = a + j * dxTarget;
        rxRight = a + (j + 1) * dxTarget;
        if (sumType === "left") {
          rxEval = rxLeft;
        } else if (sumType === "right") {
          rxEval = rxRight;
        } else {
          rxEval = rxLeft + 0.5 * dxTarget;
        }
      } else {
        const targetLeft = a + j * dxTarget;
        const targetRight = a + (j + 1) * dxTarget;
        const targetMid = (targetLeft + targetRight) / 2;

        const parentIdx = Math.max(0, Math.min(prevN - 1, Math.floor((targetMid - a) / dxPrev)));
        const parentLeft = a + parentIdx * dxPrev;
        const parentRight = a + (parentIdx + 1) * dxPrev;

        rxLeft = (1 - t) * parentLeft + t * targetLeft;
        rxRight = (1 - t) * parentRight + t * targetRight;

        let parentEval: number;
        if (sumType === "left") {
          parentEval = parentLeft;
        } else if (sumType === "right") {
          parentEval = parentRight;
        } else {
          parentEval = parentLeft + 0.5 * dxPrev;
        }

        let targetEval: number;
        if (sumType === "left") {
          targetEval = targetLeft;
        } else if (sumType === "right") {
          targetEval = targetRight;
        } else {
          targetEval = targetLeft + 0.5 * dxTarget;
        }

        rxEval = (1 - t) * parentEval + t * targetEval;
      }

      const ryVal = currentFn.eval(rxEval);
      if (!isNaN(ryVal) && isFinite(ryVal)) {
        const sxLeft = toScreenX(rxLeft);
        const sxRight = toScreenX(rxRight);
        const rectW = Math.max(0.1, sxRight - sxLeft);

        const syOrigin = toScreenY(0);
        const syHeight = toScreenY(ryVal);

        // Styling based on positive or negative area block
        if (ryVal >= 0) {
          ctx.fillStyle = "rgba(52, 152, 219, 0.16)"; // soft sea blue
          ctx.strokeStyle = "rgba(52, 152, 219, 0.65)";
        } else {
          ctx.fillStyle = "rgba(230, 126, 34, 0.14)"; // soft amber
          ctx.strokeStyle = "rgba(230, 126, 34, 0.65)";
        }

        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.rect(
          sxLeft,
          Math.min(syOrigin, syHeight),
          rectW,
          Math.abs(syOrigin - syHeight)
        );
        ctx.fill();
        ctx.stroke();

        // Small indicator circle at the evaluated Riemann sample point on the curve
        const sxEval = toScreenX(rxEval);
        ctx.fillStyle = ryVal >= 0 ? "#3498DB" : "#E67E22";
        ctx.beginPath();
        ctx.arc(sxEval, syHeight, 2.5, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.restore();

    // 2. Draw Boundaries 'a' and 'b' vertical anchors
    ctx.save();
    const sxA = toScreenX(a);
    const sxB = toScreenX(b);

    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#2C3E50";

    // Left limit 'a' line
    ctx.beginPath();
    ctx.moveTo(sxA, padding - 5);
    ctx.lineTo(sxA, height - padding + 5);
    ctx.stroke();

    // Right limit 'b' line
    ctx.beginPath();
    ctx.moveTo(sxB, padding - 5);
    ctx.lineTo(sxB, height - padding + 5);
    ctx.stroke();

    // Label coordinates
    ctx.restore();
    ctx.fillStyle = "#2C3E50";
    ctx.font = "bold 9px 'JetBrains Mono', monospace";
    ctx.textAlign = "center";
    ctx.fillText(`a = ${a.toFixed(2)}`, sxA, padding - 10);
    ctx.fillText(`b = ${b.toFixed(2)}`, sxB, padding - 10);

    // 3. Draw Continuous Function Curve
    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = "#2C3E50";
    ctx.lineWidth = 2.4;

    let pathStarted = false;
    const slicesCount = 300;
    const intervalX = maxX - minX;
    for (let k = 0; k <= slicesCount; k++) {
      const cx = minX + (k / slicesCount) * intervalX;
      // Skip undefined regions near zero for special functions if necessary
      if (currentFn.id === "sin_one_over_x" && Math.abs(cx) < 0.015) {
        pathStarted = false;
        continue;
      }
      const cy = currentFn.eval(cx);
      if (!isNaN(cy) && isFinite(cy)) {
        const scx = toScreenX(cx);
        const scy = toScreenY(cy);
        // boundary clamp
        if (scy >= padding && scy <= height - padding) {
          if (!pathStarted) {
            ctx.moveTo(scx, scy);
            pathStarted = true;
          } else {
            ctx.lineTo(scx, scy);
          }
        } else {
          pathStarted = false;
        }
      }
    }
    ctx.stroke();
    ctx.restore();

    // 4. Draw axis labels
    ctx.fillStyle = "#95A5A6";
    ctx.font = "8px 'Inter', sans-serif";
    ctx.textAlign = "right";
    ctx.fillText("y", originX - 5, padding + 10);
    ctx.textAlign = "center";
    ctx.fillText("x", width - padding - 8, originY + 12);

    // Standard Tick legends on horizontal axis
    ctx.restore();
  }, [dimensions, currentFn, a, b, N, sumType]);

  // Microscopic zoom effect drawing loop
  useEffect(() => {
    const canvas = zoomCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = zoomDimensions;
    canvas.width = width * window.devicePixelRatio;
    canvas.height = height * window.devicePixelRatio;
    ctx.scale(window.devicePixelRatio, window.devicePixelRatio);

    ctx.clearRect(0, 0, width, height);

    // Coordinate variables
    const focusX = a + (focusPercent / 100) * (b - a);
    const spanX = (b - a) / zoomLevel;
    const minX = focusX - spanX / 2;
    const maxX = focusX + spanX / 2;

    const dx = (b - a) / N;

    // Find overlapping Riemann intervals
    let idxStart = Math.max(0, Math.floor((minX - a) / dx));
    let idxEnd = Math.min(N - 1, Math.floor((maxX - a) / dx));

    // Sample function values in zoom window to determine coordinate y-bounds
    let minY = Infinity;
    let maxY = -Infinity;
    const sampleCount = 60;

    for (let k = 0; k <= sampleCount; k++) {
      const cx = minX + (k / sampleCount) * spanX;
      // Skip undefined regions near zero for special functions if necessary
      if (currentFn.id === "sin_one_over_x" && Math.abs(cx) < 0.01) continue;
      const cy = currentFn.eval(cx);
      if (!isNaN(cy) && isFinite(cy)) {
        if (cy < minY) minY = cy;
        if (cy > maxY) maxY = cy;
      }
    }

    // Include rectangle heights for a more centered view
    for (let j = idxStart; j <= idxEnd; j++) {
      let rxEval = a;
      if (sumType === "left") {
        rxEval = a + j * dx;
      } else if (sumType === "right") {
        rxEval = a + (j + 1) * dx;
      } else {
        rxEval = a + (j + 0.5) * dx;
      }
      const ry = currentFn.eval(rxEval);
      if (!isNaN(ry) && isFinite(ry)) {
        if (ry < minY) minY = ry;
        if (ry > maxY) maxY = ry;
      }
    }

    // Default bounds fallbacks
    if (minY === Infinity || maxY === -Infinity) {
      minY = -1.0;
      maxY = 1.0;
    }

    // Add extra Y buffer so we don't get cut off at the top
    let rangeY = maxY - minY;
    if (rangeY <= 1e-4) rangeY = 0.5;
    minY -= rangeY * 0.28;
    maxY += rangeY * 0.28;

    const padding = 35;
    const toZoomX = (x: number) => {
      return padding + ((x - minX) / spanX) * (width - 2 * padding);
    };
    const toZoomY = (y: number) => {
      return padding + (1 - (y - minY) / (maxY - minY)) * (height - 2 * padding);
    };

    // Draw grid background
    ctx.save();
    ctx.strokeStyle = "#F3F0EC";
    ctx.lineWidth = 1;

    // Draw horizontal grid lines (ticks)
    const yTickCount = 4;
    for (let i = 0; i <= yTickCount; i++) {
      const cy = minY + (i / yTickCount) * (maxY - minY);
      const sy = toZoomY(cy);
      ctx.beginPath();
      ctx.moveTo(padding, sy);
      ctx.lineTo(width - padding, sy);
      ctx.stroke();

      // label Y ticks
      ctx.fillStyle = "#8E8783";
      ctx.font = "8px 'JetBrains Mono', monospace";
      ctx.textAlign = "right";
      ctx.fillText(cy.toFixed(3), padding - 5, sy + 3);
    }

    // Draw vertical grid lines (ticks)
    const xTickCount = 4;
    for (let i = 0; i <= xTickCount; i++) {
      const cx = minX + (i / xTickCount) * spanX;
      const sx = toZoomX(cx);
      ctx.beginPath();
      ctx.moveTo(sx, padding);
      ctx.lineTo(sx, height - padding);
      ctx.stroke();

      // label X ticks
      ctx.fillStyle = "#8E8783";
      ctx.font = "8px 'JetBrains Mono', monospace";
      ctx.textAlign = "center";
      ctx.fillText(cx.toFixed(3), sx, height - padding + 12);
    }
    ctx.restore();

    // Draw solid coordinate axes x=0 or y=0 if present inside zoom viewport
    const originY = toZoomY(0);
    const originX = toZoomX(0);

    ctx.save();
    ctx.strokeStyle = "#DBCFC2";
    ctx.lineWidth = 1.2;
    if (originY >= padding && originY <= height - padding) {
      ctx.beginPath();
      ctx.moveTo(padding, originY);
      ctx.lineTo(width - padding, originY);
      ctx.stroke();
    }
    if (originX >= padding && originX <= width - padding) {
      ctx.beginPath();
      ctx.moveTo(originX, padding);
      ctx.lineTo(originX, height - padding);
      ctx.stroke();
    }
    ctx.restore();

    // Draw overlapping rectangle structures and highlight error margins
    for (let j = idxStart; j <= idxEnd; j++) {
      const rxL = a + j * dx;
      const rxR = a + (j + 1) * dx;

      let rxEval = rxL;
      if (sumType === "left") {
        rxEval = rxL;
      } else if (sumType === "right") {
        rxEval = rxR;
      } else {
        rxEval = rxL + 0.5 * dx;
      }

      const ryVal = currentFn.eval(rxEval);
      if (!isNaN(ryVal) && isFinite(ryVal)) {
        const sxLeft = toZoomX(rxL);
        const sxRight = toZoomX(rxR);
        const rectW = Math.max(0.1, sxRight - sxLeft);
        const syOrigin = toZoomY(0);
        const syHeight = toZoomY(ryVal);

        // 1. Draw Riemann rectangle box
        ctx.save();
        if (ryVal >= 0) {
          ctx.fillStyle = "rgba(52, 152, 219, 0.07)";
          ctx.strokeStyle = "rgba(52, 152, 219, 0.35)";
        } else {
          ctx.fillStyle = "rgba(230, 126, 34, 0.07)";
          ctx.strokeStyle = "rgba(230, 126, 34, 0.35)";
        }
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.rect(
          sxLeft,
          Math.min(syOrigin, syHeight),
          rectW,
          Math.abs(syOrigin - syHeight)
        );
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // 2. High-precision Highlight Error Margin Area
        ctx.save();
        ctx.beginPath();

        const subCount = 40;
        const xStart = Math.max(rxL, minX);
        const xEnd = Math.min(rxR, maxX);

        if (xEnd > xStart) {
          let subStarted = false;
          // Curve path boundary
          for (let s = 0; s <= subCount; s++) {
            const sxVal = xStart + (s / subCount) * (xEnd - xStart);
            const syVal = currentFn.eval(sxVal);
            if (!isNaN(syVal) && isFinite(syVal)) {
              const px = toZoomX(sxVal);
              const py = toZoomY(syVal);
              if (!subStarted) {
                ctx.moveTo(px, py);
                subStarted = true;
              } else {
                ctx.lineTo(px, py);
              }
            }
          }

          // Flat rectangle top boundary
          const pEndX = toZoomX(xEnd);
          const pEndY = toZoomY(ryVal);
          const pStartX = toZoomX(xStart);
          const pStartY = toZoomY(ryVal);

          ctx.lineTo(pEndX, pEndY);
          ctx.lineTo(pStartX, pStartY);
          ctx.closePath();

          // Fill with glowing error remainder color
          ctx.fillStyle = "rgba(239, 68, 68, 0.17)"; // Neon vibrant light red
          ctx.fill();

          // Outline with prominent glowing red dashed highlight line
          ctx.lineWidth = 2.0;
          ctx.strokeStyle = "#EF4444";
          ctx.setLineDash([4, 2]);
          ctx.stroke();
        }
        ctx.restore();

        // Draw flat rectangle top segment clearly
        ctx.save();
        ctx.strokeStyle = ryVal >= 0 ? "#1D4ED8" : "#C2410C";
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(sxLeft, syHeight);
        ctx.lineTo(sxRight, syHeight);
        ctx.stroke();
        ctx.restore();

        // Draw evaluated sample node
        ctx.save();
        const sxEval = toZoomX(rxEval);
        ctx.fillStyle = ryVal >= 0 ? "#3B82F6" : "#F97316";
        ctx.beginPath();
        ctx.arc(sxEval, syHeight, 4.2, 0, 2 * Math.PI);
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 3. Draw continuous curve on top of everything
    ctx.save();
    ctx.beginPath();
    ctx.strokeStyle = "#1E293B"; // elegant slate gray
    ctx.lineWidth = 3.2; // magnifying thick curve
    ctx.lineCap = "round";

    let pathStarted = false;
    const curveSlices = 180;
    for (let k = 0; k <= curveSlices; k++) {
      const cx = minX + (k / curveSlices) * spanX;
      if (currentFn.id === "sin_one_over_x" && Math.abs(cx) < 0.01) continue;
      const cy = currentFn.eval(cx);
      if (!isNaN(cy) && isFinite(cy)) {
        const scx = toZoomX(cx);
        const scy = toZoomY(cy);
        if (!pathStarted) {
          ctx.moveTo(scx, scy);
          pathStarted = true;
        } else {
          ctx.lineTo(scx, scy);
        }
      }
    }
    ctx.stroke();
    ctx.restore();

    // 4. Draw Focal point center anchor index line
    ctx.save();
    const sxFocus = toZoomX(focusX);
    ctx.strokeStyle = "rgba(239, 68, 68, 0.4)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(sxFocus, 0);
    ctx.lineTo(sxFocus, height);
    ctx.stroke();

    // Focus intersection node on curve
    const cyFocus = currentFn.eval(focusX);
    if (!isNaN(cyFocus) && isFinite(cyFocus)) {
      const syFocus = toZoomY(cyFocus);
      ctx.beginPath();
      ctx.arc(sxFocus, syFocus, 5.5, 0, 2 * Math.PI);
      ctx.fillStyle = "#EF4444";
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
    ctx.restore();

  }, [zoomDimensions, currentFn, a, b, N, sumType, zoomLevel, focusPercent]);

  // Compute microscopic focal metrics
  const getSelectedSubIntervalInfo = () => {
    const focusX = a + (focusPercent / 100) * (b - a);
    const dx = (b - a) / N;
    const idx = Math.max(0, Math.min(N - 1, Math.floor((focusX - a) / dx)));
    const rxL = a + idx * dx;
    const rxR = a + (idx + 1) * dx;

    let rxEval = rxL;
    if (sumType === "left") rxEval = rxL;
    else if (sumType === "right") rxEval = rxR;
    else rxEval = rxL + 0.5 * dx;

    const ryVal = currentFn.eval(rxEval);

    // Compute localized mathematical error using high pre-evaluation integration (40 intervals)
    const localSteps = 60;
    const h = (rxR - rxL) / localSteps;
    let localErrorArea = 0;
    for (let i = 0; i <= localSteps; i++) {
      const cx = rxL + i * h;
      const cy = currentFn.eval(cx);
      const diff = Math.abs(cy - ryVal);
      const weight = (i === 0 || i === localSteps) ? 1 : (i % 2 === 0 ? 2 : 4);
      localErrorArea += diff * weight;
    }
    localErrorArea = (localErrorArea * h) / 3;

    // Rectangle block area bounds
    const rectArea = Math.abs(ryVal * dx);
    const localErrorRatio = rectArea > 0 ? (localErrorArea / rectArea) * 100 : 0;

    return {
      idx,
      rxL,
      rxR,
      rxEval,
      rectHeight: ryVal,
      localErrorArea,
      localErrorRatio
    };
  };

  const subInfo = getSelectedSubIntervalInfo();

  // Create progressive convergence rows for analytical comparison table (like the tangent table)
  const renderConvergenceRows = () => {
    const tablePartitions = [4, 8, 16, 32, 64, 128];
    // Add current partition if it isn't duplicate
    if (!tablePartitions.includes(N)) {
      tablePartitions.push(N);
      tablePartitions.sort((u, v) => u - v);
    }

    return tablePartitions.map((partsNum) => {
      const approx = computeRiemannSum(partsNum);
      const err = Math.abs(exactVal - approx);
      const ratio = exactVal !== 0 ? (err / Math.abs(exactVal)) * 100 : 0;

      return (
        <tr key={partsNum} className={`border-b border-[#F2EFEF] transition-colors ${partsNum === N ? "bg-[#3498DB]/5 font-bold" : "hover:bg-[#FDFCFB]"}`}>
          <td className="px-3 py-1.5 font-mono text-[10px] text-[#2C3E50]">N = {partsNum}</td>
          <td className="px-3 py-1.5 font-mono text-[10px] text-right text-[#2C3E50]">{( (b - a)/partsNum ).toFixed(5)}</td>
          <td className="px-3 py-1.5 font-mono text-[10px] text-right text-[#2C3E50]">{approx.toFixed(6)}</td>
          <td className="px-3 py-1.5 font-mono text-[10px] text-right text-[#E74C3C]">{err.toFixed(6)}</td>
          <td className="px-3 py-1.5 font-mono text-[10px] text-right text-[#95A5A6]">
            {err < 1e-5 ? "≈ 0.00%" : `${ratio.toFixed(3)}%`}
          </td>
        </tr>
      );
    });
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-sm border border-[#E8E4E1] p-5 shadow-xs">
      {/* Header */}
      <div className="flex items-center justify-between mb-3 border-b border-[#F2EFEF] pb-2 text-xs">
        <div className="flex items-center space-x-2">
          <div className="w-2.5 h-2.5 rounded-full bg-[#E67E22]" />
          <span className="text-xs uppercase tracking-wider font-bold text-[#2C3E50]">
            积分学探索：黎曼求和无限分割 (Riemann Integration & Area Limit)
          </span>
        </div>
        <div className="flex space-x-1.5 select-none">
          <span className="text-[10px] text-white bg-indigo-500 font-bold px-2 py-0.5 rounded-xs uppercase tracking-wider">
            积分：极限应用
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1">
        {/* Interactive Math Canvas Plot & Trend Plot */}
        <div className="lg:col-span-8 flex flex-col relative space-y-4">
          <div className="absolute top-3 left-3 z-10 bg-white/95 backdrop-blur-xs border border-[#E8E4E1] px-3 py-1.5 rounded-xs text-[10.5px] text-[#2C3E50] shadow-2xs select-none max-w-xs leading-relaxed">
            <div className="font-bold border-b border-[#F2EFEF] pb-1 mb-1">📐 Definite Integral Results</div>
            <div>精确解析积分 (Simpson): <span className="font-mono font-bold text-emerald-600">{exactVal.toFixed(6)}</span></div>
            <div>近似黎曼求和 (Riemann): <span className="font-mono font-bold text-[#3498DB]">{approxVal.toFixed(6)}</span></div>
            <div>绝对求和误差 (Error): <span className="font-mono font-bold text-red-500">{errorVal.toFixed(6)}</span></div>
          </div>

          <div ref={containerRef} className="flex-1 w-full min-h-[280px] lg:min-h-[340px] bg-[#F9F8F7] rounded-sm overflow-hidden border border-[#E8E4E1] relative">
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full block cursor-crosshair"
            />
          </div>

          {/* Expanded Section: Left caption + Right Cumulative Trend Curve side-by-side */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 bg-[#FAF9F7] border border-[#E8E4E1] p-3 rounded-xs">
            <div className="md:col-span-5 flex flex-col justify-between space-y-3">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#707070] flex items-center gap-1 select-none">
                  <Activity className="w-3.5 h-3.5 text-indigo-500" /> 定理与无穷分割感悟
                </span>
                <p className="text-[9.5px] text-[#555] mt-1 pr-1.5 leading-relaxed select-none">
                  随着细分区间数 <Latex>$N \to \infty$</Latex>（即区间跨度 <Latex>$\Delta x \to 0$</Latex>），各种求和规则必将趋于统一的极限积分值。右侧趋势图描绘了定积分近似随 <Latex>$N$</Latex> 增大的<strong>收敛汇合极限定律</strong>。
                </p>
              </div>

              {/* 误差度量实时检测仪表板 */}
              <div className="bg-white border border-[#E8E4E1] p-2.5 rounded-xs space-y-2 shadow-3xs">
                <div className="flex justify-between items-center select-none">
                  <span className="text-[9px] font-bold uppercase tracking-widest text-[#E74C3C] flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-ping"></span>
                    📊 误差度量监测 (Error Measure)
                  </span>
                  <span className="text-[9.5px] font-bold font-mono text-slate-700">N = {N}</span>
                </div>
                
                <div className="grid grid-cols-2 gap-1.5 border-t border-b border-dashed border-gray-100 py-1.5 select-none">
                  <div>
                    <span className="text-[8.5px] text-[#95A5A6] block uppercase font-bold tracking-wide">绝对偏差 (Err)</span>
                    <span className="text-[11px] font-bold font-mono text-red-600 block truncate">
                      {errorVal.toFixed(6)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[8.5px] text-[#95A5A6] block uppercase font-bold tracking-wide">相对精确率 (Acc)</span>
                    <span className="text-[11px] font-bold font-mono text-emerald-600 block truncate">
                      {(100 - Math.min(100, exactVal !== 0 ? (errorVal / Math.abs(exactVal)) * 100 : 0)).toFixed(4)}%
                    </span>
                  </div>
                </div>

                {/* Accuracy feedback indicator bar */}
                <div className="space-y-1">
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden relative">
                    <div
                      className="h-full rounded-full transition-all duration-300 bg-gradient-to-r from-red-500 via-amber-400 to-emerald-500"
                      style={{
                        width: `${Math.max(1, Math.min(100, 100 - Math.min(100, exactVal !== 0 ? (errorVal / Math.abs(exactVal)) * 100 : 0)))}%`
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-[8px] font-mono select-none">
                    <span className="font-bold text-gray-400">0%</span>
                    <span className={`font-bold uppercase ${errorVal < 0.005 ? "text-emerald-500" : errorVal < 0.1 ? "text-amber-500" : "text-red-400"}`}>
                      {errorVal < 0.001 ? "✨ 逼近精准" : errorVal < 0.01 ? "👍 良好符合" : "收敛中..."}
                    </span>
                    <span className="font-bold text-emerald-500">100%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* High visual rendering SVG Trend Graph */}
            <div className="md:col-span-7 flex flex-col bg-white border border-[#E8E4E1] rounded-xs p-2 relative overflow-hidden">
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-[#2C3E50] mb-1.5 flex items-center gap-1 select-none">
                <TrendingUp className="w-3.5 h-3.5 text-[#3498DB]" /> 累积和趋收极限轨迹图 (Riemann Sum vs N)
              </span>

              <div className="aspect-[340/120] w-full relative">
                <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full overflow-visible">
                  {/* Grid Lines */}
                  {[0.25, 0.5, 0.75].map((ratio, idx) => {
                    const gy = graphPadTop + ratio * (svgH - graphPadTop - graphPadBottom);
                    return (
                      <line
                        key={idx}
                        x1={graphPadLeft}
                        y1={gy}
                        x2={svgW - graphPadRight}
                        y2={gy}
                        stroke="#F5F3F0"
                        strokeWidth="1"
                        strokeDasharray="2,2"
                      />
                    );
                  })}

                  {/* Horizontal exact reference line (Green Solid or Dash) */}
                  <line
                    x1={graphPadLeft}
                    y1={exactLineY}
                    x2={svgW - graphPadRight}
                    y2={exactLineY}
                    stroke="#1EAC77"
                    strokeWidth="1.6"
                    strokeDasharray="3,3"
                  />

                  {/* Horizontal boundary x-axis line */}
                  <line
                    x1={graphPadLeft}
                    y1={svgH - graphPadBottom}
                    x2={svgW - graphPadRight}
                    y2={svgH - graphPadBottom}
                    stroke="#D2C8C0"
                    strokeWidth="1.2"
                  />

                  {/* Left y-axis split line */}
                  <line
                    x1={graphPadLeft}
                    y1={graphPadTop}
                    x2={graphPadLeft}
                    y2={svgH - graphPadBottom}
                    stroke="#D2C8C0"
                    strokeWidth="1.2"
                  />

                  {/* Riemann Convergence Area Curve Path */}
                  <path
                    d={trendPathD}
                    fill="none"
                    stroke="#3498DB"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />

                  {/* Sample node points */}
                  {trendPoints.map((p) => {
                    const sx = getSvgX(p.n);
                    const sy = getSvgY(p.val);
                    return (
                      <circle
                        key={p.n}
                        cx={sx}
                        cy={sy}
                        r="2.5"
                        fill={p.n === N ? "#FFFFFF" : "#3498DB"}
                        stroke={p.n === N ? "#1D70B8" : "none"}
                        strokeWidth={p.n === N ? 2 : 0}
                      />
                    );
                  })}

                  {/* Hologram pulsation for current selected N node on the convergence graph */}
                  {(() => {
                    const sx = getSvgX(N);
                    const sy = getSvgY(approxVal);
                    return (
                      <g>
                        <circle
                          cx={sx}
                          cy={sy}
                          r="6.5"
                          fill="none"
                          stroke="#E67E22"
                          strokeWidth="1.5"
                          className="animate-ping"
                          style={{ transformOrigin: `${sx}px ${sy}px` }}
                        />
                        <circle
                          cx={sx}
                          cy={sy}
                          r="3.5"
                          fill="#E67E22"
                          stroke="#FFFFFF"
                          strokeWidth="1"
                        />
                      </g>
                    );
                  })()}

                  {/* Axis Legend labels */}
                  <text
                    x={graphPadLeft - 6}
                    y={exactLineY + 3}
                    className="font-mono text-[7.5px] font-bold text-emerald-600 text-right fill-current"
                  >
                    定积分 I(exact)={exactVal.toFixed(3)}
                  </text>
                  <text
                    x={graphPadLeft - 6}
                    y={getSvgY(plotMaxY) + 7}
                    className="font-mono text-[7px] text-slate-400 text-right fill-current"
                  >
                    {plotMaxY.toFixed(2)}
                  </text>
                  <text
                    x={graphPadLeft - 6}
                    y={getSvgY(plotMinY) - 2}
                    className="font-mono text-[7px] text-slate-400 text-right fill-current"
                  >
                    {plotMinY.toFixed(2)}
                  </text>

                  {/* X Axis boundary indicators */}
                  <text
                    x={getSvgX(2)}
                    y={svgH - 8}
                    className="font-mono text-[7px] text-slate-400 text-center fill-current"
                  >
                    N=2
                  </text>
                  <text
                    x={getSvgX(150)}
                    y={svgH - 8}
                    className="font-mono text-[7px] text-slate-400 text-center fill-current"
                  >
                    N=150
                  </text>
                  <text
                    x={svgW / 2}
                    y={svgH - 2}
                    className="text-[7.5px] font-bold text-slate-400 text-center fill-current font-serif tracking-wide"
                  >
                    无限等分割数极限收敛势 N → ∞
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar Controls Panel & Real-time Convergence Table */}
        <div className="lg:col-span-4 flex flex-col space-y-4">
          {/* Animated Preset Scenarios Selector (NEW FEATURE) */}
          <div className="bg-[#FAF9F6] border border-[#E8E4E1] p-3 rounded-xs space-y-2.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#2C3E50] block flex items-center gap-1 select-none">
              <Activity className="w-3.5 h-3.5 text-rose-500 animate-pulse" /> 积分极限：预设教学动画 (Interactive Presets)
            </span>
            <p className="text-[9.5px] text-slate-500 leading-normal mb-1.5">
              点击以下教学预设，观摩分割矩形如何逐渐“流水般”填充不规则曲线下方区域：
            </p>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setIsAnimating(false);
                  setN(4);
                  setSumType("left");
                }}
                className={`w-full text-left p-2 rounded-xs border transition-all cursor-pointer hover:border-amber-300 ${
                  N === 4 && sumType === "left" && !isAnimating
                    ? "bg-amber-50/50 border-amber-400"
                    : "bg-white border-[#E8E4E1]"
                }`}
              >
                <div className="flex justify-between items-center text-[10px] font-bold text-amber-800">
                  <span>🧱 1. 「初窥门径」：粗糙分割阶梯</span>
                  <span className="font-mono bg-amber-100 px-1 py-0.2 rounded-3xs">N = 4</span>
                </div>
                <p className="text-[9px] text-[#707070] mt-0.5 leading-relaxed">
                  使用极少矩形。展现极高、极粗犷的齿缘。可清晰看到空缺或凸出的巨大面积误差块。
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsAnimating(false);
                  setN(24);
                  setSumType("mid");
                }}
                className={`w-full text-left p-2 rounded-xs border transition-all cursor-pointer hover:border-blue-300 ${
                  N === 24 && sumType === "mid" && !isAnimating
                    ? "bg-blue-50/50 border-blue-400"
                    : "bg-white border-[#E8E4E1]"
                }`}
              >
                <div className="flex justify-between items-center text-[10px] font-bold text-blue-800">
                  <span>📉 2. 「渐入佳境」：中点对称拟合</span>
                  <span className="font-mono bg-blue-100 px-1 py-0.2 rounded-3xs">N = 24</span>
                </div>
                <p className="text-[9px] text-[#707070] mt-0.5 leading-relaxed">
                  矩形自适应贴合。采用中点求和，上下锯齿相互抵消冲减，绝大部分面积误差瞬间消融。
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsAnimating(false);
                  setN(130);
                  setSumType("mid");
                }}
                className={`w-full text-left p-2 rounded-xs border transition-all cursor-pointer hover:border-emerald-300 ${
                  N === 130 && sumType === "mid" && !isAnimating
                    ? "bg-emerald-50/50 border-emerald-400"
                    : "bg-white border-[#E8E4E1]"
                }`}
              >
                <div className="flex justify-between items-center text-[10px] font-bold text-emerald-800">
                  <span>✨ 3. 「浑然一体」：无限细分逼近</span>
                  <span className="font-mono bg-emerald-100 px-1 py-0.2 rounded-3xs">N = 130</span>
                </div>
                <p className="text-[9px] text-[#707070] mt-0.5 leading-relaxed">
                  矩形成为了密密麻麻、极细的垂直线簇投影，严丝合缝地填满曲线，误差无限逼近 0。
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setN(4);
                  setSumType("mid");
                  setIsAnimating(true);
                }}
                className={`w-full text-left p-2 rounded-xs border transition-all cursor-pointer hover:border-indigo-300 ${
                  isAnimating
                    ? "bg-indigo-50/50 border-indigo-400 animate-pulse"
                    : "bg-white border-[#E8E4E1]"
                }`}
              >
                <div className="flex justify-between items-center text-[10px] font-bold text-indigo-800">
                  <span>🌀 4. 「极限风暴」：动态跃迁演习</span>
                  <span className="font-mono bg-indigo-100 px-1 py-0.2 rounded-3xs font-bold animate-bounce">SWEEP</span>
                </div>
                <p className="text-[9px] text-[#707070] mt-0.5 leading-relaxed">
                  自动触发快速倍增 N 动画。看浅蓝色矩形柱体如何在眼前如潮水般缝合波折曲线。
                </p>
              </button>
            </div>
          </div>

          <div className="space-y-4">
            {/* Function preset select */}
            <div className="bg-[#FDFCFB] border border-[#E8E4E1] p-3 rounded-xs space-y-2">
              <label className="text-[10px] font-bold uppercase tracking-wider text-[#707070] block flex items-center gap-1">
                <Sliders className="w-3.5 h-3.5 text-[#E67E22]" /> 实验曲线 (Mathematics Model)
              </label>
              <select
                value={currentFn.id}
                onChange={(e) => {
                  const selectedId = e.target.value;
                  const found = FUNCTIONS_PRESETS.find((p) => p.id === selectedId);
                  if (found) {
                    setCurrentFn(found);
                    // Adjust boundaries reasonably for selected range
                    setA(Math.max(-0.5, found.rangeX[0] + 0.5));
                    setB(Math.min(2.0, found.rangeX[1] - 0.5));
                  }
                }}
                className="w-full text-xs font-serif text-[#1A1A1A] bg-white border border-[#E8E4E1] px-2.5 py-1.5 rounded-xs outline-none focus:border-[#E67E22]/60 select-none cursor-pointer"
              >
                {FUNCTIONS_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
              <p className="text-[10px] text-[#707070] italic leading-relaxed font-serif">
                {currentFn.info}
              </p>
            </div>

            {/* Division Parameters Box */}
            <div className="bg-[#FDFCFB] border border-[#E8E4E1] p-3 rounded-xs space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#707070] block flex items-center gap-1 select-none">
                <Layers className="w-3.5 h-3.5 text-[#3498DB]" /> 分割参数与控制 (Partition Controls)
              </span>

              {/* Interactive Dual-Thumb/Handle Range Slider for [a, b] */}
              <div className="space-y-2.5 pb-2.5 border-b border-[#F2ECE4] select-none">
                <div className="flex justify-between items-center text-[10px] font-mono">
                  <span className="font-bold text-[#2C3E50] uppercase tracking-wider flex items-center gap-1">
                    🎯 积分区间 [a, b] 双滑块联控:
                  </span>
                  <span className="font-bold text-[#E67E22] bg-orange-50 border border-orange-100 px-2 py-0.5 rounded-xs text-[10px]">
                    [{a.toFixed(2)}, {b.toFixed(2)}]
                  </span>
                </div>

                <div className="relative w-full h-8 flex items-center">
                  {/* Underlay Gray Track */}
                  <div className="absolute left-0 right-0 h-1.5 bg-gray-200/80 rounded-full" />

                  {/* Highlighted Active Range Segment Bar */}
                  <div
                    className="absolute h-1.5 bg-gradient-to-r from-orange-400 to-amber-500 rounded-full"
                    style={{
                      left: `${((a - currentFn.rangeX[0]) / (currentFn.rangeX[1] - currentFn.rangeX[0])) * 100}%`,
                      width: `${((b - a) / (currentFn.rangeX[1] - currentFn.rangeX[0])) * 100}%`,
                    }}
                  />

                  {/* Left Limit indicator line */}
                  <div
                    className="absolute -top-3.5 -translate-x-1/2 text-[8px] font-mono font-bold text-orange-600 bg-white px-1 border border-orange-200 rounded-xs scale-90"
                    style={{ left: `${((a - currentFn.rangeX[0]) / (currentFn.rangeX[1] - currentFn.rangeX[0])) * 100}%` }}
                  >
                    a:{a.toFixed(2)}
                  </div>

                  {/* Right Limit indicator line */}
                  <div
                    className="absolute -top-3.5 -translate-x-1/2 text-[8px] font-mono font-bold text-amber-700 bg-white px-1 border border-amber-200 rounded-xs scale-90"
                    style={{ left: `${((b - currentFn.rangeX[0]) / (currentFn.rangeX[1] - currentFn.rangeX[0])) * 100}%` }}
                  >
                    b:{b.toFixed(2)}
                  </div>

                  {/* Overlaying inputs that act as controls */}
                  <div className="absolute w-full h-1.5 top-3 pointer-events-none">
                    <input
                      type="range"
                      min={currentFn.rangeX[0]}
                      max={currentFn.rangeX[1]}
                      step="0.05"
                      value={a}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (val < b - 0.15) {
                          setA(val);
                        }
                      }}
                      className="absolute w-full appearance-none h-1 bg-transparent pointer-events-none focus:outline-none accent-orange-500 cursor-pointer 
                        [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-orange-500 [&::-webkit-slider-thumb]:shadow-xs [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:active:cursor-grabbing
                        [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-orange-500 [&::-moz-range-thumb]:shadow-xs [&::-moz-range-thumb]:cursor-grab"
                    />
                    <input
                      type="range"
                      min={currentFn.rangeX[0]}
                      max={currentFn.rangeX[1]}
                      step="0.05"
                      value={b}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (val > a + 0.15) {
                          setB(val);
                        }
                      }}
                      className="absolute w-full appearance-none h-1 bg-transparent pointer-events-none focus:outline-none accent-amber-500 cursor-pointer
                        [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-amber-500 [&::-webkit-slider-thumb]:shadow-xs [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:active:cursor-grabbing
                        [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-white [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-amber-500 [&::-moz-range-thumb]:shadow-xs [&::-moz-range-thumb]:cursor-grab"
                    />
                  </div>
                </div>

                <div className="flex justify-between text-[8px] font-mono text-gray-400">
                  <span>极限 X 下限 {currentFn.rangeX[0].toFixed(1)}</span>
                  <span>零轴标度 0.0</span>
                  <span>极限 X 上限 {currentFn.rangeX[1].toFixed(1)}</span>
                </div>
              </div>

              {/* Slider N representing partition limit step */}
              <div className="space-y-1">
                <div className="flex justify-between text-[10px] font-mono">
                  <span>细分等份数 (Intervals) N:</span>
                  <span className="font-bold text-[#3498DB]">{N} 份</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="150"
                  step="1"
                  value={N}
                  onChange={(e) => setN(parseInt(e.target.value))}
                  className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer focus:outline-none accent-[#3498DB]"
                />
              </div>

              {/* Sum Type Button Picker */}
              <div className="pt-1.5 space-y-1.5">
                <span className="text-[9px] text-[#A0A0A0] uppercase font-bold tracking-wider select-none block">求和估算节点 (Evaluation Node):</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["left", "mid", "right"] as const).map((type) => (
                    <button
                      key={type}
                      onClick={() => setSumType(type)}
                      className={`py-1 text-[9px] font-bold uppercase transition-all rounded-xs border cursor-pointer border-[#E8E4E1] ${
                        sumType === type
                          ? "bg-[#3498DB] text-white border-[#3498DB]"
                          : "bg-white hover:bg-gray-50 text-[#707070]"
                      }`}
                    >
                      {type === "left" ? "左端点" : type === "right" ? "右端点" : "中点"}
                    </button>
                  ))}
                </div>
              </div>

              {/* Dynamic Limit Transition play button */}
              <button
                onClick={() => {
                  if (isAnimating) {
                    setIsAnimating(false);
                  } else {
                    setN(4);
                    setIsAnimating(true);
                  }
                }}
                className={`w-full py-1.5 rounded-xs font-bold text-[10px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all select-none shadow-3xs cursor-pointer active:scale-95 ${
                  isAnimating
                    ? "bg-[#E67E22]/10 text-[#E67E22] border border-[#E67E22]/30 animate-pulse"
                    : "bg-[#2C3E50] hover:bg-[#1A1A1A] text-white border border-[#2C3E50]"
                }`}
                title="开启自动倍增细等份，动画模拟 N 趋于无穷大的极限逼近之幻"
              >
                {isAnimating ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isAnimating ? "⏸ 暂停逼近模拟" : "⚡ 极限跃迁逼近 (N → ∞)"}</span>
              </button>

              {/* 🔄 Riemann Sum Fine-Grained Accumulator Playback System */}
              <div className="border-t border-[#F2ECE4] pt-2.5 mt-2.5 space-y-2">
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700 block flex items-center gap-1 select-none">
                  <Activity className="w-3.5 h-3.5 text-indigo-500 animate-pulse" />
                  <span>微元区间自动渐进填充 (Riemann Evolution)</span>
                </span>
                
                <div className="flex gap-1.5">
                  <button
                    onClick={() => {
                      if (N >= 100) {
                        setN(1);
                      }
                      setIsAccumulatingPlay(!isAccumulatingPlay);
                    }}
                    className={`flex-1 py-1.5 rounded-xs font-bold text-[9.5px] uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all select-none shadow-4xs cursor-pointer active:scale-95 ${
                      isAccumulatingPlay
                        ? "bg-indigo-600 text-white border border-indigo-600 shadow-[0_0_8px_rgba(79,70,229,0.25)] animate-pulse"
                        : "bg-white hover:bg-indigo-50/50 text-indigo-700 border border-indigo-200"
                    }`}
                    title="在求和学中，随着分度 N 自1持续逐次增大至100，观察多层矩形积木由粗转细，观察连续曲线轨迹如何逐渐咬合的极简累计过程"
                  >
                    {isAccumulatingPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isAccumulatingPlay ? "暂停累加演示" : "▶️ 自动累加播放 (1 → 100)"}</span>
                  </button>

                  <button
                    onClick={() => {
                      setN(1);
                      setIsAccumulatingPlay(false);
                    }}
                    className="p-1.5 bg-white hover:bg-gray-50 border border-gray-200 text-[#707070] rounded-xs transition-colors flex items-center justify-center active:scale-95 cursor-pointer"
                    title="重置细分数值 N = 1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Progress bar and metadata feedback */}
                <div className="bg-[#FAF9F7] p-2 rounded-xs border border-[#F2EFEF] space-y-1.5">
                  <div className="flex justify-between text-[8px] font-mono text-gray-400 select-none">
                    <span>演化填充进度 (Evolution):</span>
                    <span className="font-bold text-indigo-600 font-mono">
                      N = {N} 份 ({Math.min(100, Math.round((N / 100) * 100))}% / 100%)
                    </span>
                  </div>

                  <div className="w-full bg-gray-200/60 rounded-full h-1 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-teal-400 to-indigo-600 h-1 rounded-full transition-all duration-150 ease-out"
                      style={{ width: `${Math.min(100, (N / 100) * 100)}%` }}
                    />
                  </div>

                  {/* Animation Delay Slider */}
                  <div className="space-y-0.5 pt-0.5">
                    <div className="flex justify-between text-[8px] font-mono text-gray-400 select-none">
                      <span>演化步进延迟 (Interval Delay):</span>
                      <span className="font-semibold text-gray-600">{playbackSpeed}ms</span>
                    </div>
                    <input
                      type="range"
                      min="30"
                      max="250"
                      step="5"
                      value={playbackSpeed}
                      onChange={(e) => setPlaybackSpeed(parseInt(e.target.value))}
                      className="w-full h-0.5 bg-gray-200 rounded-lg appearance-none cursor-pointer focus:outline-none accent-indigo-500"
                    />
                  </div>
                </div>

                <div className="text-[8.5px] text-[#A0A09A] leading-relaxed select-none">
                  💡 <strong>维美拟合演示</strong>: 随着份数 <Latex>$N$</Latex> 的均匀推移，每个矩形底宽 <Latex>$\Delta x$</Latex> 都在收缩，而剩余的不规则积分误差余数块被步步熔化、吞噬，生动展现连续切分之至纯之美！
                </div>
              </div>
            </div>
          </div>

          {/* Convergence Table */}
          <div className="bg-[#FDFCFB] border border-[#E8E4E1] rounded-xs p-2.5 overflow-hidden">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#707070] mb-1.5 flex items-center gap-1 select-none">
              <Table className="w-3.5 h-3.5 text-[#95A5A6]" /> 列和敛极限对账表 (Convergence)
            </span>
            <div className="overflow-x-auto max-h-[140px] overflow-y-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E8E4E1] text-[8.5px] uppercase tracking-wider text-[#A0A0A0] bg-[#F9F8F7] select-none">
                    <th className="px-3 py-1 font-bold">等份数 N</th>
                    <th className="px-3 py-1 font-bold text-right">宽度 Δx</th>
                    <th className="px-3 py-1 font-bold text-right font-serif">黎曼和 I(N)</th>
                    <th className="px-3 py-1 font-bold text-right text-red-400">绝对误差</th>
                    <th className="px-3 py-1 font-bold text-right font-mono">误差率%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2EFEF]">
                  {renderConvergenceRows()}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* 🔬 微元物理高阶切割放大镜 (Microscopic Element Slicing Inspector) */}
      <div className="mt-6 bg-[#FCFBF9] border border-[#E8E4E1] rounded-sm p-5 shadow-3xs space-y-4">
        <div className="border-b border-[#F2ECE4] pb-3">
          <h3 className="text-[12px] font-black text-[#1F2937] tracking-wider flex items-center gap-2 select-none">
            <span className="p-1 px-1.5 bg-[#E74C3C] text-white rounded-xs text-[9px] uppercase font-mono animate-pulse">MICROSCOPE</span>
            <span>微元高阶物理切割放大镜 (Microscopic Zoom & Slicing Remainder)</span>
          </h3>
          <p className="text-[10px] text-[#5C6F7D] font-medium leading-relaxed mt-1">
            <strong>黎曼求和的底物理机制</strong>是在微观尺度下“以直代曲”。在下方高阶放大网格中，你可以通过交互式拉升放大倍率，<strong>观察矩形边缘（直线段顶端）与连续函数弧度之间的物理咬合关系</strong>。我们使用特殊的<span className="text-red-500 font-bold">红色半透明高亮并辅以红白虚线</span>，将多出或遗漏的不规则“误差残余量”精确定格量化。
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Zoom Canvas Panel */}
          <div className="lg:col-span-7 flex flex-col space-y-2">
            <div className="flex items-center justify-between text-[9px] font-bold text-[#707070] uppercase tracking-wide select-none">
              <span className="flex items-center gap-1">🔬 微尺度物理网格 (Microscope Reticle)</span>
              <span className="text-red-500 font-mono">当前焦点 x = {(a + (focusPercent / 100) * (b - a)).toFixed(4)} ({focusPercent.toFixed(1)}%)</span>
            </div>
            
            <div ref={zoomContainerRef} className="flex-1 w-full min-h-[225px] bg-[#FAF9F7] rounded-sm overflow-hidden border border-[#E8E4E1] relative">
              <canvas
                ref={zoomCanvasRef}
                className="absolute inset-0 w-full h-full block cursor-crosshair"
              />
              <div className="absolute bottom-2.5 right-2.5 z-10 bg-black/80 text-white font-mono text-[9px] px-2 py-0.5 rounded-sm flex items-center gap-1.5 pointer-events-none">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-red-500 animate-ping" />
                <span>MAGNIFY: {zoomLevel}x</span>
              </div>
            </div>
          </div>

          {/* Interactive Controls & Real-time Metrics Column */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-4">
            {/* Range and Focus Sliders Box */}
            <div className="bg-[#FAF9F7] border border-[#E8E4E1] p-3.5 rounded-sm space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2C3E50] block flex items-center gap-1 select-none">
                ⚙️ 显微放大控制 (Optics Adjustments)
              </span>

              {/* Slider for Magnification */}
              <div className="space-y-1">
                <div className="flex justify-between text-[9.5px] font-mono select-none">
                  <span className="text-[#555]">放大倍率 (Zoom Power):</span>
                  <span className="font-extrabold text-[#3498DB] font-mono">{zoomLevel}x (物理缩放)</span>
                </div>
                <input
                  type="range"
                  min="2"
                  max="28"
                  step="1"
                  value={zoomLevel}
                  onChange={(e) => setZoomLevel(parseInt(e.target.value))}
                  className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer focus:outline-none accent-[#3498DB]"
                />
              </div>

              {/* Slider for Focal X coordinate */}
              <div className="space-y-1">
                <div className="flex justify-between text-[9.5px] font-mono select-none">
                  <span className="text-[#555]">横向焦点位置 (Target Focus Point):</span>
                  <span className="font-extrabold text-red-500 font-mono">x_focus = {(a + (focusPercent / 100) * (b - a)).toFixed(3)}</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="0.5"
                  value={focusPercent}
                  onChange={(e) => setFocusPercent(parseFloat(e.target.value))}
                  className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer focus:outline-none accent-red-500"
                />
                <div className="flex justify-between text-[8px] text-gray-400 font-mono select-none">
                  <span>下边界 a ({a.toFixed(1)})</span>
                  <span>中点</span>
                  <span>上边界 b ({b.toFixed(1)})</span>
                </div>
              </div>
            </div>

            {/* Microscopic Math Metrics Table */}
            <div className="bg-white border border-[#E8E4E1] p-3 rounded-sm space-y-2.5 shadow-3xs flex-1 flex flex-col justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#E74C3C] block select-none">
                📊 单块微元物理参数量化 (Localized Remainder Quotient)
              </span>

              <div className="grid grid-cols-2 gap-2 text-[9.5px] font-mono">
                <div className="bg-[#FAF9F7] p-2 rounded-xs border border-[#F2EFEF]">
                  <span className="text-gray-400 block text-[8px] uppercase font-bold tracking-wide">微元区间范围</span>
                  <span className="text-[#2C3E50] font-bold block truncate">
                    [{subInfo.rxL.toFixed(3)}, {subInfo.rxR.toFixed(3)}]
                  </span>
                </div>
                <div className="bg-[#FAF9F7] p-2 rounded-xs border border-[#F2EFEF]">
                  <span className="text-gray-400 block text-[8px] uppercase font-bold tracking-wide">单微元底宽度 (Δx)</span>
                  <span className="text-indigo-600 font-bold block">
                    {((b - a)/N).toFixed(4)}
                  </span>
                </div>
                <div className="bg-[#FAF9F7] p-2 rounded-xs border border-[#F2EFEF]">
                  <span className="text-gray-400 block text-[8px] uppercase font-bold tracking-wide">矩形拟合面积</span>
                  <span className="text-emerald-600 font-bold block truncate">
                    {Math.abs(subInfo.rectHeight * ((b - a)/N)).toFixed(6)}
                  </span>
                </div>
                <div className="bg-[#FAF9F7] p-2 rounded-xs border border-[#F2EFEF]">
                  <span className="text-red-400 block text-[8px] uppercase font-bold tracking-wide">微元切割误差量 (Area)</span>
                  <span className="text-red-600 font-bold block font-mono ltr flex items-center gap-1 truncate">
                    <span>{subInfo.localErrorArea.toFixed(6)}</span>
                  </span>
                </div>
              </div>

              <div className="border-t border-[#F2EFEF] pt-2 flex items-center justify-between text-[9.5px]">
                <span className="text-gray-500 font-medium">相对单基块面积误差比:</span>
                <span className="font-extrabold font-mono text-red-500 bg-red-50 border border-red-100 px-1.5 py-0.2 rounded-xs">
                  {subInfo.localErrorRatio.toFixed(3)}%
                </span>
              </div>

              <p className="text-[8.5px] text-[#7A8A99] leading-relaxed italic border-t border-[#F5F2EA] pt-2">
                💡 <strong>微观观察提示</strong>：试着逐步<strong>增大等份数 N</strong>。你会看到单块微元的物理宽度不断缩减，高亮的<span className="text-red-500 font-bold">残余积木块</span>呈不可逆的几何倍收缩。这生动展现了积分学中，任何连续函数在细微均分下，局部“曲线弧”都被逼近为“水平线”，切割误差直接趋向于零的震撼本质！
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 积分学知识导引与实验指南 (Knowledge Guides & Experiments) */}
      <div className="mt-8 border-t border-[#E8E4E1] pt-6 space-y-8">
        <KnowledgeGuides slice="integral" />
        <IntegralCasesLibrary />
      </div>
    </div>
  );
};
