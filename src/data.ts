import { MathFunctionPreset } from "./types";

export const FUNCTIONS_PRESETS: MathFunctionPreset[] = [
  {
    id: "cubic",
    name: "经典高次曲线 (Cubic S-Curve)",
    expression: "f(x) = x³ - 3x",
    latexExpression: "f(x) = x^3 - 3x",
    info: "经典的三次多项式。在整个实数域上处处连续且可导。在局部放大时，可以看到‘以直代曲’的经典展示——任何光滑曲线在极度放大下都会趋向于一条直线。",
    defaultX0: 1.2,
    rangeX: [-3.0, 3.0],
    rangeY: [-4.0, 4.0],
    isDifferentiableAt: () => true,
    leftDerivativeAt: (x) => 3 * x * x - 3,
    rightDerivativeAt: (x) => 3 * x * x - 3,
    eval: (x) => x * x * x - 3 * x,
  },
  {
    id: "abs",
    name: "尖点非光滑曲线 (Absolute Value)",
    expression: "f(x) = |x|",
    latexExpression: "f(x) = |x|",
    info: "绝对值函数在 x = 0 处有一个完美的‘V’型折角（尖点）。此处虽然连续，但左侧割线斜率始终为 -1，右侧割线斜率始终为 +1。由于左极限不等于右极限，此处在数学上不可导！",
    defaultX0: 0.0,
    rangeX: [-2.0, 2.0],
    rangeY: [-0.5, 2.5],
    isDifferentiableAt: (x) => Math.abs(x) > 0.0001,
    leftDerivativeAt: (x) => {
      if (Math.abs(x) < 0.0001) return -1;
      return x > 0 ? 1 : -1;
    },
    rightDerivativeAt: (x) => {
      if (Math.abs(x) < 0.0001) return 1;
      return x > 0 ? 1 : -1;
    },
    eval: (x) => Math.abs(x),
  },
  {
    id: "vertical_tangent",
    name: "垂直切线曲线 (Cube Root / Vertical Tangent)",
    expression: "f(x) = x^(1/3)",
    latexExpression: "f(x) = \\sqrt[3]{x}",
    info: "立方根函数在 x = 0 处是连续的，但是随着 Δx 趋于 0，两侧的割线斜率都趋向于 +∞。在 x = 0 处的切线变成了一条垂直的竖线。因为斜率趋于无穷大，因而此处不可导，这不仅在眼底形成了震撼，而且是极佳的极限反例！",
    defaultX0: 0.0,
    rangeX: [-2.0, 2.0],
    rangeY: [-2.0, 2.0],
    isDifferentiableAt: (x) => Math.abs(x) > 0.0001,
    leftDerivativeAt: (x) => {
      if (Math.abs(x) < 0.0001) return null; // Infinite
      return (1 / 3) * Math.pow(Math.abs(x), -2 / 3);
    },
    rightDerivativeAt: (x) => {
      if (Math.abs(x) < 0.0001) return null; // Infinite
      return (1 / 3) * Math.pow(Math.abs(x), -2 / 3);
    },
    eval: (x) => {
      if (x === 0) return 0;
      return x > 0 ? Math.pow(x, 1 / 3) : -Math.pow(-x, 1 / 3);
    },
  },
  {
    id: "sin_wave",
    name: "经典正弦波 (Sine Curve)",
    expression: "f(x) = sin(x)",
    latexExpression: "f(x) = \\sin(x)",
    info: "周期正弦函数。处处光滑，连续且可导。在任何 x₀ 位置都能完美契合微积分切线逼近，是观察割线旋转移近的极佳载体。",
    defaultX0: 1.0,
    rangeX: [-4.0, 4.0],
    rangeY: [-2.0, 2.0],
    isDifferentiableAt: () => true,
    leftDerivativeAt: (x) => Math.cos(x),
    rightDerivativeAt: (x) => Math.cos(x),
    eval: (x) => Math.sin(x),
  },
  {
    id: "sin_one_over_x",
    name: "极度震荡拓扑波 (Infinite Oscillation)",
    expression: "f(x) = sin(1/x)",
    latexExpression: "f(x) = \\sin(1/x)",
    info: "微积分学中最著名的怪异函数之一。在 x = 0 附近，函数经历无限次的周期震荡。不仅切线斜率疯狂胡乱跃升、不存在极限，连函数极限在 x=0 处都不存在。此处的微观放大镜将揭示疯狂上下跳跃的极限黑洞！",
    defaultX0: 0.15,
    rangeX: [-0.6, 0.6],
    rangeY: [-1.5, 1.5],
    isDifferentiableAt: (x) => Math.abs(x) > 0.001,
    leftDerivativeAt: (x) => {
      if (Math.abs(x) < 0.001) return null;
      return -Math.cos(1 / x) / (x * x);
    },
    rightDerivativeAt: (x) => {
      if (Math.abs(x) < 0.001) return null;
      return -Math.cos(1 / x) / (x * x);
    },
    eval: (x) => {
      if (Math.abs(x) < 1e-9) return 0;
      return Math.sin(1 / x);
    },
  },
  {
    id: "weierstrass",
    name: "魏尔斯特拉斯混沌曲线 (Weierstrass)",
    expression: "f(x) = Σ (0.5)^n cos(3^n π x)",
    latexExpression: "f(x) = \\sum_{n=0}^{5} 0.5^n \\cos(3^n \\pi x)",
    info: "魏尔斯特拉斯函数是微积分历史上的经典‘怪物’（病态函数）。它处处连续但处处不可导。无论你如何拖动 Δx 趋于 0，左右割线斜率都在无限发散、乱颤，无法逼近任何确定切线。在微观数字放大镜下，它呈现无穷分形锯齿性质，推翻了‘局部线性化（以直代曲）’的直觉！",
    defaultX0: 0.1,
    rangeX: [-2.0, 2.0],
    rangeY: [-1.2, 2.5],
    isDifferentiableAt: () => false,
    leftDerivativeAt: () => null,
    rightDerivativeAt: () => null,
    eval: (x) => {
      let sum = 0;
      for (let n = 0; n < 6; n++) {
        sum += Math.pow(0.5, n) * Math.cos(Math.pow(3, n) * Math.PI * x);
      }
      return sum;
    }
  }
];
