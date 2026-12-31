/**
 * Safe recursive-descent arithmetic expression parser.
 * ZERO use of eval() or new Function().
 * Reusable across Web and future React Native / mobile apps.
 */

export type ParseResult =
  | { ok: true; value: number }
  | { ok: false; error: string };

type TokenType = 'NUMBER' | 'OPERATOR' | 'LPAREN' | 'RPAREN' | 'PERCENT';

interface Token {
  type: TokenType;
  value: string;
}

const MAX_EXPRESSION_LENGTH = 200;

/**
 * Normalizes display symbols (×, ÷, −, commas, whitespace) into canonical ASCII tokens.
 */
export function normalizeExpression(raw: string): string {
  return raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/[−–—]/g, '-')
    .replace(/,/g, '')
    .trim();
}

function tokenize(expression: string): { ok: true; tokens: Token[] } | { ok: false; error: string } {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expression.length) {
    const ch = expression[i];

    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }

    // Number literal (supports decimals and scientific notation like 1e-5)
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let hasDot = false;
      while (i < expression.length && /[0-9.]/.test(expression[i])) {
        if (expression[i] === '.') {
          if (hasDot) {
            return { ok: false, error: 'Invalid number format' };
          }
          hasDot = true;
        }
        numStr += expression[i];
        i += 1;
      }

      if (numStr === '.') {
        return { ok: false, error: 'Invalid decimal point' };
      }

      // Optional scientific exponent (e.g. 2e+6 or 3.5e-2)
      if (i < expression.length && (expression[i] === 'e' || expression[i] === 'E')) {
        const expMarker = expression[i];
        let next = i + 1;
        let expStr = expMarker;
        if (next < expression.length && (expression[next] === '+' || expression[next] === '-')) {
          expStr += expression[next];
          next += 1;
        }
        let expDigits = '';
        while (next < expression.length && /[0-9]/.test(expression[next])) {
          expDigits += expression[next];
          next += 1;
        }
        if (expDigits.length === 0) {
          return { ok: false, error: 'Invalid scientific notation' };
        }
        numStr += expStr + expDigits;
        i = next;
      }

      tokens.push({ type: 'NUMBER', value: numStr });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      tokens.push({ type: 'OPERATOR', value: ch });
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

    if (ch === '%') {
      tokens.push({ type: 'PERCENT', value: '%' });
      i += 1;
      continue;
    }

    return { ok: false, error: `Unsupported symbol: "${ch}"` };
  }

  return { ok: true, tokens };
}

/**
 * Inserts explicit '*' tokens for safe implicit multiplication:
 * e.g. `2(3+4)` -> `2*(3+4)`, `(2+3)(4)` -> `(2+3)*(4)`, `(2)3` -> `(2)*3`, `50%2` -> `50%*2`
 */
function insertImplicitMultiplication(tokens: Token[]): Token[] {
  const result: Token[] = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const curr = tokens[i];
    const prev = result[result.length - 1];
    if (prev) {
      const prevCanEndValue =
        prev.type === 'NUMBER' || prev.type === 'RPAREN' || prev.type === 'PERCENT';
      const currCanStartValue = curr.type === 'LPAREN' || curr.type === 'NUMBER';
      if (
        prevCanEndValue &&
        currCanStartValue &&
        !(prev.type === 'NUMBER' && curr.type === 'NUMBER')
      ) {
        result.push({ type: 'OPERATOR', value: '*' });
      }
    }
    result.push(curr);
  }
  return result;
}

class Parser {
  private readonly tokens: Token[];
  private pos = 0;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  parse(): ParseResult {
    try {
      const value = this.parseExpression();
      if (this.pos < this.tokens.length) {
        return { ok: false, error: 'Unexpected trailing input' };
      }
      if (!Number.isFinite(value)) {
        return { ok: false, error: 'Result is out of range' };
      }
      const cleaned = cleanFloatingPoint(value);
      return { ok: true, value: cleaned };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid expression';
      return { ok: false, error: message };
    }
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    const tok = this.tokens[this.pos];
    if (!tok) {
      throw new Error('Incomplete expression');
    }
    this.pos += 1;
    return tok;
  }

