/**
 * Normalizes Gemini Markdown + LaTeX output so remark-math + rehype-katex
 * render all inline/display equations, matrices, determinants, integrals,
 * and derivatives cleanly without raw delimiters or red KaTeX errors.
 *
 * Preserves fenced code blocks and inline code spans untouched.
 */
export function normalizeMathMarkdown(input: string): string {
  if (!input) return '';

  // Split by fenced code blocks (```...```) so we never touch code
  const segments = input.split(/(```[\s\S]*?```)/g);

  return segments
    .map((segment, index) => {
      // Odd segments are fenced code blocks — leave verbatim
      if (index % 2 === 1) return segment;

      // Further split by inline code spans (`...`)
      const inlineParts = segment.split(/(`[^`\n]+`)/g);
      return inlineParts
        .map((part, i) => {
          if (i % 2 === 1) return part;
          return normalizeNonCodeText(part);
        })
        .join('');
    })
    .join('');
}

function normalizeNonCodeText(text: string): string {
  let out = text;

  // 1. Convert \[ ... \] display math delimiters -> clean $$ blocks on their own lines
  out = out.replace(/\\\[([\s\S]*?)\\\]/g, (_match, expr: string) => {
    const cleaned = expr.trim();
    return `\n\n$$\n${cleaned}\n$$\n\n`;
  });

  // 2. Convert \( ... \) inline math delimiters -> compact $...$ (remark-math hates inner spaces)
  out = out.replace(/\\\(([\s\S]*?)\\\)/g, (_match, expr: string) => {
    const cleaned = expr.trim();
    return cleaned ? `$${cleaned}$` : '';
  });

  // 3. Normalize existing $$ ... $$ blocks onto separate lines so matrices & multi-line LaTeX parse reliably
  out = out.replace(/\$\$([\s\S]*?)\$\$/g, (_match, expr: string) => {
    const cleaned = expr.trim();
    return cleaned ? `\n\n$$\n${cleaned}\n$$\n\n` : '';
  });

  // 4. Trim accidental whitespace inside single-$ inline math (e.g. "$ x^2 $" -> "$x^2$")
  //    Avoid touching normal currency text like "$100 or $200".
  out = out.replace(/\$([^\n$]+?)\$/g, (match, inner: string) => {
    const trimmed = inner.trim();
    if (!trimmed) return match;
    // Skip currency-like patterns (e.g. "100 or ", "50.00 ", "100")
    if (/^\d[\d,.\s]*$/.test(trimmed) || /^\d[\d,.]*\s+[a-zA-Z]/.test(inner)) {
      return match;
    }
    return `$${trimmed}$`;
  });

  // 5. Collapse excessive blank lines introduced by normalization
  out = out.replace(/\n{3,}/g, '\n\n');

  return out;
}
