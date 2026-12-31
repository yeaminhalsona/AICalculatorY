import { describe, expect, it } from 'vitest';
import { normalizeMathMarkdown } from './normalizeMath';

describe('normalizeMathMarkdown', () => {
  it('converts \\[ ... \\] and \\( ... \\) delimiters cleanly', () => {
    const input = 'Given \\( x^2 + 1 \\), we get \\[ \\det(A) = ad - bc \\]';
    const out = normalizeMathMarkdown(input);
    expect(out).toContain('$x^2 + 1$');
    expect(out).toContain('$$\n\\det(A) = ad - bc\n$$');
  });

  it('normalizes 2x2 and 3x3 determinant matrices onto block lines', () => {
    const input = 'Matrix:\n$$\\begin{vmatrix} 1 & 2 \\\\ 3 & 4 \\end{vmatrix} = -2$$';
    const out = normalizeMathMarkdown(input);
    expect(out).toContain('\n\n$$\n\\begin{vmatrix} 1 & 2 \\\\ 3 & 4 \\end{vmatrix} = -2\n$$\n\n');
  });

  it('preserves fenced code blocks and inline code untouched', () => {
    const input = 'Use `\\(a + b\\)` or:\n```latex\n\\[ x = 1 \\]\n```';
    const out = normalizeMathMarkdown(input);
    expect(out).toContain('`\\(a + b\\)`');
    expect(out).toContain('```latex\n\\[ x = 1 \\]\n```');
  });

  it('trims inner spaces in inline $ math without mangling numbers', () => {
    expect(normalizeMathMarkdown('Derivative is $ 2x + 3 $')).toBe('Derivative is $2x + 3$');
    expect(normalizeMathMarkdown('Price is $100 or $200')).toBe('Price is $100 or $200');
  });
});