  // expression := term (('+' | '-') term)*
  // Supports calculator-style percentage addition/subtraction:
  // e.g. 200 + 10% => 220, 200 - 10% => 180
  private parseExpression(): number {
    let left = this.parseTerm();

    while (true) {
      const next = this.peek();
      if (!next || next.type !== 'OPERATOR' || (next.value !== '+' && next.value !== '-')) {
        break;
      }
      const op = this.consume().value;
      const rightStart = this.pos;
      const right = this.parseTerm();
      const rightEndedWithPercent = this.wasSinglePercentFactor(rightStart, this.pos);

      const rhs = rightEndedWithPercent ? left * right : right;
      left = op === '+' ? left + rhs : left - rhs;
    }

    return left;
  }

  private wasSinglePercentFactor(startIdx: number, endIdx: number): boolean {
    if (endIdx <= startIdx) return false;
    const last = this.tokens[endIdx - 1];
    if (!last || last.type !== 'PERCENT') return false;
    // Only apply additive percentage rule for simple `NUMBER %` terms (not `2 * 10%`).
    for (let i = startIdx; i < endIdx; i += 1) {
      if (this.tokens[i].type === 'OPERATOR' && (this.tokens[i].value === '*' || this.tokens[i].value === '/')) {
        return false;
      }
    }
    return true;
  }

  // term := unary (('*' | '/') unary)*
  private parseTerm(): number {
    let left = this.parseUnary();

    while (true) {
      const next = this.peek();
      if (!next || next.type !== 'OPERATOR' || (next.value !== '*' && next.value !== '/')) {
        break;
      }
      const op = this.consume().value;
      const right = this.parseUnary();
      if (op === '/') {
        if (right === 0) {
          throw new Error('Cannot divide by zero');
        }
        left /= right;
      } else {
        left *= right;
      }
    }

    return left;
  }

  // unary := ('+' | '-') unary | postfix
  private parseUnary(): number {
    const next = this.peek();
    if (next && next.type === 'OPERATOR' && (next.value === '+' || next.value === '-')) {
      const op = this.consume().value;
      const operand = this.parseUnary();
      return op === '-' ? -operand : operand;
    }
    return this.parsePostfix();
  }

  // postfix := primary ('%')*
  private parsePostfix(): number {
    let value = this.parsePrimary();
    while (this.peek()?.type === 'PERCENT') {
      this.consume();
      value /= 100;
    }
    return value;
  }

  // primary := NUMBER | '(' expression ')'
  private parsePrimary(): number {
    const tok = this.peek();
    if (!tok) {
      throw new Error('Incomplete expression');
    }

    if (tok.type === 'NUMBER') {
      this.consume();
      const parsed = Number(tok.value);
      if (Number.isNaN(parsed)) {
        throw new Error('Invalid number');
      }
      return parsed;
    }

    if (tok.type === 'LPAREN') {
      this.consume();
      const value = this.parseExpression();
      const closing = this.peek();
      if (!closing || closing.type !== 'RPAREN') {
        throw new Error('Missing closing parenthesis');
      }
      this.consume();
      return value;
    }

    throw new Error('Invalid expression syntax');
  }
}

/**
 * Mitigates IEEE 754 representation artifacts like 0.1 + 0.2 = 0.30000000000000004.
 */
export function cleanFloatingPoint(value: number): number {
  if (!Number.isFinite(value)) return value;
  const rounded = Number(value.toPrecision(12));
  return Object.is(rounded, -0) ? 0 : rounded;
}

/**
 * Public entry point to safely evaluate a mathematical expression.
 */
export function evaluateExpression(rawExpression: string): ParseResult {
  const normalized = normalizeExpression(rawExpression);
  if (!normalized) {
    return { ok: false, error: 'Empty expression' };
  }
  if (normalized.length > MAX_EXPRESSION_LENGTH) {
    return { ok: false, error: 'Expression is too long' };
  }

  const tokenized = tokenize(normalized);
  if (!tokenized.ok) {
    return tokenized;
  }

  if (tokenized.tokens.length === 0) {
    return { ok: false, error: 'Empty expression' };
  }

  const withImplicit = insertImplicitMultiplication(tokenized.tokens);
  const parser = new Parser(withImplicit);
  return parser.parse();
}
