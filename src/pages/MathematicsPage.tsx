import { useState } from 'react';
import { parseNumberList } from '../calculators/basic';
import {
  calculateStatistics,
  matrixAdd,
  matrixAdjoint,
  matrixDeterminant,
  matrixInverse,
  matrixMul,
  matrixSub,
  matrixTranspose,
  solveLinear,
  solveQuadratic,
  type Matrix,
} from '../calculators/mathematics/mathEngine';
import { useAppState } from '../hooks/useAppState';
import {
  CalcCard,
  CalcError,
  calcInputClass,
  calcLabelClass,
  CalcMetricGrid,
  CalcResultBanner,
  calcSelectClass,
  CalcSubmitButton,
  PageHeader,
} from '../components/calculators/CalculatorUI';

type MathTab = 'matrix' | 'linear' | 'quadratic' | 'stats';
type MatOp = 'add' | 'sub' | 'mul' | 'transpose' | 'det' | 'adjoint' | 'inverse';

function parseMatrix(text: string): Matrix | null {
  const rows = text
    .trim()
    .split(/\n+/)
    .map((r) => r.trim())
    .filter(Boolean);
  if (rows.length === 0) return null;
  const parsed = rows.map((row) =>
    row
      .split(/[\s,;]+/)
      .filter(Boolean)
      .map(Number),
  );
  const cols = parsed[0].length;
  if (cols === 0 || parsed.some((r) => r.length !== cols || r.some((n) => !Number.isFinite(n)))) {
    return null;
  }
  return parsed;
}

function formatMatrix(m: Matrix): string {
  return m.map((row) => `[ ${row.join(',  ')} ]`).join('\n');
}

