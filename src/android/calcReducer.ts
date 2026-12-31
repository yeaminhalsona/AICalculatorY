export interface AndroidCalcState {
  expression: string;
  lastSubmitted: string | null;
  justEvaluated: boolean;
  errorMsg: string | null;
}

export type AndroidCalcAction =
  | { type: 'DIGIT'; value: string }
  | { type: 'OPERATOR'; value: string }
  | { type: 'PERCENT' }
  | { type: 'CLEAR' }
  | { type: 'BACKSPACE' }
  | { type: 'SET_RESULT'; expression: string; plain: string }
  | { type: 'SET_ERROR'; message: string };

export const INITIAL_CALC_STATE: AndroidCalcState = {
  expression: '0',
  lastSubmitted: null,
  justEvaluated: false,
  errorMsg: null,
};

export const CALC_OPERATORS = new Set(['+', '-', '×', '÷']);

/**
 * Pure, synchronous state reducer for the Android Standard Calculator.
 * Guarantees FIFO processing of rapid taps with zero stale closures.
 */
export function androidCalcReducer(
  state: AndroidCalcState,
  action: AndroidCalcAction,
): AndroidCalcState {
  switch (action.type) {
    case 'DIGIT': {
      const digit = action.value;
      const base = state.justEvaluated || state.errorMsg ? '0' : state.expression;

      if (base === '0') {
        if (digit === '.') {
          return { ...state, expression: '0.', justEvaluated: false, errorMsg: null };
        }
        if (digit === '00' || digit === '0') {
          return { ...state, expression: '0', justEvaluated: false, errorMsg: null };
        }
        return { ...state, expression: digit, justEvaluated: false, errorMsg: null };
      }

      if (digit === '.') {
        const seg = base.split(/[+\-×÷]/).pop() ?? '';
        if (seg.includes('.')) {
          return state;
        }
        const next = seg === '' ? `${base}0.` : `${base}.`;
        return { ...state, expression: next, justEvaluated: false, errorMsg: null };
      }

      if (digit === '00') {
        const seg = base.split(/[+\-×÷]/).pop() ?? '';
        if (seg === '') {
          return { ...state, expression: `${base}0`, justEvaluated: false, errorMsg: null };
        }
        if (seg === '0') {
          return state;
        }
      }

      if (digit === '0') {
        const seg = base.split(/[+\-×÷]/).pop() ?? '';
        if (seg === '0') {
          return state;
        }
      }

      return { ...state, expression: `${base}${digit}`, justEvaluated: false, errorMsg: null };
    }

    case 'OPERATOR': {
      const op = action.value;
      const base = state.errorMsg ? '0' : state.expression.trimEnd();
      if (!base) {
        return state;
      }
      const last = base[base.length - 1];
      if (CALC_OPERATORS.has(last)) {
        if (last === op && !state.errorMsg) return state;
        return {
          ...state,
          expression: `${base.slice(0, -1)}${op}`,
          justEvaluated: false,
          errorMsg: null,
        };
      }
      if (last === '.') {
        return {
          ...state,
          expression: `${base.slice(0, -1)}${op}`,
          justEvaluated: false,
          errorMsg: null,
        };
      }
      return { ...state, expression: `${base}${op}`, justEvaluated: false, errorMsg: null };
    }

    case 'PERCENT': {
      if (state.errorMsg) return state;
      const base = state.expression;
      if (!base || base === '0') return state;
      const last = base[base.length - 1];
      if (CALC_OPERATORS.has(last) || last === '%') return state;
      return { ...state, expression: `${base}%`, justEvaluated: false, errorMsg: null };
    }

    case 'CLEAR':
      return INITIAL_CALC_STATE;

    case 'BACKSPACE': {
      if (state.errorMsg || state.justEvaluated) {
        return INITIAL_CALC_STATE;
      }
      const next = state.expression.length <= 1 ? '0' : state.expression.slice(0, -1);
      return { ...state, expression: next, errorMsg: null };
    }

    case 'SET_RESULT':
      return {
        expression: action.plain,
        lastSubmitted: action.expression,
        justEvaluated: true,
        errorMsg: null,
      };

    case 'SET_ERROR':
      return {
        ...state,
        errorMsg: action.message,
        justEvaluated: false,
      };

    default:
      return state;
  }
}
