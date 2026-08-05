import React, { useRef, useEffect, useState } from "react";
import { MathFunctionPreset } from "../types";

export interface PinnedPoint {
  x: number;
  y: number;
  slope: number | null;
  leftSlope: number | null;
  rightSlope: number | null;
  isDiff: boolean;
}

interface MathCanvasProps {
  currentFn: MathFunctionPreset;
  x0: number;
  setX0: (val: number) => void;
  deltaX: number;
  setDeltaX: (val: number) => void;
  isSnapped: boolean;
  setIsSnapped: (val: boolean) => void;
}

export const MathCanvas: React.FC<MathCanvasProps> = ({
  currentFn,
  x0,
  setX0,
  deltaX,
  setDeltaX,
  isSnapped,
  setIsSnapped,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dimensions, setDimensions] = useState({ width: 500, height: 400 });
  const [isDragging, setIsDragging] = useState<"A" | "B" | "pan" | null>(null);
  const [rippleRadius, setRippleRadius] = useState<number>(0);
  const [rippleOpacity, setRippleOpacity] = useState<number>(0);
  const [pinnedPoint, setPinnedPoint] = useState<PinnedPoint | null>(null);
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const downPosRef = useRef<{ px: number; py: number } | null>(null);
  const startPanRef = useRef({ x: 0, y: 0 });
  const [animatedDeltaX, setAnimatedDeltaX] = useState<number>(deltaX);
  const trailRef = useRef<number[]>([]);
  const [x0History, setX0History] = useState<number[]>([]);
  const [isReplaying, setIsReplaying] = useState<boolean>(false);
  const [showMonitor, setShowMonitor] = useState<boolean>(true);

  // --- Slope convergence micro plot calculations ---
  const pxLeft = 50;
  const pxRight = 30;
  const pyTop = 15;
  const pyBottom = 15;
  const svgW = 500;
  const svgH = 85;
  const plotW = svgW - pxLeft - pxRight;
  const plotH = svgH - pyTop - pyBottom;

  const sampleDeltaRange = 1.2;
  const scaleX = (dx: number) => {
    return pxLeft + ((dx - (-sampleDeltaRange)) / (2 * sampleDeltaRange)) * plotW;
  };

  const currentY0 = currentFn.eval(x0);
  const activeSlope = (isSnapped || Math.abs(animatedDeltaX) < 1e-4)
    ? (currentFn.leftDerivativeAt(x0) ?? 0)
    : ((currentFn.eval(x0 + animatedDeltaX) - currentY0) / animatedDeltaX);

  const refK = isFinite(activeSlope) && !isNaN(activeSlope) ? activeSlope : 0;

  // Gather points for secant slope k(Δx) over Δx ∈ [-1.2, 1.2]
  const slopePoints: { dx: number; k: number }[] = [];
  for (let val = -sampleDeltaRange; val <= sampleDeltaRange + 1e-9; val += 0.04) {
    if (Math.abs(val) < 1e-4) continue; // skip zero
    const yVal = currentFn.eval(x0 + val);
    if (!isNaN(yVal) && isFinite(yVal) && !isNaN(currentY0) && isFinite(currentY0)) {
      const kVal = (yVal - currentY0) / val;
      if (isFinite(kVal) && !isNaN(kVal)) {
        slopePoints.push({ dx: val, k: kVal });
      }
    }
  }

  // To prevent extreme spikes (e.g. from 1/x or high powers), clamp the slopes for visual scaling helper
  const clampedSlopePoints = slopePoints.map((pt) => {
    let ck = pt.k;
    if (pt.k > refK + 10) ck = refK + 10;
    if (pt.k < refK - 10) ck = refK - 10;
    return { dx: pt.dx, k: ck };
  });

  const kValues = clampedSlopePoints.map((p) => p.k);
  let minK = refK - 4;
  let maxK = refK + 4;
  if (kValues.length > 0) {
    const actualMin = Math.min(...kValues);
    const actualMax = Math.max(...kValues);
    if (actualMax - actualMin > 1e-4) {
      minK = actualMin - 0.4;
      maxK = actualMax + 0.4;
    }
  }

  if (maxK - minK < 1) {
    const avg = (minK + maxK) / 2;
    minK = avg - 1;
    maxK = avg + 1;
  }

  const scaleY = (k: number) => {
    return pyTop + (1 - (k - minK) / (maxK - minK)) * plotH;
  };

  const leftPoints = clampedSlopePoints.filter((p) => p.dx < -0.01);
  const rightPoints = clampedSlopePoints.filter((p) => p.dx > 0.01);

  const makePathD = (pts: { dx: number; k: number }[]) => {
    if (pts.length === 0) return "";
    return pts
      .map((p, i) => {
        const sx = scaleX(p.dx);
        const sy = scaleY(p.k);
        return `${i === 0 ? "M" : "L"} ${sx.toFixed(1)} ${sy.toFixed(1)}`;
      })
      .join(" ");
  };

  const leftD = makePathD(leftPoints);
  const rightD = makePathD(rightPoints);

  const zeroY = scaleY(0);
  const hasZeroY = zeroY >= pyTop && zeroY <= pyTop + plotH;
  const zeroX = scaleX(0);

  const leftTangent = currentFn.leftDerivativeAt(x0);
  const rightTangent = currentFn.rightDerivativeAt(x0);
  const hasLeftTangent = leftTangent !== null && isFinite(leftTangent) && !isNaN(leftTangent);
  const hasRightTangent = rightTangent !== null && isFinite(rightTangent) && !isNaN(rightTangent);
  const isDifferentiable = hasLeftTangent && hasRightTangent && Math.abs(leftTangent - rightTangent) < 0.05;

  // Clear pinned annotation and instantly sync animatedDeltaX when function preset changes
  useEffect(() => {
    setPinnedPoint(null);
    setAnimatedDeltaX(deltaX);
    trailRef.current = [];
    setPanOffset({ x: 0, y: 0 });
    setX0History([]);
  }, [currentFn]);

  // Keep track of recent x0 positions to draw the exploration path
  useEffect(() => {
    if (isReplaying) return;
    setX0History((prev) => {
      if (prev.length === 0) {
        return [x0];
      }
      const last = prev[prev.length - 1];
      if (Math.abs(last - x0) < 1e-4) {
        return prev;
      }
      const updated = [...prev, x0];
      if (updated.length > 100) {
        updated.shift();
      }
      return updated;
    });
  }, [x0, isReplaying]);

  // Handle smooth animation of animatedDeltaX towards target deltaX
  useEffect(() => {
    if (isDragging === "B") {
      setAnimatedDeltaX(deltaX);
      return;
    }

    let animationId: number;
    const tick = () => {
      setAnimatedDeltaX((current) => {
        const diff = deltaX - current;
        if (Math.abs(diff) < 0.0001) {
          return deltaX;
        }
        return current + diff * 0.15; // smooth easing
      });
      animationId = requestAnimationFrame(tick);
    };

    animationId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationId);
  }, [deltaX, isDragging]);

  // Manage rolling history of intermediate positions for secant trace transitions
  useEffect(() => {
    if (isDragging === "B") {
      trailRef.current = [];
      return;
    }
    const history = [...trailRef.current];
    history.push(animatedDeltaX);
    if (history.length > 7) {
      history.shift();
    }
    trailRef.current = history;
  }, [animatedDeltaX, isDragging]);

  // Resize handler using ResizeObserver
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        // Ensure standard dimensions
        setDimensions({
          width: Math.max(width, 300),
          height: Math.max(height, 350),
        });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Animate Snapped / Limit ripples
  useEffect(() => {
    if (isSnapped) {
      setRippleRadius(10);
      setRippleOpacity(1);
    }
  }, [isSnapped]);

  useEffect(() => {
    if (rippleOpacity <= 0) return;
    const interval = requestAnimationFrame(() => {
      setRippleRadius((r) => r + 2.5);
      setRippleOpacity((o) => Math.max(0, o - 0.03));
    });
    return () => cancelAnimationFrame(interval);
  }, [rippleRadius, rippleOpacity]);

  // Coordinate Conversion Functions
  const padding = 40;
  const { rangeX, rangeY } = currentFn;
  const minX = rangeX[0] + panOffset.x;
  const maxX = rangeX[1] + panOffset.x;
  const minY = rangeY[0] + panOffset.y;
  const maxY = rangeY[1] + panOffset.y;

  const toScreenX = (x: number, w: number) => {
    return padding + ((x - minX) / (maxX - minX)) * (w - 2 * padding);
  };

  const toScreenY = (y: number, h: number) => {
    return h - (padding + ((y - minY) / (maxY - minY)) * (h - 2 * padding));
  };

  const toMathX = (px: number, w: number) => {
    const raw = minX + ((px - padding) / (w - 2 * padding)) * (maxX - minX);
    return Math.max(minX, Math.min(maxX, raw));
  };

  // Drag logic
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    downPosRef.current = { px, py };
    startPanRef.current = { ...panOffset };

    const xA = x0;
    const yA = currentFn.eval(xA);
    const pxA = toScreenX(xA, dimensions.width);
    const pyA = toScreenY(yA, dimensions.height);

    const xB = x0 + animatedDeltaX;
    const yB = currentFn.eval(xB);
    const pxB = toScreenX(xB, dimensions.width);
    const pyB = toScreenY(yB, dimensions.height);

    // Click threshold in pixels
    const distA = Math.hypot(px - pxA, py - pyA);
    const distB = Math.hypot(px - pxB, py - pyB);

    if (distB < 22) {
      setIsDragging("B");
    } else if (distA < 22) {
      setIsDragging("A");
    } else {
      setIsDragging("pan");
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDragging) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    if (isDragging === "pan") {
      if (!downPosRef.current) return;
      const dxPx = px - downPosRef.current.px;
      const dyPx = py - downPosRef.current.py;

      const rangeXSpan = currentFn.rangeX[1] - currentFn.rangeX[0];
      const rangeYSpan = currentFn.rangeY[1] - currentFn.rangeY[0];
      const wActive = dimensions.width - 2 * padding;
      const hActive = dimensions.height - 2 * padding;

      const dxMath = -(dxPx / wActive) * rangeXSpan;
      const dyMath = (dyPx / hActive) * rangeYSpan;

      setPanOffset({
        x: startPanRef.current.x + dxMath,
        y: startPanRef.current.y + dyMath,
      });
    } else {
      const mathX = toMathX(px, dimensions.width);

      if (isDragging === "A") {
        // Dragging Point A: changes standard x0
        // Clip to reasonable math bounds to avoid leaving range
        const newX0 = Math.max(minX + 0.3, Math.min(maxX - 0.3, mathX));
        setX0(Number(newX0.toFixed(4)));
      } else if (isDragging === "B") {
        // Dragging Point B: changes deltaX
        const targetDelta = mathX - x0;
        // Snapping check when deltaX is extremely small
        if (Math.abs(targetDelta) < 0.05) {
          setDeltaX(0);
          setIsSnapped(true);
        } else {
          setDeltaX(Number(targetDelta.toFixed(4)));
          setIsSnapped(false);
        }
      }
    }
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const wasDragging = isDragging;
    setIsDragging(null);
    if (!downPosRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;

    const dist = Math.hypot(px - downPosRef.current.px, py - downPosRef.current.py);

    // If mouse was released virtually in the same place as mouseDown (a clear click gesture)
    if (dist < 4 && wasDragging !== "A" && wasDragging !== "B") {
      const xA = x0;
      const yA = currentFn.eval(xA);
      const pxA = toScreenX(xA, dimensions.width);
      const pyA = toScreenY(yA, dimensions.height);

      const xB = x0 + animatedDeltaX;
      const yB = currentFn.eval(xB);
      const pxB = toScreenX(xB, dimensions.width);
      const pyB = toScreenY(yB, dimensions.height);

      const distA = Math.hypot(downPosRef.current.px - pxA, downPosRef.current.py - pyA);
      const distB = Math.hypot(downPosRef.current.px - pxB, downPosRef.current.py - pyB);

      // Only pin if user clicked outside of Point A and Point B drag handle hitboxes
      if (distA > 22 && distB > 22) {
        const boundedPx = Math.max(padding, Math.min(dimensions.width - padding, px));
        const finalX = toMathX(boundedPx, dimensions.width);
        const finalY = currentFn.eval(finalX);

        const isDiff = currentFn.isDifferentiableAt(finalX);
        const leftSlope = currentFn.leftDerivativeAt(finalX);
        const rightSlope = currentFn.rightDerivativeAt(finalX);
        const slope = (isDiff && leftSlope !== null) ? leftSlope : null;

        setPinnedPoint({
          x: finalX,
          y: finalY,
          slope,
          leftSlope,
          rightSlope,
          isDiff,
        });
      }
    }
    downPosRef.current = null;
  };

  const handleMouseLeave = () => {
    setIsDragging(null);
    downPosRef.current = null;
  };

  const handleReplay = () => {
    if (x0History.length <= 1 || isReplaying) return;
    setIsReplaying(true);
    const points = [...x0History];
    let currentIdx = 0;

    const nextFrame = () => {
      if (currentIdx >= points.length) {
        setIsReplaying(false);
        return;
      }
      setX0(points[currentIdx]);
      currentIdx++;
      setTimeout(() => {
        requestAnimationFrame(nextFrame);
      }, 40); // 25 fps smooth playback
    };

    requestAnimationFrame(nextFrame);
  };

  // Draw loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const { width, height } = dimensions;
    ctx.clearRect(0, 0, width, height);

    // Enable high-quality anti-aliasing
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // 1. Draw subtle grid lanes
    ctx.strokeStyle = "#F0EFEE";
    ctx.lineWidth = 1;
    ctx.font = "10px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, sans-serif";
    ctx.fillStyle = "#A0A0A0";

    // X-grid ticks
    const xStep = (maxX - minX) / 8;
    for (let i = 0; i <= 8; i++) {
      const gx = minX + i * xStep;
      const sx = toScreenX(gx, width);
      // Line
      ctx.beginPath();
      ctx.moveTo(sx, padding);
      ctx.lineTo(sx, height - padding);
      ctx.stroke();
      // Tick text
      ctx.fillText(gx.toFixed(1), sx - 10, height - padding + 15);
    }

    // Y-grid ticks
    const yStep = (maxY - minY) / 8;
    for (let i = 0; i <= 8; i++) {
      const gy = minY + i * yStep;
      const sy = toScreenY(gy, height);
      // Line
      ctx.beginPath();
      ctx.moveTo(padding, sy);
      ctx.lineTo(width - padding, sy);
      ctx.stroke();
      // Tick text
      ctx.fillText(gy.toFixed(1), padding - 28, sy + 4);
    }

    // 2. Draw axes
    const originX = toScreenX(0, width);
    const originY = toScreenY(0, height);

    ctx.strokeStyle = "#707070";
    ctx.lineWidth = 1.2;

    // Drawn standard horizontal axis if inside chart
    if (originY >= padding && originY <= height - padding) {
      ctx.beginPath();
      ctx.moveTo(padding, originY);
      ctx.lineTo(width - padding, originY);
      ctx.stroke();
    }
    // Vertical axis
    if (originX >= padding && originX <= width - padding) {
      ctx.beginPath();
      ctx.moveTo(originX, padding);
      ctx.lineTo(originX, height - padding);
      ctx.stroke();
    }

    // 3. Draw function curve
    ctx.beginPath();
    ctx.strokeStyle = "#1A1A1A"; // Editorial deep black
    ctx.lineWidth = 2.5;

    const samples = 220;
    let started = false;
    for (let i = 0; i <= samples; i++) {
      const mx = minX + (i / samples) * (maxX - minX);
      const my = currentFn.eval(mx);
      if (!isNaN(my) && isFinite(my)) {
        const sx = toScreenX(mx, width);
        const sy = toScreenY(my, height);
        if (sy >= padding && sy <= height - padding) {
          if (!started) {
            ctx.beginPath();
            ctx.moveTo(sx, sy);
            started = true;
          } else {
            ctx.lineTo(sx, sy);
          }
        } else {
          // If out of bounds of the viewport
          started = false;
        }
      }
    }
    ctx.stroke();

    // 4. Coordinates of point A
    const xA = x0;
    const yA = currentFn.eval(xA);
    const pxA = toScreenX(xA, width);
    const pyA = toScreenY(yA, height);

    // Coordinates of point B (smooth animated value)
    const xB = x0 + animatedDeltaX;
    const yB = currentFn.eval(xB);
    const pxB = toScreenX(xB, width);
    const pyB = toScreenY(yB, height);

    // Compute slopes
    const isSeparated = Math.abs(animatedDeltaX) > 1e-5;
    const dy = yB - yA;
    const kSecant = isSeparated ? dy / animatedDeltaX : null;

    // 5. Draw red tangent line (theoretical)
    // Draw only if differentiable, otherwise separate left right or skip
    const isDiff = currentFn.isDifferentiableAt(xA);
    // Average left and right
    const leftSlope = currentFn.leftDerivativeAt(xA);
    const rightSlope = currentFn.rightDerivativeAt(xA);
    const kTangent = (isDiff && leftSlope !== null) ? leftSlope : null;

    if (kTangent !== null) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = "rgba(231, 76, 60, 0.45)"; // Editorial red (coral)
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 2;

      // Draw tangent line segment symmetric around A
      const tangentHalfWidth = 2.0; // math coordinate delta x
      const xTanStart = xA - tangentHalfWidth;
      const yTanStart = yA - tangentHalfWidth * kTangent;
      const xTanEnd = xA + tangentHalfWidth;
      const yTanEnd = yA + tangentHalfWidth * kTangent;

      ctx.moveTo(toScreenX(xTanStart, width), toScreenY(yTanStart, height));
      ctx.lineTo(toScreenX(xTanEnd, width), toScreenY(yTanEnd, height));
      ctx.stroke();
      ctx.restore();
    }

    // 5.5. Draw glowing sweep interval highlight on the function curve itself (between A and B)
    if (isSeparated) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = "rgba(52, 152, 219, 0.22)"; // Soft blue glow sleeve
      ctx.lineWidth = 7;
      
      const startX = Math.min(xA, xB);
      const endX = Math.max(xA, xB);
      const step = (endX - startX) / 30;
      
      let startedSleeve = false;
      for (let i = 0; i <= 30; i++) {
        const mx = startX + i * step;
        const my = currentFn.eval(mx);
        if (!isNaN(my) && isFinite(my)) {
          const sx = toScreenX(mx, width);
          const sy = toScreenY(my, height);
          if (sy >= padding && sy <= height - padding) {
            if (!startedSleeve) {
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              startedSleeve = true;
            } else {
              ctx.lineTo(sx, sy);
            }
          }
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    // 5.8. Draw trailing historic intermediate secants (converging sequence effect)
    if (trailRef.current.length > 0) {
      trailRef.current.forEach((tDelta, oIdx) => {
        const isSeparatedTrail = Math.abs(tDelta) > 1e-5;
        if (isSeparatedTrail) {
          const txB = x0 + tDelta;
          const tyB = currentFn.eval(txB);
          const tkSecant = (tyB - yA) / tDelta;
          
          ctx.save();
          ctx.beginPath();
          // Let opacity scale from oldest (transparent) to newest (clearer)
          const ratio = (oIdx + 1) / trailRef.current.length;
          ctx.strokeStyle = `rgba(52, 152, 219, ${ratio * 0.18})`; // subtle visual fan
          ctx.lineWidth = 1.0;
          ctx.setLineDash([3, 5]);

          const secantHalfWidth = 2.5;
          const xSecStart = xA - secantHalfWidth;
          const ySecStart = yA - secantHalfWidth * tkSecant;
          const xSecEnd = txB + secantHalfWidth;
          const ySecEnd = tyB + secantHalfWidth * tkSecant;

          ctx.moveTo(toScreenX(xSecStart, width), toScreenY(ySecStart, height));
          ctx.lineTo(toScreenX(xSecEnd, width), toScreenY(ySecEnd, height));
          ctx.stroke();
          ctx.restore();
        }
      });
    }

    // 5.9. Draw recent x₀ exploration path (dashed trail on function curve)
    if (x0History.length > 1) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = "rgba(44, 62, 80, 0.4)"; // Faded slate-crimson
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 4]);

      let pathStarted = false;
      for (const hx of x0History) {
        const hy = currentFn.eval(hx);
        if (!isNaN(hy) && isFinite(hy)) {
          const sx = toScreenX(hx, width);
          const sy = toScreenY(hy, height);
          if (sy >= padding && sy <= height - padding) {
            if (!pathStarted) {
              ctx.moveTo(sx, sy);
              pathStarted = true;
            } else {
              ctx.lineTo(sx, sy);
            }
          } else {
            pathStarted = false;
          }
        }
      }
      ctx.stroke();

      // Individual dots representing historical x0 positions
      x0History.forEach((hx, idx) => {
        const ratio = (idx + 1) / x0History.length;
        if (Math.abs(hx - x0) < 1e-4) return; // Skip active x0 to keep overlay clean

        const hy = currentFn.eval(hx);
        if (!isNaN(hy) && isFinite(hy)) {
          const sx = toScreenX(hx, width);
          const sy = toScreenY(hy, height);
          if (sy >= padding && sy <= height - padding) {
            ctx.fillStyle = `rgba(231, 76, 60, ${ratio * 0.45})`;
            ctx.beginPath();
            ctx.arc(sx, sy, 2.5, 0, 2 * Math.PI);
            ctx.fill();
          }
        }
      });
      ctx.restore();
    }

    // 6. Draw blue secant line (empirical)
    // If deltaX contains actual separation, draw secant
    if (isSeparated && kSecant !== null) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = "rgba(52, 152, 219, 0.85)"; // Editorial sky blue (#3498DB)
      ctx.lineWidth = 2.2;

      const secantHalfWidth = 2.5;
      const xSecStart = xA - secantHalfWidth;
      const ySecStart = yA - secantHalfWidth * kSecant;
      const xSecEnd = xB + secantHalfWidth;
      const ySecEnd = yB + secantHalfWidth * kSecant;

      ctx.moveTo(toScreenX(xSecStart, width), toScreenY(ySecStart, height));
      ctx.lineTo(toScreenX(xSecEnd, width), toScreenY(ySecEnd, height));
      ctx.stroke();
      ctx.restore();
    }

    // 6.5. Draw Linearization Error Triangle (数学符号轨迹增强 - 误差三角区域)
    if (isSeparated && kTangent !== null && !isSnapped) {
      ctx.save();
      
      const v1x = pxA;
      const v1y = pyA;
      
      const v2x = pxB;
      const v2y = pyB;
      
      const tangentYAtB = yA + animatedDeltaX * kTangent;
      const v3x = pxB;
      const v3y = toScreenY(tangentYAtB, height);

      // Only draw if inside bounds of the viewport
      if (
        v1x >= padding && v1x <= width - padding &&
        v2x >= padding && v2x <= width - padding &&
        v3y >= padding && v3y <= height - padding
      ) {
        // Draw filled convergence error triangle
        ctx.beginPath();
        ctx.moveTo(v1x, v1y);
        ctx.lineTo(v3x, v3y);
        ctx.lineTo(v2x, v2y);
        ctx.closePath();
        
        // Color-shifting based on deltaX: smaller deltaX -> green/emerald (high precision), larger -> amber/crimson
        const absDx = Math.abs(animatedDeltaX);
        const intensity = Math.min(1, absDx / 1.5); // normalize
        const rColor = Math.round(46 + (231 - 46) * intensity);
        const gColor = Math.round(204 + (76 - 204) * intensity);
        const bColor = Math.round(113 + (60 - 113) * intensity);
        
        // Fill triangle with soft ambient overlay
        ctx.fillStyle = `rgba(${rColor}, ${gColor}, ${bColor}, 0.16)`;
        ctx.fill();

        // 1. Right vertical leg: solid purple vertical bracket to highlight delta coordinate error dy_error
        ctx.beginPath();
        ctx.strokeStyle = "rgba(142, 68, 173, 0.75)"; // Elegant purple
        ctx.lineWidth = 1.6;
        ctx.setLineDash([3, 3]);
        ctx.moveTo(v2x, v2y);
        ctx.lineTo(v3x, v3y);
        ctx.stroke();

        // 2. Base horizontal leg or parallel tangent projection line (faint reference)
        ctx.beginPath();
        ctx.strokeStyle = "rgba(44, 62, 80, 0.25)";
        ctx.lineWidth = 1.0;
        ctx.setLineDash([2, 4]);
        ctx.moveTo(v1x, v1y);
        ctx.lineTo(v3x, v3y);
        ctx.stroke();

        // Dynamic bracket indicator on the vertical error leg
        ctx.beginPath();
        ctx.strokeStyle = "#8E44AD";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([]);
        const tick = 3;
        ctx.moveTo(v2x - tick, v2y);
        ctx.lineTo(v2x + tick, v2y);
        ctx.moveTo(v2x - tick, v3y);
        ctx.lineTo(v2x + tick, v3y);
        ctx.stroke();

        // Calculate approximation error: | y_curve - y_tangent | at xB
        const approximationError = Math.abs(yB - tangentYAtB);
        
        // Text tag for error visualization
        ctx.fillStyle = "#8E44AD";
        ctx.font = "bold 9px 'JetBrains Mono', monospace";
        const errorText = `误差 Err: ${approximationError.toFixed(5)}`;
        const textW = ctx.measureText(errorText).width;
        
        // Clever labeling side placement depending on B's position relative to A
        const isBRightOfA = animatedDeltaX > 0;
        const tagX = v2x + (isBRightOfA ? 10 : -textW - 10);
        // Vertical centering
        const tagY = (v2y + v3y) / 2 + 3;

        // Micro scale tag background badge
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.fillRect(tagX - 3, tagY - 9, textW + 6, 12);
        ctx.strokeStyle = "rgba(142, 68, 173, 0.3)";
        ctx.lineWidth = 0.8;
        ctx.strokeRect(tagX - 3, tagY - 9, textW + 6, 12);

        // Put text label
        ctx.fillStyle = "#8E44AD";
        ctx.fillText(errorText, tagX, tagY);

        // Add dynamic text: "o(Δx)" representing the higher order infinitesimal
        ctx.fillStyle = "rgba(100, 100, 100, 0.8)";
        ctx.font = "italic 8px 'Inter', sans-serif";
        const infoText = "高阶无穷小 o(Δx)";
        const infoW = ctx.measureText(infoText).width;
        const infoX = v2x + (isBRightOfA ? 10 : -infoW - 10);
        ctx.fillText(infoText, infoX, tagY + 11);
      }
      ctx.restore();
    }

    // 7. Draw Quantum ripple wave on snap / limit state
    if (rippleOpacity > 0) {
      ctx.save();
      ctx.strokeStyle = `rgba(231, 76, 60, ${rippleOpacity})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pxA, pyA, rippleRadius, 0, 2 * Math.PI);
      ctx.stroke();

      ctx.strokeStyle = `rgba(52, 152, 219, ${rippleOpacity * 0.7})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pxA, pyA, rippleRadius * 1.5, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Visual dots representing A and B
    // Draw Point A (Crimson red evaluation coordinate)
    ctx.save();
    ctx.shadowBlur = 6;
    ctx.shadowColor = "rgba(231, 76, 60, 0.4)";
    ctx.fillStyle = "#E74C3C";
    ctx.beginPath();
    ctx.arc(pxA, pyA, 8, 0, 2 * Math.PI);
    ctx.fill();

    // Inner core
    ctx.fillStyle = "#FDFCFB";
    ctx.beginPath();
    ctx.arc(pxA, pyA, 3, 0, 2 * Math.PI);
    ctx.fill();
    ctx.restore();

    // Draw Point B (Vibrant blue slider coordinates) only if not snapped to A
    if (isSeparated) {
      ctx.save();
      ctx.shadowBlur = 6;
      ctx.shadowColor = "rgba(52, 152, 219, 0.4)";
      ctx.fillStyle = "#3498DB";
      ctx.beginPath();
      ctx.arc(pxB, pyB, 8, 0, 2 * Math.PI);
      ctx.fill();

      // Inner core
      ctx.fillStyle = "#FDFCFB";
      ctx.beginPath();
      ctx.arc(pxB, pyB, 3, 0, 2 * Math.PI);
      ctx.fill();
      ctx.restore();
    }

    // 9. Tiny slope floating indicator
    if (isSeparated && kSecant !== null) {
      ctx.fillStyle = "#2C3E50";
      ctx.font = "bold 10px ui-monospace, sans-serif";
      // Render text near point B
      const offsetDirectionX = animatedDeltaX > 0 ? 15 : -95;
      ctx.fillText(`k_割=${kSecant.toFixed(3)}`, pxB + offsetDirectionX, pyB - 12);
    }

    if (kTangent !== null) {
      ctx.fillStyle = "#2C3E50";
      ctx.font = "bold 10px ui-monospace, sans-serif";
      ctx.fillText(`k_切=${kTangent.toFixed(3)}`, pxA - 40, pyA - 20);
    } else {
      ctx.fillStyle = "#E74C3C";
      ctx.font = "bold 10px ui-monospace, sans-serif";
      ctx.fillText(`k_切=不可导`, pxA - 35, pyA - 20);
    }

    // 10. Draw pinned coordinate annotation helpers
    if (pinnedPoint !== null) {
      const pxPin = toScreenX(pinnedPoint.x, width);
      const pyPin = toScreenY(pinnedPoint.y, height);
      const originYPos = toScreenY(0, height);

      // Dash line to x-axis
      ctx.save();
      ctx.strokeStyle = "rgba(44, 62, 80, 0.45)";
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pxPin, pyPin);
      // Clip vertical line within limits
      const targetY = (originYPos >= padding && originYPos <= height - padding) ? originYPos : height - padding;
      ctx.lineTo(pxPin, targetY);
      ctx.stroke();
      ctx.restore();

      // Pinned local tangent segment
      if (pinnedPoint.slope !== null) {
        ctx.save();
        ctx.beginPath();
        ctx.strokeStyle = "rgba(44, 62, 80, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);

        const halfLength = 1.3;
        const xStart = pinnedPoint.x - halfLength;
        const yStart = pinnedPoint.y - halfLength * pinnedPoint.slope;
        const xEnd = pinnedPoint.x + halfLength;
        const yEnd = pinnedPoint.y + halfLength * pinnedPoint.slope;

        ctx.moveTo(toScreenX(xStart, width), toScreenY(yStart, height));
        ctx.lineTo(toScreenX(xEnd, width), toScreenY(yEnd, height));
        ctx.stroke();
        ctx.restore();
      }

      // Styled central pinpoint target circle
      ctx.save();
      ctx.shadowBlur = 4;
      ctx.shadowColor = "rgba(44, 62, 80, 0.35)";
      ctx.fillStyle = "#2C3E50";
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pxPin, pyPin, 6, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }, [dimensions, currentFn, x0, animatedDeltaX, isSnapped, rippleRadius, rippleOpacity, pinnedPoint, panOffset, x0History]);

  return (
    <div className="relative w-full h-full bg-white rounded-sm border border-[#E8E4E1] flex flex-col p-5">
      {/* Canvas Header */}
      <div className="flex items-center justify-between mb-3 border-b border-[#F2EFEF] pb-2">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-[#3498DB]" />
          <span className="text-xs uppercase tracking-wider font-bold text-[#2C3E50]">互动探索画布 (Interactive Canvas)</span>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowMonitor(!showMonitor)}
            className="text-[9px] font-bold uppercase tracking-wider text-[#2C3E50] hover:text-[#1A1A1A] border border-[#E8E4E1] px-2.5 py-1 rounded-xs bg-[#F9F8F7] cursor-pointer transition-all flex items-center gap-1 active:scale-95 shadow-3xs"
            title="展开或折叠上方数值导数收敛趋势盘"
          >
            <span>{showMonitor ? "📉 隐藏收敛趋势盘" : "📊 展开收敛趋势盘"}</span>
          </button>
          <div className="flex space-x-3 text-[10px] uppercase font-bold text-[#A0A0A0] tracking-wider hidden sm:flex">
            <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-[#E74C3C] mr-1" /> 点 A (x₀)</span>
            <span className="flex items-center"><span className="w-2 h-2 rounded-full bg-[#3498DB] mr-1" /> 点 B (Δx)</span>
          </div>
        </div>
      </div>

      {/* Dynamic Secant-to-Tangent Convergence Line Chart */}
      {showMonitor && (
        <div className="mb-4 bg-[#FDFCFB] border border-[#E8E4E1] rounded-sm p-3 relative flex flex-col transition-all">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[10px] font-bold text-[#1A1A1A] uppercase tracking-wider flex items-center gap-1.5 select-none">
              <span className="text-[#3498DB]">📈</span> 割线斜率 $k$ 随 $\Delta x$ 的收敛轨迹 (Limit Waveform)
            </span>
            <span className="text-[9px] text-[#707070] font-mono select-none">
              横轴: $\Delta x \in [{-1.2}, {1.2}]$ | 纵轴: 斜率 $k$
            </span>
          </div>

          <div className="relative w-full h-[90px] bg-[#FDFCFB] border border-[#E8E4E1]/85 rounded-xs overflow-hidden select-none">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-full">
              {/* Grid Lines */}
              <line x1={pxLeft} y1={pyTop} x2={svgW - pxRight} y2={pyTop} stroke="#F2EFEF" strokeWidth="1" strokeDasharray="2,2" />
              <line x1={pxLeft} y1={pyTop + plotH / 2} x2={svgW - pxRight} y2={pyTop + plotH / 2} stroke="#F2EFEF" strokeWidth="1" strokeDasharray="2,2" />
              <line x1={pxLeft} y1={pyTop + plotH} x2={svgW - pxRight} y2={pyTop + plotH} stroke="#F2EFEF" strokeWidth="1" strokeDasharray="2,2" />
              
              {/* Zero Y axis line if present */}
              {hasZeroY && (
                <line x1={pxLeft} y1={zeroY} x2={svgW - pxRight} y2={zeroY} stroke="rgba(44, 62, 80, 0.08)" strokeWidth="1" />
              )}

              {/* Zero X limit axis (Δx = 0 line) */}
              <line x1={zeroX} y1={pyTop - 5} x2={zeroX} y2={pyTop + plotH + 5} stroke="rgba(44, 62, 80, 0.25)" strokeWidth="1.2" strokeDasharray="3,3" />

              {/* Tangent Target Line(s) */}
              {isDifferentiable && hasLeftTangent ? (
                // Differentiable tangent limit marker straight line
                <>
                  <line 
                    x1={pxLeft} 
                    y1={scaleY(leftTangent!)} 
                    x2={svgW - pxRight} 
                    y2={scaleY(leftTangent!)} 
                    stroke="rgba(46, 204, 113, 0.55)" 
                    strokeWidth="1.5" 
                    strokeDasharray="4,4" 
                  />
                  <text x={svgW - pxRight - 110} y={scaleY(leftTangent!) - 4} fill="#27AE60" className="font-sans text-[8px] font-bold">
                    导数极限 limit k = {leftTangent!.toFixed(3)}
                  </text>
                </>
              ) : (
                // Non-differentiable separate left / right limit expectations
                <>
                  {hasLeftTangent && (
                    <line 
                      x1={pxLeft} 
                      y1={scaleY(leftTangent!)} 
                      x2={zeroX} 
                      y2={scaleY(leftTangent!)} 
                      stroke="rgba(231, 76, 60, 0.45)" 
                      strokeWidth="1.5" 
                      strokeDasharray="4,4" 
                    />
                  )}
                  {hasRightTangent && (
                    <line 
                      x1={zeroX} 
                      y1={scaleY(rightTangent!)} 
                      x2={svgW - pxRight} 
                      y2={scaleY(rightTangent!)} 
                      stroke="rgba(231, 76, 60, 0.45)" 
                      strokeWidth="1.5" 
                      strokeDasharray="4,4" 
                    />
                  )}
                  <text x={pxLeft + 10} y={pyTop + 10} fill="#E74C3C" className="font-sans text-[8px] font-bold">
                    ⚠️ 左右导数不吻合
                  </text>
                </>
              )}

              {/* Left Branch Curve (Δx < 0) */}
              {leftD && (
                <path d={leftD} fill="none" stroke="#2C3E50" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
              )}
              {/* Right Branch Curve (Δx > 0) */}
              {rightD && (
                <path d={rightD} fill="none" stroke="#2C3E50" strokeWidth="2" strokeLinecap="round" opacity="0.8" />
              )}

              {/* Undefined limit hole indicator at Δx = 0 */}
              {isDifferentiable && hasLeftTangent ? (
                <circle cx={zeroX} cy={scaleY(leftTangent!)} r="3" fill="#FFFFFF" stroke="#2C3E50" strokeWidth="1.5" />
              ) : (
                <>
                  {hasLeftTangent && <circle cx={zeroX} cy={scaleY(leftTangent!)} r="2.5" fill="#FFFFFF" stroke="#E74C3C" strokeWidth="1.5" />}
                  {hasRightTangent && <circle cx={zeroX} cy={scaleY(rightTangent!)} r="2.5" fill="#FFFFFF" stroke="#E74C3C" strokeWidth="1.5" />}
                </>
              )}

              {/* Ticks & Labels */}
              <text x={pxLeft - 8} y={pyTop + 3} textAnchor="end" fill="#95A5A6" className="font-mono text-[8px]">{maxK.toFixed(2)}</text>
              <text x={pxLeft - 8} y={pyTop + plotH + 3} textAnchor="end" fill="#95A5A6" className="font-mono text-[8px]">{minK.toFixed(2)}</text>
              <text x={zeroX} y={pyTop + plotH + 11} textAnchor="middle" fill="#7F8C8D" className="font-sans text-[8px] font-bold">Δx = 0</text>
              <text x={pxLeft} y={pyTop + plotH + 11} textAnchor="middle" fill="#BDC3C7" className="font-mono text-[7.5px]">-1.2</text>
              <text x={svgW - pxRight} y={pyTop + plotH + 11} textAnchor="middle" fill="#BDC3C7" className="font-mono text-[7.5px]">+1.2</text>

              {/* Active dot representing current Δx */}
              {!isSnapped && isFinite(activeSlope) && !isNaN(activeSlope) && (
                (() => {
                  const sPtX = scaleX(animatedDeltaX);
                  const sPtY = scaleY(activeSlope);
                  const isPtValid = sPtY >= pyTop - 5 && sPtY <= pyTop + plotH + 5;
                  
                  if (!isPtValid) return null;
                  return (
                    <g>
                      {/* Projection lines to axes */}
                      <line x1={sPtX} y1={sPtY} x2={sPtX} y2={pyTop + plotH} stroke="rgba(52, 152, 219, 0.4)" strokeWidth="1" strokeDasharray="2,2" />
                      <line x1={sPtX} y1={sPtY} x2={zeroX} y2={sPtY} stroke="rgba(52, 152, 219, 0.4)" strokeWidth="1" strokeDasharray="2,2" />

                      {/* Halo */}
                      <circle cx={sPtX} cy={sPtY} r="7" fill="rgba(52, 152, 219, 0.22)" className="animate-pulse" />
                      {/* Center Point */}
                      <circle cx={sPtX} cy={sPtY} r="3.5" fill="#3498DB" stroke="#FFFFFF" strokeWidth="1" />
                      
                      {/* Value Tag overlay */}
                      <rect x={sPtX > svgW * 0.5 ? sPtX - 65 : sPtX + 8} y={sPtY - 8} width="58" height="15" rx="2" fill="rgba(44, 62, 80, 0.9)" />
                      <text x={sPtX > svgW * 0.5 ? sPtX - 36 : sPtX + 37} y={sPtY + 2} textAnchor="middle" fill="#FFFFFF" className="font-mono text-[8px] font-bold">
                        k={activeSlope.toFixed(3)}
                      </text>
                    </g>
                  );
                })()
              )}
            </svg>
          </div>

          <div className="mt-1.5 text-[9px] leading-relaxed text-[#707070] flex flex-wrap justify-between items-center gap-2 select-none">
            <span>
              💡 核心机理：随着 <span className="font-bold text-[#3498DB]">蓝色圆点 $\Delta x$ 逼近 $0$</span>，割线斜率 $k$ 的动态曲线将滑移逼近真实的<strong>导数极限 target</strong>。
            </span>
            <span>
              当前割线斜率: <strong className="text-[#3498DB] font-mono">{isSnapped ? "—" : activeSlope.toFixed(4)}</strong>
            </span>
          </div>
        </div>
      )}

      {/* Main Canvas Area */}
      <div id="canvas-container" ref={containerRef} className="relative flex-1 w-full bg-[#F9F8F7] rounded-sm overflow-hidden border border-[#E8E4E1]">
        <canvas
          id="math-plot-canvas"
          ref={canvasRef}
          width={dimensions.width}
          height={dimensions.height}
          className={`absolute inset-0 touch-none ${
            isDragging === "pan" 
              ? "cursor-grabbing" 
              : isDragging === "A" || isDragging === "B" 
              ? "cursor-grabbing" 
              : "cursor-grab"
          }`}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
        />

        {/* Floating Trajectory Playback and Clear Panel */}
        {x0History.length > 1 && (
          <div className="absolute top-4 right-4 flex bg-white/90 backdrop-blur-xs border border-[#E8E4E1] p-1.5 rounded-sm shadow-xs z-10 space-x-1.5 items-center animate-fade-in">
            <span className="text-[9px] font-bold text-[#2C3E50] uppercase tracking-wider px-1 border-r border-[#E8E4E1] hidden sm:inline select-none">
              👣 痕迹: {x0History.length}点
            </span>
            <button
              onClick={handleReplay}
              disabled={isReplaying}
              className={`px-2 py-1 select-none text-[9px] font-bold tracking-wider uppercase rounded-xs transition-colors flex items-center gap-1 cursor-pointer hover:shadow-3xs active:scale-95 ${
                isReplaying
                  ? "bg-amber-100 hover:bg-amber-100 border border-amber-200 text-amber-700 animate-pulse"
                  : "bg-[#2C3E50] hover:bg-[#1A1A1A] text-white border border-[#2C3E50]/80"
              }`}
              title="以动画形式，回放您近期在自变量x0上的探索与平移轨迹"
            >
              <span>{isReplaying ? "⏳ 回放中" : "▶️ 轨迹回放"}</span>
            </button>
            <button
              onClick={() => setX0History([x0])}
              disabled={isReplaying}
              className="bg-white hover:bg-red-50 text-[#E74C3C] hover:text-[#C0392B] border border-red-200 hover:border-red-300 px-2.5 py-1 select-none text-[9px] font-bold tracking-wider uppercase rounded-xs transition-colors flex items-center gap-1 cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
              title="清除所有探索轨迹点"
            >
              <span>🗑️ 清除</span>
            </button>
          </div>
        )}
        
        {/* Help tooltip labels overlay */}
        <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur-xs text-[10px] text-[#2C3E50] border border-[#E8E4E1] p-3 rounded-sm leading-relaxed pointer-events-none select-none max-w-xs shadow-xs z-10">
          <span className="font-bold text-[#1A1A1A] uppercase tracking-wider">[ 💡 指尖交互指南 ]</span><br />
          • 对空白区域 <span className="font-bold text-[#2C3E50]">按住拖拽</span>：平移滚动视口以探索远端曲线<br />
          • 拖拽红色 <span className="text-[#E74C3C] font-bold">点 A</span>：改变研究切点位置 $x_0$<br />
          • 拖拽蓝色 <span className="text-[#3498DB] font-bold">点 B</span>：贴近 A 观察数值极限变化<br />
          • <span className="font-bold text-[#2C3E50]">点击空白处</span>：固定该位置的辅助标注及切线解析。
        </div>

        {/* Floating Reset Viewport button */}
        {(panOffset.x !== 0 || panOffset.y !== 0) && (
          <button
            onClick={() => setPanOffset({ x: 0, y: 0 })}
            className="absolute bottom-4 right-4 bg-[#2C3E50] hover:bg-[#1A1A1A] text-white border border-[#2C3E50] px-3 py-1.5 rounded-sm text-[10px] font-bold tracking-wider uppercase shadow-md flex items-center gap-1.5 transition-all cursor-pointer z-10 active:scale-95"
            title="恢复默认坐标视口位置"
          >
            <span>🔄</span>
            <span>重置视角 (Reset)</span>
          </button>
        )}

        {/* Quantum Ripple Overlay Notice */}
        {isSnapped && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-white border border-[#E74C3C] text-[#E74C3C] px-5 py-2 rounded-sm text-xs font-bold tracking-wider uppercase shadow-sm animate-bounce flex items-center space-x-2">
            <span>🔮</span>
            <span>量子跃迁：割线与切线完美重合！</span>
          </div>
        )}

        {/* Float Pinned Annotation Card */}
        {pinnedPoint && (() => {
          const pxPin = toScreenX(pinnedPoint.x, dimensions.width);
          const pyPin = toScreenY(pinnedPoint.y, dimensions.height);
          
          const isRightHalf = pxPin > dimensions.width * 0.6;
          const isTopHalf = pyPin < dimensions.height * 0.4;
          
          const cardStyle: React.CSSProperties = {
            position: "absolute",
            left: isRightHalf ? `${pxPin - 215}px` : `${pxPin + 15}px`,
            top: isTopHalf ? `${pyPin + 15}px` : `${pyPin - 120}px`,
            width: "200px",
            zIndex: 20,
          };
          
          return (
            <div 
              style={cardStyle}
              className="bg-white/95 border border-[#E8E4E1] shadow-md p-3.5 rounded-sm font-sans text-[11px] text-[#2C3E50] leading-snug animate-fade-in backdrop-blur-xs select-text"
            >
              <div className="flex justify-between items-start border-b border-[#E8E4E1] pb-1.5 mb-1.5">
                <span className="font-bold text-[#1A1A1A] font-serif italic uppercase tracking-wider">🎯 辅助标注点 (Pinned Trace)</span>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setPinnedPoint(null);
                  }}
                  className="text-slate-400 hover:text-slate-900 font-bold text-xs px-1 cursor-pointer transition-colors"
                  title="清除此标注"
                >
                  ×
                </button>
              </div>
              <div className="space-y-1 font-mono text-[10px]">
                <div className="flex justify-between">
                  <span className="text-[#A0A0A0]">横坐标 x:</span>
                  <span className="font-bold text-[#1A1A1A]">{pinnedPoint.x.toFixed(4)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#A0A0A0]">函数值 f(x):</span>
                  <span className="font-bold text-[#1A1A1A]">{pinnedPoint.y.toFixed(4)}</span>
                </div>
                <div className="flex justify-between border-t border-dashed border-[#E8E4E1] pt-1 mt-1">
                  <span className="text-[#A0A0A0]">是否可导:</span>
                  <span className={`font-bold ${pinnedPoint.isDiff ? "text-emerald-600" : "text-[#E74C3C]"}`}>
                    {pinnedPoint.isDiff ? "是可导" : "不可导"}
                  </span>
                </div>
                
                {pinnedPoint.isDiff ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-[#A0A0A0]">导数 f'(x):</span>
                      <span className="font-bold text-[#2C3E50]">{pinnedPoint.slope !== null ? pinnedPoint.slope.toFixed(4) : "—"}</span>
                    </div>
                    <div className="border-t border-dashed border-[#E8E4E1] pt-1 mt-1 font-serif text-[9px] italic text-[#707070] leading-normal">
                      局部切线近似方程:<br/>
                      <span className="font-mono not-italic text-[#2C3E50] text-[10px] font-bold block mt-0.5">
                        y = {pinnedPoint.slope !== null ? `${pinnedPoint.slope.toFixed(3)}x + ${(pinnedPoint.y - pinnedPoint.slope * pinnedPoint.x).toFixed(3)}` : "—"}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="space-y-0.5 text-[9px] font-mono border-t border-dashed border-[#E8E4E1] pt-1 mt-1 text-[#E74C3C]">
                    <div className="flex justify-between">
                      <span>左导数:</span>
                      <span className="font-bold">{pinnedPoint.leftSlope !== null ? pinnedPoint.leftSlope.toFixed(3) : "不存在"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>右导数:</span>
                      <span className="font-bold">{pinnedPoint.rightSlope !== null ? pinnedPoint.rightSlope.toFixed(3) : "不存在"}</span>
                    </div>
                    <p className="text-[8px] leading-normal opacity-85 mt-1 italic font-serif">
                      * 尖点处或奇异点左右极限导数不吻合，几何切线极限发散。
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
