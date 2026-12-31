/**
 * Safe recursive-descent scientific expression parser.
 * ZERO eval() or new Function().
 */

import { cleanFloatingPoint } from '../basic/expressionParser';

export type AngleMode = 'DEG' | 'RAD' | 'GRAD';

export type SciResult =
  | { ok: true; value: number }
  | { ok: false; error: string };

type TokenType =
  | 'NUMBER'
  | 'IDENT'
  | 'OP'
  | 'LPAREN'
  | 'RPAREN'
  | 'FACTORIAL'
  | 'PERCENT';

interface Token {
  type: TokenType;
  value: string;
}

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'log',
  'ln',
  'sqrt',
  'cbrt',
  'abs',
  'exp',
]);

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
};

function toRadians(value: number, mode: AngleMode): number {
  if (mode === 'DEG') return (value * Math.PI) / 180;
  if (mode === 'GRAD') return (value * Math.PI) / 200;
  return value;
}

function fromRadians(value: number, mode: AngleMode): number {
  if (mode === 'DEG') return (value * 180) / Math.PI;
  if (mode === 'GRAD') return (value * 200) / Math.PI;
  return value;
}

export function factorial(n: number): SciResult {
  if (!Number.isInteger(n) || n < 0) {
    return { ok: false, error: 'Factorial requires a non-negative integer' };
  }
  if (n > 170) {
    return { ok: false, error: 'Factorial overflow (max 170!)' };
  }
  let acc = 1;
  for (let i = 2; i <= n; i += 1) acc *= i;
  return { ok: true, value: acc };
}

function normalizeSci(raw: string): string {
  return raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√/g, 'sqrt')
    .replace(/∛/g, 'cbrt')
    .replace(/,/g, '')
    .replace(/sin⁻¹|arcsin/g, 'asin')
    .replace(/cos⁻¹|arccos/g, 'acos')
    .replace(/tan⁻¹|arctan/g, 'atan')
    .trim();
}

function tokenizeSci(input: string): { ok: true; tokens: Token[] } | { ok: false; error: string } {
  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let hasDot = false;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') {
          if (hasDot) return { ok: false, error: 'Invalid number format' };
          hasDot = true;
        }
        numStr += input[i];
        i += 1;
      }
      if (numStr === '.') return { ok: false, error: 'Invalid decimal point' };

      // Scientific notation like 1.5e-4 or 2E6
      if (i < input.length && (input[i] === 'e' || input[i] === 'E')) {
        let next = i + 1;
        let expStr = input[i];
        if (next < input.length && (input[next] === '+' || input[next] === '-')) {
          expStr += input[next];
          next += 1;
        }
        let digits = '';
        while (next < input.length && /[0-9]/.test(input[next])) {
          digits += input[next];
          next += 1;
        }
        if (digits.length > 0) {
          numStr += expStr + digits;
          i = next;
        }
      }

      tokens.push({ type: 'NUMBER', value: numStr });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z]/.test(input[i])) {
        ident += input[i];
        i += 1;
      }
      const lower = ident.toLowerCase();
      if (!FUNCTIONS.has(lower) && !(lower in CONSTANTS)) {
        return { ok: false, error: `Unknown identifier: "${ident}"` };
      }
      tokens.push({ type: 'IDENT', value: lower });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'OP', value: ch });
      i += 1;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'LPAREN', value: '(' });
      i += 1;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'RPAREN', value: ')' });
      i += 1;
      continue;
    }
    if (ch === '!') {
      tokens.push({ type: 'FACTORIAL', value: '!' });
      i += 1;
      continue;
    }
    if (ch === '%') {
      tokens.push({ type: 'PERCENT', value: '%' });
      i += 1;
      continue;
    }

    return { ok: false, error: `Unsupported symbol: "${ch}"` };
  }

  return { ok: true, tokens };
}

function insertImplicitMul(tokens: Token[]): Token[] {
  const out: Token[] = [];
  for (const curr of tokens) {
    const prev = out[out.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === 'NUMBER' ||
        prev.type === 'RPAREN' ||
        prev.type === 'FACTORIAL' ||
        prev.type === 'PERCENT' ||
        (prev.type === 'IDENT' && prev.value in CONSTANTS);
      const currStartsValue =
        curr.type === 'LPAREN' ||
        curr.type === 'IDENT' ||
        (curr.type === 'NUMBER' && prev.type !== 'NUMBER');
      if (prevEndsValue && currStartsValue) {
        out.push({ type: 'OP', value: '*' });
      }
    }
    out.push(curr);
  }
  return out;
}

class SciParser {
  private readonly tokens: Token[];
  private readonly mode: AngleMode;
  private pos = 0;

  constructor(tokens: Token[], mode: AngleMode) {
    this.tokens = tokens;
    this.mode = mode;
  }

  parse(): SciResult {
    try {
      const value = this.parseAddSub();
      if (this.pos < this.tokens.length) {
        return { ok: false, error: 'Unexpected trailing input' };
      }
      if (!Number.isFinite(value)) {
        return { ok: false, error: 'Result is undefined or out of range' };
      }
      // Clean trig zeros like sin(180°) = 1.22e-16 -> 0
      const cleaned = Math.abs(value) < 1e-12 ? 0 : cleanFloatingPoint(value);
      return { ok: true, value: cleaned };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Invalid expression' };
    }
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    const tok = this.tokens[this.pos];
    if (!tok) throw new Error('Incomplete expression');
    this.pos += 1;
    return tok;
  }

