export interface MathFunctionPreset {
  id: string;
  name: string;
  expression: string;
  latexExpression: string;
  info: string;
  defaultX0: number;
  rangeX: [number, number];
  rangeY: [number, number];
  isDifferentiableAt: (x: number) => boolean;
  leftDerivativeAt: (x: number) => number | null;
  rightDerivativeAt: (x: number) => number | null;
  eval: (x: number) => number;
}

export interface ProgressRow {
  deltaX: number;
  coordB: [number, number];
  slopeSecant: number | null;
  error: number | null;
}
