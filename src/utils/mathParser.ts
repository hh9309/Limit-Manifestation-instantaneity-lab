/**
 * A safe, robust, and self-contained mathematical expression parser & evaluator
 * using the Shunting-Yard algorithm.
 * Supports:
 * - Operators: +, -, *, /, ^
 * - Unary minus: -x, -3
 * - Constants: pi, e
 * - Functions: sin, cos, tan, abs, sqrt, exp, log, ln
 * - Variable: x
 * - Implicit multiplication: e.g., "2x", "x(x+1)", "3sin(x)"
 */

type TokenType = "NUMBER" | "VAR" | "OP" | "UNARY_OP" | "FUNC" | "LPAREN" | "RPAREN";

interface Token {
  type: TokenType;
  value: string;
}

const OPERATORS: Record<string, { precedence: number; assoc: "L" | "R" }> = {
  "+": { precedence: 2, assoc: "L" },
  "-": { precedence: 2, assoc: "L" },
  "*": { precedence: 3, assoc: "L" },
  "/": { precedence: 3, assoc: "L" },
  "^": { precedence: 4, assoc: "R" },
  "u-": { precedence: 5, assoc: "R" }, // Unary minus
};

const MATH_FUNCS = new Set(["sin", "cos", "tan", "abs", "sqrt", "exp", "log", "ln"]);
const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  PI: Math.PI,
  e: Math.E,
  E: Math.E,
};

// Tokenizer
function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const len = expr.length;

  while (i < len) {
    const char = expr[i];

    // Skip whitespace
    if (/\s/.test(char)) {
      i++;
      continue;
    }

    // Number literal (including decimals)
    if (/\d/.test(char) || (char === "." && i + 1 < len && /\d/.test(expr[i + 1]))) {
      let numStr = "";
      while (i < len && (/\d/.test(expr[i]) || expr[i] === ".")) {
        numStr += expr[i];
        i++;
      }
      tokens.push({ type: "NUMBER", value: numStr });
      continue;
    }

    // Identifiers (functions, constants, x)
    if (/[a-zA-Z]/.test(char)) {
      let ident = "";
      while (i < len && /[a-zA-Z0-9]/.test(expr[i])) {
        ident += expr[i];
        i++;
      }

      if (ident === "x" || ident === "X") {
        tokens.push({ type: "VAR", value: "x" });
      } else if (MATH_FUNCS.has(ident.toLowerCase())) {
        tokens.push({ type: "FUNC", value: ident.toLowerCase() });
      } else if (ident.toLowerCase() in CONSTANTS) {
        tokens.push({ type: "NUMBER", value: CONSTANTS[ident.toLowerCase()].toString() });
      } else {
        // Unknown identifiers treated as variable 'x' for usability
        tokens.push({ type: "VAR", value: "x" });
      }
      continue;
    }

    // Parentheses
    if (char === "(") {
      tokens.push({ type: "LPAREN", value: "(" });
      i++;
      continue;
    }
    if (char === ")") {
      tokens.push({ type: "RPAREN", value: ")" });
      i++;
      continue;
    }

    // Operators
    if (["+", "-", "*", "/", "^"].includes(char)) {
      tokens.push({ type: "OP", value: char });
      i++;
      continue;
    }

    // Ignore unsupported characters
    i++;
  }

  // Insert implicit multiplication and handle unary operators
  const processedTokens: Token[] = [];
  for (let j = 0; j < tokens.length; j++) {
    const curr = tokens[j];

    // 1. Identify Unary Minus
    if (curr.type === "OP" && curr.value === "-") {
      const prev = j > 0 ? tokens[j - 1] : null;
      const isUnary = !prev || prev.type === "LPAREN" || (prev.type === "OP" && prev.value !== "u-");
      if (isUnary) {
        processedTokens.push({ type: "UNARY_OP", value: "u-" });
        continue;
      }
    }

    // 2. Insert implicit multiplication before procesing
    // e.g. "2x" => "2 * x", "(x+1)(x+2)" => "(x+1) * (x+2)", "x sin(x)" => "x * sin(x)"
    if (j > 0) {
      const prev = processedTokens[processedTokens.length - 1];
      const prevCanMultiply = prev.type === "NUMBER" || prev.type === "VAR" || prev.type === "RPAREN";
      const currRequiresMultiply = curr.type === "VAR" || curr.type === "FUNC" || curr.type === "LPAREN" || (curr.type === "NUMBER" && prev.type !== "OP" && prev.type !== "UNARY_OP" && prev.type !== "LPAREN");

      if (prevCanMultiply && currRequiresMultiply) {
        processedTokens.push({ type: "OP", value: "*" });
      }
    }

    processedTokens.push(curr);
  }

  return processedTokens;
}

