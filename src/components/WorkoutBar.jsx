import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Calculator } from 'lucide-react';
import { kgToDisplay } from '../utils/units';

function RestRing({ rest, onStart, onStop }) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!rest.endsAt) return;
    const t = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= rest.endsAt) { clearInterval(t); navigator.vibrate?.(300); }
    }, 250);
    return () => clearInterval(t);
  }, [rest.endsAt]);
  const left = !rest.endsAt ? 0 : now ? Math.min(rest.total, Math.max(0, Math.ceil((rest.endsAt - now) / 1000))) : rest.total;
  const length = 2 * Math.PI * 26;
  return (
    <button onClick={left ? onStop : onStart} aria-label={left ? 'Saltar descanso' : 'Iniciar descanso'}
      style={{ background: 'none', border: 0, padding: 0, width: 64, height: 64, position: 'relative', color: 'var(--text)', cursor: 'pointer' }}>
      <svg width="64" height="64" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx="32" cy="32" r="26" fill="none" stroke="var(--border)" strokeWidth="5" />
        {left > 0 && <circle cx="32" cy="32" r="26" fill="none" stroke="var(--accent-green)" strokeWidth="5" strokeDasharray={length} strokeDashoffset={length * (1 - left / rest.total)} />}
      </svg>
      <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: left ? 14 : 10, fontWeight: 700 }}>
        {left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Descanso'}
      </span>
    </button>
  );
}

function Plates({ unit, weight, onClose }) {
  const lb = unit === 'lb';
  const [total, setTotal] = useState(weight ? String(kgToDisplay(weight, unit)) : '');
  const [bar, setBar] = useState(lb ? 45 : 20);
  const side = [];
  let left = (Number(total) - bar) / 2;
  for (const plate of lb ? [45, 35, 25, 10, 5, 2.5] : [25, 20, 15, 10, 5, 2.5, 1.25]) {
    while (left >= plate - 0.001) { side.push(plate); left -= plate; }
  }
  return (
    <div className="gpa-sheet-overlay" onClick={onClose}>
      <div className="gpa-sheet" onClick={e => e.stopPropagation()}>
        <h3 style={{ marginTop: 0 }}>Discos para la barra</h3>
        <input className="gpa-input" type="number" inputMode="decimal" aria-label="Peso total" placeholder={`Peso total en ${unit}`} value={total} onChange={e => setTotal(e.target.value)} />
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 13 }}>
          Barra: {(lb ? [45, 35] : [20, 15, 10]).map(b => <button key={b} className={`gpa-chip ${bar === b ? 'active' : ''}`} onClick={() => setBar(b)}>{b} {unit}</button>)}
        </div>
        <p className="gpa-routine-sub">En cada lado:</p>
        <p style={{ fontSize: 22, fontWeight: 800 }}>{!total ? '—' : Number(total) < bar ? 'Menos que la barra sola' : side.join(' + ') || 'Solo la barra'}</p>
        {total && left > 0.01 && <p className="gpa-routine-sub">Con estos discos faltan {+(left * 2).toFixed(2)} {unit} para llegar exacto.</p>}
        <button className="gpa-btn gpa-btn-ghost" style={{ width: '100%' }} onClick={onClose}>Cerrar</button>
      </div>
    </div>
  );
}

const item = { display: 'flex', flexDirection: 'column', alignItems: 'center', fontSize: 11, minWidth: 60 };

export default function WorkoutBar({ rest, onStart, onStop, canPrev, canNext, onPrev, onNext, unit, weight }) {
  const [plates, setPlates] = useState(false);
  return (
    <div className="gpa-bottom-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px' }}>
      <button className="gpa-icon-btn" style={{ ...item, opacity: canPrev ? 1 : 0.3 }} disabled={!canPrev} onClick={onPrev}><ChevronLeft size={22} />Anterior</button>
      <button className="gpa-icon-btn" style={item} onClick={() => setPlates(true)}><Calculator size={22} />Discos</button>
      <RestRing rest={rest} onStart={onStart} onStop={onStop} />
      <button className="gpa-icon-btn" style={{ ...item, opacity: canNext ? 1 : 0.3 }} disabled={!canNext} onClick={onNext}><ChevronRight size={22} />Siguiente</button>
      {plates && <Plates unit={unit} weight={weight} onClose={() => setPlates(false)} />}
    </div>
  );
}
