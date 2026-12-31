import { describe, expect, it } from 'vitest';
import { languageToBcp47, stripMarkdownForSpeech } from './voiceBridge';

describe('voiceBridge helpers', () => {
  it('maps AI languages to Indian BCP-47 speech tags', () => {
    expect(languageToBcp47('English')).toBe('en-IN');
    expect(languageToBcp47('Bengali')).toBe('bn-IN');
    expect(languageToBcp47('Hindi')).toBe('hi-IN');
  });

  it('cleans markdown and LaTeX for natural Text-to-Speech output', () => {
    const input = '### Final Answer\nThe result is **$\\frac{10}{2} = 5$** and $\\sqrt{16} = 4$.';
    const cleaned = stripMarkdownForSpeech(input);
    expect(cleaned).toContain('Final Answer');
    expect(cleaned).toContain('10 over 2 = 5');
    expect(cleaned).toContain('square root of 16 = 4');
    expect(cleaned).not.toContain('$');
    expect(cleaned).not.toContain('\\frac');
    expect(cleaned).not.toContain('**');
  });
});