// Shunting Yard Algorithm to parse infix tokens to postfix representation (RPN)
function shuntingYard(tokens: Token[]): Token[] {
  const outputQueue: Token[] = [];
  const operatorStack: Token[] = [];

  for (const token of tokens) {
    if (token.type === "NUMBER" || token.type === "VAR") {
      outputQueue.push(token);
    } else if (token.type === "FUNC") {
      operatorStack.push(token);
    } else if (token.type === "OP" || token.type === "UNARY_OP") {
      const opName = token.value;
      const opInfo = OPERATORS[opName];

      while (operatorStack.length > 0) {
        const top = operatorStack[operatorStack.length - 1];
        if (top.type === "LPAREN") break;

        if (top.type === "FUNC") {
          outputQueue.push(operatorStack.pop()!);
          continue;
        }

        const topInfo = OPERATORS[top.value];
        if (
          (opInfo.assoc === "L" && opInfo.precedence <= topInfo.precedence) ||
          (opInfo.assoc === "R" && opInfo.precedence < topInfo.precedence)
        ) {
          outputQueue.push(operatorStack.pop()!);
        } else {
          break;
        }
      }
      operatorStack.push(token);
    } else if (token.type === "LPAREN") {
      operatorStack.push(token);
    } else if (token.type === "RPAREN") {
      let foundLparen = false;
      while (operatorStack.length > 0) {
        const top = operatorStack[operatorStack.length - 1];
        if (top.type === "LPAREN") {
          operatorStack.pop();
          foundLparen = true;
          break;
        } else {
          outputQueue.push(operatorStack.pop()!);
        }
      }
      if (operatorStack.length > 0 && operatorStack[operatorStack.length - 1].type === "FUNC") {
        outputQueue.push(operatorStack.pop()!);
      }
    }
  }

  while (operatorStack.length > 0) {
    const top = operatorStack.pop()!;
    if (top.type === "LPAREN" || top.type === "RPAREN") {
      // Mismatched parenthese
      continue;
    }
    outputQueue.push(top);
  }

  return outputQueue;
}

// Evaluator for postfix (Reverse Polish Notation)
function evaluatePostfix(rpn: Token[], x: number): number {
  const stack: number[] = [];

  for (const token of rpn) {
    if (token.type === "NUMBER") {
      stack.push(parseFloat(token.value));
    } else if (token.type === "VAR") {
      stack.push(x);
    } else if (token.type === "UNARY_OP" && token.value === "u-") {
      if (stack.length < 1) return NaN;
      const val = stack.pop()!;
      stack.push(-val);
    } else if (token.type === "OP") {
      if (stack.length < 2) return NaN;
      const b = stack.pop()!;
      const a = stack.pop()!;
      switch (token.value) {
        case "+":
          stack.push(a + b);
          break;
        case "-":
          stack.push(a - b);
          break;
        case "*":
          stack.push(a * b);
          break;
        case "/":
          stack.push(b === 0 ? NaN : a / b);
          break;
        case "^":
          // Special cube-root handling for negative bases if exponents are fractions
          if (a < 0 && Math.abs(b - 1 / 3) < 1e-4) {
            stack.push(-Math.pow(-a, 1 / 3));
          } else {
            stack.push(Math.pow(a, b));
          }
          break;
        default:
          return NaN;
      }
    } else if (token.type === "FUNC") {
      if (stack.length < 1) return NaN;
      const arg = stack.pop()!;
      switch (token.value) {
        case "sin":
          stack.push(Math.sin(arg));
          break;
        case "cos":
          stack.push(Math.cos(arg));
          break;
        case "tan":
          stack.push(Math.tan(arg));
          break;
        case "abs":
          stack.push(Math.abs(arg));
          break;
        case "sqrt":
          stack.push(arg >= 0 ? Math.sqrt(arg) : NaN);
          break;
        case "exp":
          stack.push(Math.exp(arg));
          break;
        case "log":
        case "ln":
          stack.push(arg > 0 ? Math.log(arg) : NaN);
          break;
        default:
          return NaN;
      }
    }
  }

  if (stack.length !== 1) return NaN;
  const result = stack[0];
  return isNaN(result) || !isFinite(result) ? NaN : result;
}

/**
 * Compiles a raw mathematical expression string into an executable evaluation function.
 * @param expr The expression string (e.g. "x^2 - sin(3x)")
 * @returns A safe function (x: number) => number
 */
export function compileExpression(expr: string): (x: number) => number {
  const sanitized = expr.replace(/f\(x\)\s*=\s*/g, "").trim();
  const tokens = tokenize(sanitized);
  const rpn = shuntingYard(tokens);

  return (x: number): number => {
    return evaluatePostfix(rpn, x);
  };
}

/**
 * Computes central/left/right numerical derivative values and handles singular points gracefully.
 */
export function estimateDerivative(
  evalFn: (x: number) => number,
  x: number,
  dir: "left" | "right" | "both" = "both",
  epsilon = 1e-5
): number | null {
  const yVal = evalFn(x);
  if (isNaN(yVal)) return null;

  const yLeft = evalFn(x - epsilon);
  const yRight = evalFn(x + epsilon);

  const hasLeft = !isNaN(yLeft);
  const hasRight = !isNaN(yRight);

  const dLeft = hasLeft ? (yVal - yLeft) / epsilon : null;
  const dRight = hasRight ? (yRight - yVal) / epsilon : null;

  if (dir === "left") return dLeft;
  if (dir === "right") return dRight;

  if (dLeft === null && dRight === null) return null;
  if (dLeft !== null && dRight === null) return dLeft;
  if (dLeft === null && dRight !== null) return dRight;

  // Check if they match closely (differentiable)
  // If either derivative is extremely large, it's vertical tangent (not differentiable)
  if (Math.abs(dLeft!) > 1e4 || Math.abs(dRight!) > 1e4) {
    return null;
  }

  const diff = Math.abs(dLeft! - dRight!);
  const tolerance = 0.05 + 0.05 * Math.max(Math.abs(dLeft!), Math.abs(dRight!)); // scale relative tolerance

  if (diff < tolerance) {
    return (dLeft! + dRight!) / 2;
  }

  // Not differentiable
  return null;
}