export function MathematicsPage() {
  const { addHistory } = useAppState();
  const [tab, setTab] = useState<MathTab>('matrix');

  // Matrix state
  const [matOp, setMatOp] = useState<MatOp>('add');
  const [matAText, setMatAText] = useState('1 2\n3 4');
  const [matBText, setMatBText] = useState('5 6\n7 8');
  const [matOut, setMatOut] = useState<string | null>(null);

  // Equations
  const [la, setLa] = useState('2');
  const [lb, setLb] = useState('4');
  const [lc, setLc] = useState('10');
  const [qa, setQa] = useState('1');
  const [qb, setQb] = useState('-5');
  const [qc, setQc] = useState('6');

  // Stats
  const [statsInput, setStatsInput] = useState('2, 4, 4, 4, 5, 5, 7, 9');
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<{ label: string; value: string; subtext?: string; metrics?: { label: string; value: string }[] } | null>(null);

  const runMatrix = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setMatOut(null);
    const A = parseMatrix(matAText);
    if (!A) return setErr('Matrix A format is invalid. Use spaces between numbers and new lines for rows.');
    const needsB = matOp === 'add' || matOp === 'sub' || matOp === 'mul';
    const B = needsB ? parseMatrix(matBText) : null;
    if (needsB && !B) return setErr('Matrix B format is invalid.');

    let outStr = '';
    if (matOp === 'add' && B) {
      const r = matrixAdd(A, B);
      if (!r.ok) return setErr(r.error);
      outStr = formatMatrix(r.data);
    } else if (matOp === 'sub' && B) {
      const r = matrixSub(A, B);
      if (!r.ok) return setErr(r.error);
      outStr = formatMatrix(r.data);
    } else if (matOp === 'mul' && B) {
      const r = matrixMul(A, B);
      if (!r.ok) return setErr(r.error);
      outStr = formatMatrix(r.data);
    } else if (matOp === 'transpose') {
      outStr = formatMatrix(matrixTranspose(A));
    } else if (matOp === 'det') {
      const r = matrixDeterminant(A);
      if (!r.ok) return setErr(r.error);
      outStr = String(r.data);
    } else if (matOp === 'adjoint') {
      const r = matrixAdjoint(A);
      if (!r.ok) return setErr(r.error);
      outStr = formatMatrix(r.data);
    } else if (matOp === 'inverse') {
      const r = matrixInverse(A);
      if (!r.ok) return setErr(r.error);
      outStr = formatMatrix(r.data);
    }

    setMatOut(outStr);
    addHistory({
      calculatorId: 'math-matrix',
      calculatorName: `Matrix (${matOp})`,
      category: 'mathematics',
      expression: `${A.length}×${A[0].length} matrix ${matOp}`,
      result: outStr.replace(/\n/g, ' '),
    });
  };

  const runLinear = (e: React.FormEvent) => {
    e.preventDefault();
    const r = solveLinear(Number(la), Number(lb), Number(lc));
    if (!r.ok) return setErr(r.error);
    setErr(null);
    setResult({ label: 'Solution (x)', value: `x = ${r.data.x}`, subtext: `${la}x + ${lb} = ${lc}` });
    addHistory({ calculatorId: 'math-matrix', calculatorName: 'Linear Equation', category: 'mathematics', expression: `${la}x + ${lb} = ${lc}`, result: `x = ${r.data.x}` });
  };

  const runQuadratic = (e: React.FormEvent) => {
    e.preventDefault();
    const r = solveQuadratic(Number(qa), Number(qb), Number(qc));
    if (!r.ok) return setErr(r.error);
    setErr(null);
    setResult({
      label: `Roots (${r.data.nature.replace('-', ' ')})`,
      value: `x₁ = ${r.data.root1},  x₂ = ${r.data.root2}`,
      subtext: `Discriminant Δ = ${r.data.discriminant}`,
    });
    addHistory({ calculatorId: 'math-matrix', calculatorName: 'Quadratic Equation', category: 'mathematics', expression: `${qa}x² + ${qb}x + ${qc} = 0`, result: `${r.data.root1}, ${r.data.root2}` });
  };

  const runStats = (e: React.FormEvent) => {
    e.preventDefault();
    const vals = parseNumberList(statsInput);
    const r = calculateStatistics(vals);
    if (!r.ok) return setErr(r.error);
    setErr(null);
    setResult({
      label: 'Mean / Median / Mode',
      value: `${r.data.mean}  |  ${r.data.median}  |  ${r.data.mode}`,
      metrics: [
        { label: 'Count', value: String(r.data.count) },
        { label: 'Sum', value: String(r.data.sum) },
        { label: 'Min / Max', value: `${r.data.min} / ${r.data.max}` },
        { label: 'Variance (Pop.)', value: String(r.data.variancePopulation) },
        { label: 'Std Dev (Pop.)', value: String(r.data.stdDevPopulation) },
        { label: 'Std Dev (Sample)', value: String(r.data.stdDevSample) },
      ],
    });
    addHistory({ calculatorId: 'math-matrix', calculatorName: 'Statistics Calculator', category: 'mathematics', expression: `stats(${r.data.count} vals)`, result: `μ=${r.data.mean}, σ=${r.data.stdDevPopulation}` });
  };

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <PageHeader
        badge="Linear Algebra & Stats"
        title="Mathematics Suite"
        description="Dynamic matrices (add, sub, mul, transpose, determinant, adjoint, inverse), equations & statistics."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'matrix', label: 'Matrix Operations' },
          { id: 'linear', label: 'Linear Equation' },
          { id: 'quadratic', label: 'Quadratic Solver' },
          { id: 'stats', label: 'Statistics' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setTab(t.id as MathTab);
              setErr(null);
              setResult(null);
              setMatOut(null);
            }}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? 'accent-gradient text-white shadow'
                : 'border border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'matrix' && (
        <CalcCard calcId="math-matrix" title="Matrix Calculator" description="Enter rows on new lines and separate elements with spaces or commas." onReset={() => { setMatOut(null); setErr(null); }}>
          <form onSubmit={runMatrix} className="space-y-4">
            <div>
              <label className={calcLabelClass}>Operation</label>
              <select value={matOp} onChange={(e) => setMatOp(e.target.value as MatOp)} className={calcSelectClass}>
                <option value="add">Addition (A + B)</option>
                <option value="sub">Subtraction (A − B)</option>
                <option value="mul">Multiplication (A × B)</option>
                <option value="transpose">Transpose (Aᵀ)</option>
                <option value="det">Determinant (det A)</option>
                <option value="adjoint">Adjoint (adj A)</option>
                <option value="inverse">Inverse (A⁻¹)</option>
              </select>
            </div>
            <div className={`grid grid-cols-1 gap-4 ${matOp === 'add' || matOp === 'sub' || matOp === 'mul' ? 'sm:grid-cols-2' : ''}`}>
              <div>
                <label className={calcLabelClass}>Matrix A</label>
                <textarea rows={4} value={matAText} onChange={(e) => setMatAText(e.target.value)} className={calcInputClass} />
              </div>
              {(matOp === 'add' || matOp === 'sub' || matOp === 'mul') && (
                <div>
                  <label className={calcLabelClass}>Matrix B</label>
                  <textarea rows={4} value={matBText} onChange={(e) => setMatBText(e.target.value)} className={calcInputClass} />
                </div>
              )}
            </div>
            <CalcError message={err} />
            <CalcSubmitButton label="Compute Matrix" />
          </form>
          {matOut && (
            <div className="mt-5 rounded-2xl border border-violet-500/25 bg-[var(--bg-input)] p-4">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-violet-400">Result</div>
              <pre className="overflow-x-auto font-mono-num text-sm font-bold text-[var(--text-primary)]">{matOut}</pre>
            </div>
          )}
        </CalcCard>
      )}

      {tab === 'linear' && (
        <CalcCard calcId="math-matrix" title="Linear Equation Solver" description="Solve equations of the form ax + b = c." formula="x = (c − b) / a">
          <form onSubmit={runLinear} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div><label className={calcLabelClass}>a</label><input type="number" step="any" value={la} onChange={(e) => setLa(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>b</label><input type="number" step="any" value={lb} onChange={(e) => setLb(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>c</label><input type="number" step="any" value={lc} onChange={(e) => setLc(e.target.value)} className={calcInputClass} required /></div>
            </div>
            <CalcError message={err} />
            <CalcSubmitButton label="Solve for x" />
          </form>
          {result && <CalcResultBanner label={result.label} value={result.value} subtext={result.subtext} />}
        </CalcCard>
      )}

      {tab === 'quadratic' && (
        <CalcCard calcId="math-matrix" title="Quadratic Equation Solver" description="Solve ax² + bx + c = 0 (real and complex roots)." formula="x = (−b ± √(b² − 4ac)) / 2a">
          <form onSubmit={runQuadratic} className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div><label className={calcLabelClass}>a</label><input type="number" step="any" value={qa} onChange={(e) => setQa(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>b</label><input type="number" step="any" value={qb} onChange={(e) => setQb(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>c</label><input type="number" step="any" value={qc} onChange={(e) => setQc(e.target.value)} className={calcInputClass} required /></div>
            </div>
            <CalcError message={err} />
            <CalcSubmitButton label="Find Roots" />
          </form>
          {result && <CalcResultBanner label={result.label} value={result.value} subtext={result.subtext} />}
        </CalcCard>
      )}

      {tab === 'stats' && (
        <CalcCard calcId="math-matrix" title="Statistics Calculator" description="Mean, median, mode, population & sample variance and standard deviation.">
          <form onSubmit={runStats} className="space-y-4">
            <div>
              <label className={calcLabelClass}>Data Set (comma or space separated)</label>
              <textarea rows={3} value={statsInput} onChange={(e) => setStatsInput(e.target.value)} className={calcInputClass} />
            </div>
            <CalcError message={err} />
            <CalcSubmitButton label="Compute Statistics" />
          </form>
          {result && (
            <>
              <CalcResultBanner label={result.label} value={result.value} />
              {result.metrics && <CalcMetricGrid items={result.metrics} />}
            </>
          )}
        </CalcCard>
      )}
    </div>
  );
}
