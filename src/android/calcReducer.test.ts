import { describe, expect, it } from 'vitest';
import {
  androidCalcReducer,
  INITIAL_CALC_STATE,
  type AndroidCalcAction,
  type AndroidCalcState,
} from './calcReducer';

function apply(actions: AndroidCalcAction[], start: AndroidCalcState = INITIAL_CALC_STATE) {
  return actions.reduce(androidCalcReducer, start);
}

describe('androidCalcReducer', () => {
  it('handles rapid continuous digit typing without dropping digits', () => {
    const digits = '123456789'.split('').map((value) => ({ type: 'DIGIT' as const, value }));
    const next = apply(digits);
    expect(next.expression).toBe('123456789');
    expect(next.justEvaluated).toBe(false);
    expect(next.errorMsg).toBeNull();
  });

  it('prevents duplicate decimals in the same number segment', () => {
    const next = apply([
      { type: 'DIGIT', value: '1' },
      { type: 'DIGIT', value: '.' },
      { type: 'DIGIT', value: '2' },
      { type: 'DIGIT', value: '.' },
      { type: 'DIGIT', value: '5' },
      { type: 'OPERATOR', value: '+' },
      { type: 'DIGIT', value: '.' },
      { type: 'DIGIT', value: '3' },
    ]);
    expect(next.expression).toBe('1.25+0.3');
  });

  it('replaces consecutive operators cleanly', () => {
    const next = apply([
      { type: 'DIGIT', value: '8' },
      { type: 'OPERATOR', value: '+' },
      { type: 'OPERATOR', value: '-' },
      { type: 'OPERATOR', value: '×' },
      { type: 'DIGIT', value: '5' },
    ]);
    expect(next.expression).toBe('8×5');
  });

  it('handles 00 and leading zeros accurately', () => {
    const startZero = apply([{ type: 'DIGIT', value: '00' }]);
    expect(startZero.expression).toBe('0');

    const withDigits = apply([
      { type: 'DIGIT', value: '5' },
      { type: 'DIGIT', value: '00' },
      { type: 'OPERATOR', value: '+' },
      { type: 'DIGIT', value: '00' },
      { type: 'DIGIT', value: '7' },
    ]);
    expect(withDigits.expression).toBe('500+07');
  });

  it('starts fresh on digit after evaluation and chains on operator', () => {
    const evaluated = apply([
      { type: 'DIGIT', value: '2' },
      { type: 'OPERATOR', value: '+' },
      { type: 'DIGIT', value: '3' },
      { type: 'SET_RESULT', expression: '2+3', plain: '5' },
    ]);

    const afterDigit = apply([{ type: 'DIGIT', value: '9' }], evaluated);
    expect(afterDigit.expression).toBe('9');
    expect(afterDigit.justEvaluated).toBe(false);

    const afterOp = apply(
      [
        { type: 'OPERATOR', value: '×' },
        { type: 'DIGIT', value: '4' },
      ],
      evaluated,
    );
    expect(afterOp.expression).toBe('5×4');
  });

  it('handles percentage, backspace, and clear safely', () => {
    const pct = apply([
      { type: 'DIGIT', value: '5' },
      { type: 'DIGIT', value: '0' },
      { type: 'PERCENT' },
      { type: 'PERCENT' },
    ]);
    expect(pct.expression).toBe('50%');

    const back = apply([{ type: 'BACKSPACE' }, { type: 'BACKSPACE' }], pct);
    expect(back.expression).toBe('5');

    const cleared = apply([{ type: 'CLEAR' }], back);
    expect(cleared).toEqual(INITIAL_CALC_STATE);
  });
});
