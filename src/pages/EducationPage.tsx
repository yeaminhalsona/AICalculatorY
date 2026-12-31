import { useState } from 'react';
import {
  calculateAttendance,
  calculateMarksPercentage,
  calculateRequiredExamMarks,
  cgpaToPercentage,
} from '../calculators/education/educationEngine';
import { useAppState } from '../hooks/useAppState';
import {
  CalcCard,
  CalcError,
  calcInputClass,
  calcLabelClass,
  CalcResultBanner,
  CalcSubmitButton,
  PageHeader,
} from '../components/calculators/CalculatorUI';

type EduTab = 'marks' | 'cgpa' | 'attendance' | 'required';

export function EducationPage() {
  const { addHistory } = useAppState();
  const [tab, setTab] = useState<EduTab>('marks');
  const [obt, setObt] = useState('425');
  const [tot, setTot] = useState('500');
  const [cgpa, setCgpa] = useState('8.4');
  const [scale, setScale] = useState('10');
  const [att, setAtt] = useState('30');
  const [totalCls, setTotalCls] = useState('40');
  const [targetPct, setTargetPct] = useState('75');
  const [currScore, setCurrScore] = useState('78');
  const [currWeight, setCurrWeight] = useState('60');
  const [targetFinal, setTargetFinal] = useState('85');
  const [finalWeight, setFinalWeight] = useState('40');
  const [err, setErr] = useState<string | null>(null);
  const [res, setRes] = useState<{ label: string; value: string; subtext?: string } | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);

    if (tab === 'marks') {
      const out = calculateMarksPercentage(Number(obt), Number(tot));
      if (!out.ok) return setErr(out.error);
      const val = `${out.data.percentage}% (Grade ${out.data.grade})`;
      setRes({ label: 'Percentage & Grade', value: val, subtext: `${obt} out of ${tot}` });
      addHistory({ calculatorId: 'edu-suite', calculatorName: 'Marks & Grade', category: 'education', expression: `${obt}/${tot}`, result: val });
    } else if (tab === 'cgpa') {
      const out = cgpaToPercentage(Number(cgpa), Number(scale));
      if (!out.ok) return setErr(out.error);
      const val = `${out.data.percentage}%`;
      setRes({ label: 'Equivalent Percentage', value: val, subtext: `CGPA/GPA ${cgpa} on ${scale}-point scale` });
      addHistory({ calculatorId: 'edu-suite', calculatorName: 'CGPA / GPA Converter', category: 'education', expression: `${cgpa}/${scale}`, result: val });
    } else if (tab === 'attendance') {
      const out = calculateAttendance(Number(att), Number(totalCls), Number(targetPct));
      if (!out.ok) return setErr(out.error);
      const val = `${out.data.currentPercent}%`;
      const sub =
        out.data.status === 'safe'
          ? `Safe! You can skip up to ${out.data.canSkip} upcoming class(es) and stay ≥ ${targetPct}%.`
          : `Short! Attend ${out.data.neededClasses} consecutive class(es) to reach ${targetPct}%.`;
      setRes({ label: 'Current Attendance', value: val, subtext: sub });
      addHistory({ calculatorId: 'edu-suite', calculatorName: 'Attendance', category: 'education', expression: `${att}/${totalCls}`, result: val });
    } else {
      const out = calculateRequiredExamMarks(Number(currScore), Number(currWeight), Number(targetFinal), Number(finalWeight));
      if (!out.ok) return setErr(out.error);
      const val = `${out.data.requiredScore}%`;
      setRes({
        label: 'Required Final Exam Score',
        value: val,
        subtext: out.data.achievable ? 'Target is achievable!' : 'Target exceeds 0–100% range.',
      });
      addHistory({ calculatorId: 'edu-suite', calculatorName: 'Required Exam Marks', category: 'education', expression: `Target ${targetFinal}%`, result: val });
    }
  };

  return (
    <div className="max-w-3xl space-y-6 pb-10">
      <PageHeader
        badge="Students & Exams"
        title="Education Calculators"
        description="Marks percentage, grade, CGPA/SGPA/GPA conversion, attendance tracker & required exam marks."
      />

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'marks', label: 'Marks & Grade' },
          { id: 'cgpa', label: 'CGPA / SGPA / GPA' },
          { id: 'attendance', label: 'Attendance %' },
          { id: 'required', label: 'Required Exam Marks' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { setTab(t.id as EduTab); setRes(null); setErr(null); }}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              tab === t.id
                ? 'accent-gradient text-white shadow'
                : 'border border-[var(--border-subtle)] bg-white/[0.03] text-[var(--text-secondary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <CalcCard calcId="edu-suite" title="Education Calculator" description="Instant academic calculations with clear breakdown." onReset={() => { setRes(null); setErr(null); }}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'marks' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div><label className={calcLabelClass}>Marks Obtained</label><input type="number" step="any" value={obt} onChange={(e) => setObt(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Total Marks</label><input type="number" step="any" value={tot} onChange={(e) => setTot(e.target.value)} className={calcInputClass} required /></div>
            </div>
          )}
          {tab === 'cgpa' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div><label className={calcLabelClass}>CGPA / SGPA / GPA</label><input type="number" step="any" value={cgpa} onChange={(e) => setCgpa(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Scale (e.g. 10 or 4)</label><input type="number" step="any" value={scale} onChange={(e) => setScale(e.target.value)} className={calcInputClass} required /></div>
            </div>
          )}
          {tab === 'attendance' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div><label className={calcLabelClass}>Classes Attended</label><input type="number" step="1" value={att} onChange={(e) => setAtt(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Total Classes</label><input type="number" step="1" value={totalCls} onChange={(e) => setTotalCls(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Target %</label><input type="number" step="any" value={targetPct} onChange={(e) => setTargetPct(e.target.value)} className={calcInputClass} required /></div>
            </div>
          )}
          {tab === 'required' && (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div><label className={calcLabelClass}>Current Score (%)</label><input type="number" step="any" value={currScore} onChange={(e) => setCurrScore(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Current Weight (%)</label><input type="number" step="any" value={currWeight} onChange={(e) => setCurrWeight(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Target Final (%)</label><input type="number" step="any" value={targetFinal} onChange={(e) => setTargetFinal(e.target.value)} className={calcInputClass} required /></div>
              <div><label className={calcLabelClass}>Final Weight (%)</label><input type="number" step="any" value={finalWeight} onChange={(e) => setFinalWeight(e.target.value)} className={calcInputClass} required /></div>
            </div>
          )}
          <CalcError message={err} />
          <CalcSubmitButton label="Calculate" />
        </form>
        {res && <CalcResultBanner label={res.label} value={res.value} subtext={res.subtext} />}
      </CalcCard>
    </div>
  );
}
