import { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { kgToDisplay, displayToKg } from '../utils/units';
import { setTypeInfo } from '../utils/setTypes';
import TypeSelect from './TypeSelect';
import SetTypeInfoModal from './SetTypeInfoModal';

const make = (reps, type = 'normal') => reps.map(r => ({ type, reps: String(r), weight: '' }));
const PRESETS = [
  ['3×10', make([10, 10, 10])],
  ['4×8-12', make(['8-12', '8-12', '8-12', '8-12'])],
  ['5×5 fuerza', make([5, 5, 5, 5, 5])],
  ['Pirámide', make([12, 10, 8, 6])],
  ['3 + dropset', [...make([10, 10, 10]), ...make([12], 'dropset')]],
];
const cell = { margin: 0, padding: 6, width: 64, textAlign: 'center' };

export default function SetPlanEditor({ value = {}, unit, onChange }) {
  const [open, setOpen] = useState(false);
  const [info, setInfo] = useState(false);
  const plan = value.plan || [];
  const save = next => onChange({ ...value, plan: next, sets: '', reps: '', warmup: false });
  const patch = (i, c) => save(plan.map((s, j) => j === i ? { ...s, ...c } : s));
  const summary = plan.length ? `${plan.length} series: ${plan.map(s => s.reps).join(' · ')}` : 'automático';

  return (
    <div style={{ padding: '4px 0 8px' }}>
      <button className="gpa-link-btn" onClick={() => setOpen(!open)}>{open ? 'Cerrar' : 'Series y reps'} ({summary})</button>
      {open && (
        <div className="gpa-routine-card" style={{ display: 'block' }}>
          <div className="gpa-routine-sub">Elige una base y cámbiala como quieras. En automático se repite lo de tu última vez.</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '8px 0' }}>
            {PRESETS.map(([label, sets]) => <button key={label} className="gpa-chip" onClick={() => save(sets)}>{label}</button>)}
            <button className="gpa-chip" onClick={() => save([])}>Automático</button>
          </div>
          {plan.map((s, i) => (
            <div key={i} style={{ marginBottom: 8 }}>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <b>{i + 1}</b>
                <TypeSelect value={s.type} onChange={type => patch(i, { type })} />
                <input className="gpa-input" style={cell} aria-label="Repeticiones (ej. 10 u 8-12)" placeholder="reps" value={s.reps} onChange={e => patch(i, { reps: e.target.value.replace(/[^0-9-]/g, '') })} />
                <input className="gpa-input" style={cell} type="number" aria-label={`Peso en ${unit}`} placeholder={unit} value={kgToDisplay(s.weight, unit)} onChange={e => patch(i, { weight: displayToKg(e.target.value, unit) })} />
                <button className="gpa-icon-btn faint" aria-label="Quitar serie" onClick={() => save(plan.filter((_, j) => j !== i))}><X size={14} /></button>
              </div>
              {s.type !== 'normal' && <div className="gpa-routine-sub">{setTypeInfo(s.type).description}</div>}
            </div>
          ))}
          <button className="gpa-link-btn" onClick={() => save([...plan, plan.length ? { ...plan[plan.length - 1] } : make([10])[0]])}><Plus size={14} /> Añadir serie</button>
          <button className="gpa-link-btn faint" onClick={() => setInfo(true)}>¿Qué es cada tipo?</button>
          <label style={{ display: 'block', fontSize: 13, margin: '8px 0' }}>
            <input type="checkbox" checked={!!value.superset} onChange={e => onChange({ ...value, superset: e.target.checked })} /> Superserie con el siguiente ejercicio
          </label>
          <label className="gpa-routine-sub" style={{ display: 'block' }}>Descanso en segundos (vacío = el de tu perfil)
            <input className="gpa-input" type="number" value={value.rest || ''} onChange={e => onChange({ ...value, rest: e.target.value })} />
          </label>
          <label className="gpa-routine-sub" style={{ display: 'block' }}>Nota tuya o de tu entrenador
            <input className="gpa-input" placeholder="Ej. bajar lento, agarre cerrado" value={value.note || ''} onChange={e => onChange({ ...value, note: e.target.value })} />
          </label>
        </div>
      )}
      {info && <SetTypeInfoModal onClose={() => setInfo(false)} />}
    </div>
  );
}
