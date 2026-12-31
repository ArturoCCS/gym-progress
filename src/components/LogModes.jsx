import { useState } from 'react';
import { Minus, Plus, Check, X } from 'lucide-react';
import { kgToDisplay, displayToKg } from '../utils/units';
import { stepKg } from '../utils/coach';
import EffortPicker from './EffortPicker';
import TypeSelect from './TypeSelect';

function Stepper({ label, value, onStep, onType }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '10px 0' }}>
      <button className="gpa-btn gpa-btn-ghost" onClick={() => onStep(-1)} aria-label={`Menos ${label}`}><Minus /></button>
      <div style={{ textAlign: 'center' }}>
        <input type="number" inputMode="decimal" aria-label={label} value={value} placeholder="0" onChange={e => onType(e.target.value)}
          style={{ width: 120, fontSize: 34, fontWeight: 800, textAlign: 'center', background: 'transparent', border: 0, color: 'var(--text)' }} /><div>{label}</div>
      </div>
      <button className="gpa-btn gpa-btn-ghost" onClick={() => onStep(1)} aria-label={`Más ${label}`}><Plus /></button>
    </div>
  );
}

const small = { margin: 0, padding: 6, width: 68, textAlign: 'center' };

// onPatch(filtro, cambios) modifica las series que cumplan el filtro.
export default function LogModes({ mode, entry, unit, step, effortMethod, onPatch, onAdd, onRemove }) {
  const [detail, setDetail] = useState(false);

  const i = entry.sets.findIndex(s => !s.completed);
  const set = entry.sets[i];
  const doneIdx = entry.sets.map(s => s.completed).lastIndexOf(true);
  const done = entry.sets[doneIdx];
  const quick = mode === 'rapido';
  const pending = entry.sets.filter(s => !s.completed && s.type !== 'warmup');
  const uniform = pending.every(s => s.weight === pending[0].weight && s.reps === pending[0].reps && s.type === pending[0].type);
  const rows = quick && (detail || !uniform);
  const applies = (s, j) => quick ? !s.completed && s.type !== 'warmup' : j === i;
  const shown = quick ? pending[0] || set : set;
  const ready = s => +s.weight > 0 && +s.reps > 0;
  const only = index => (s, j) => j === index;

  return (
    <div>
      {set ? (
        <>
          <b>{quick ? `${entry.sets.filter(s => !s.completed).length} series pendientes` : `Serie ${i + 1} de ${entry.sets.length}`}</b>
          {rows ? entry.sets.map((s, j) => !s.completed && (
            <div key={j} style={{ display: 'flex', gap: 6, alignItems: 'center', margin: '8px 0' }}>
              <TypeSelect value={s.type} onChange={type => onPatch(only(j), () => ({ type }))} />
              <input className="gpa-input" style={small} type="number" aria-label={unit} placeholder={unit} value={kgToDisplay(s.weight, unit)} onChange={e => onPatch(only(j), () => ({ weight: displayToKg(e.target.value, unit) }))} />
              <input className="gpa-input" style={small} type="number" aria-label="reps" placeholder="reps" value={s.reps} onChange={e => onPatch(only(j), () => ({ reps: e.target.value }))} />
              <button className="gpa-icon-btn faint" aria-label="Quitar serie" onClick={() => onRemove(j)}><X size={14} /></button>
            </div>
          )) : (
            <>
              {!quick && <div style={{ marginTop: 8 }}><TypeSelect value={set.type} onChange={type => onPatch(only(i), () => ({ type }))} /></div>}
              <Stepper label={unit} value={kgToDisplay(shown.weight, unit)} onType={v => onPatch(applies, () => ({ weight: displayToKg(v, unit) }))} onStep={d => onPatch(applies, s => ({ weight: stepKg(s.weight, unit, d, step) }))} />
              <Stepper label="reps" value={shown.reps} onType={v => onPatch(applies, () => ({ reps: v }))} onStep={d => onPatch(applies, s => ({ reps: String(Math.max(1, (+s.reps || 0) + d)) }))} />
            </>
          )}
          <button className="gpa-cta-done" disabled={!(rows ? entry.sets.some(s => !s.completed && ready(s)) : ready(shown))} onClick={() => {
            onPatch((s, j) => (quick ? !s.completed && ready(s) : j === i), () => ({ completed: true }));
          }}>
            <Check size={20} /> {!rows && !ready(shown) ? 'Falta el peso o las reps' : quick ? 'Hice todas' : 'Serie hecha'}
          </button>
        </>
      ) : null}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        <button className="gpa-link-btn" onClick={onAdd}><Plus size={14} /> Serie</button>
        {entry.sets.length > 1 && <button className="gpa-link-btn faint" onClick={() => onRemove(entry.sets.length - 1)}><Minus size={14} /> Serie</button>}
        {quick && set && uniform && <button className="gpa-link-btn" onClick={() => setDetail(!detail)}>{detail ? 'Vista simple' : 'Cambiar serie por serie'}</button>}
      </div>
      {done && (
        <>
          {done.type !== 'warmup' && <EffortPicker method={effortMethod} rpe={done.rpe} rir={done.rir} onChange={v => onPatch(only(doneIdx), () => v)} />}
          <button className="gpa-btn gpa-btn-ghost" style={{ margin: '10px 0' }} onClick={() => onPatch(only(doneIdx), () => ({ completed: false }))}>Deshacer última</button>
        </>
      )}
    </div>
  );
}