  private parseAddSub(): number {
    let left = this.parseMulDiv();
    while (true) {
      const next = this.peek();
      if (!next || next.type !== 'OP' || (next.value !== '+' && next.value !== '-')) break;
      const op = this.consume().value;
      const right = this.parseMulDiv();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  private parseMulDiv(): number {
    let left = this.parseUnary();
    while (true) {
      const next = this.peek();
      if (!next || next.type !== 'OP' || (next.value !== '*' && next.value !== '/')) break;
      const op = this.consume().value;
      const right = this.parseUnary();
      if (op === '/') {
        if (right === 0) throw new Error('Cannot divide by zero');
        left /= right;
      } else {
        left *= right;
      }
    }
    return left;
  }

  private parseUnary(): number {
    const next = this.peek();
    if (next && next.type === 'OP' && (next.value === '+' || next.value === '-')) {
      const op = this.consume().value;
      const val = this.parseUnary();
      return op === '-' ? -val : val;
    }
    return this.parsePower();
  }

  // Right-associative power: 2^3^2 = 2^(3^2) = 512
  private parsePower(): number {
    const base = this.parsePostfix();
    const next = this.peek();
    if (next && next.type === 'OP' && next.value === '^') {
      this.consume();
      const exponent = this.parseUnary();
      const res = Math.pow(base, exponent);
      if (!Number.isFinite(res)) throw new Error('Math error: invalid power result');
      return res;
    }
    return base;
  }

  private parsePostfix(): number {
    let value = this.parsePrimary();
    while (true) {
      const next = this.peek();
      if (next?.type === 'FACTORIAL') {
        this.consume();
        const res = factorial(value);
        if (!res.ok) throw new Error(res.error);
        value = res.value;
      } else if (next?.type === 'PERCENT') {
        this.consume();
        value /= 100;
      } else {
        break;
      }
    }
    return value;
  }

  private applyFunction(fn: string, arg: number): number {
    switch (fn) {
      case 'sin':
        return Math.sin(toRadians(arg, this.mode));
      case 'cos':
        return Math.cos(toRadians(arg, this.mode));
      case 'tan': {
        const rad = toRadians(arg, this.mode);
        if (Math.abs(Math.cos(rad)) < 1e-12) {
          throw new Error('Tangent is undefined at this angle');
        }
        return Math.tan(rad);
      }
      case 'asin':
        if (arg < -1 || arg > 1) throw new Error('asin input must be between -1 and 1');
        return fromRadians(Math.asin(arg), this.mode);
      case 'acos':
        if (arg < -1 || arg > 1) throw new Error('acos input must be between -1 and 1');
        return fromRadians(Math.acos(arg), this.mode);
      case 'atan':
        return fromRadians(Math.atan(arg), this.mode);
      case 'log':
        if (arg <= 0) throw new Error('log input must be greater than 0');
        return Math.log10(arg);
      case 'ln':
        if (arg <= 0) throw new Error('ln input must be greater than 0');
        return Math.log(arg);
      case 'sqrt':
        if (arg < 0) throw new Error('Square root of negative number is undefined');
        return Math.sqrt(arg);
      case 'cbrt':
        return Math.cbrt(arg);
      case 'abs':
        return Math.abs(arg);
      case 'exp':
        return Math.exp(arg);
      default:
        throw new Error(`Unsupported function: ${fn}`);
    }
  }

  private parsePrimary(): number {
    const tok = this.peek();
    if (!tok) throw new Error('Incomplete expression');

    if (tok.type === 'NUMBER') {
      this.consume();
      const val = Number(tok.value);
      if (Number.isNaN(val)) throw new Error('Invalid number');
      return val;
    }

    if (tok.type === 'IDENT') {
      this.consume();
      if (tok.value in CONSTANTS) {
        return CONSTANTS[tok.value];
      }
      if (FUNCTIONS.has(tok.value)) {
        const open = this.peek();
        if (open?.type === 'LPAREN') {
          this.consume();
          const arg = this.parseAddSub();
          if (this.peek()?.type !== 'RPAREN') {
            throw new Error(`Missing ")" after ${tok.value}(`);
          }
          this.consume();
          return this.applyFunction(tok.value, arg);
        }
        const arg = this.parseUnary();
        return this.applyFunction(tok.value, arg);
      }
    }

    if (tok.type === 'LPAREN') {
      this.consume();
      const val = this.parseAddSub();
      if (this.peek()?.type !== 'RPAREN') {
        throw new Error('Missing closing parenthesis');
      }
      this.consume();
      return val;
    }

    throw new Error('Invalid expression syntax');
  }
}

export function evaluateScientific(raw: string, mode: AngleMode = 'DEG'): SciResult {
  const normalized = normalizeSci(raw);
  if (!normalized) return { ok: false, error: 'Empty expression' };
  if (normalized.length > 260) return { ok: false, error: 'Expression is too long' };

  const tok = tokenizeSci(normalized);
  if (!tok.ok) return tok;
  if (tok.tokens.length === 0) return { ok: false, error: 'Empty expression' };

  const parser = new SciParser(insertImplicitMul(tok.tokens), mode);
  return parser.parse();
}
