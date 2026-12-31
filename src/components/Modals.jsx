import { useEffect, useState } from 'react';
import { setAskHandler } from '../utils/ask';
import { kgToDisplay } from '../utils/units';

const box = { borderRadius: 20, margin: 16, alignSelf: 'center', textAlign: 'center', maxWidth: 360 };

export function ConfirmHost() {
  const [q, setQ] = useState(null);
  useEffect(() => { setAskHandler(setQ); return () => setAskHandler(null); }, []);
  if (!q) return null;
  const answer = v => { q.resolve(v); setQ(null); };
  return (
    <div className="gpa-sheet-overlay" role="dialog" aria-modal="true">
      <div className="gpa-sheet" style={box}>
        <h3 style={{ marginTop: 0 }}>{q.title}</h3>
        <p className="gpa-routine-sub">{q.text}</p>
        <div className="gpa-row-gap">
          <button className="gpa-btn gpa-btn-ghost" style={{ flex: 1 }} onClick={() => answer(false)}>{q.no}</button>
          <button className="gpa-btn gpa-btn-primary" style={{ flex: 1, background: q.safe ? undefined : 'var(--danger)' }} onClick={() => answer(true)}>{q.yes}</button>
        </div>
      </div>
    </div>
  );
}

// Cada paso usa public/tutorials/<id>.mp4 si existe; si no, muestra el icono.
export function Steps({ steps, onClose }) {
  const [i, setI] = useState(0);
  const [missing, setMissing] = useState({});
  const { id, Icon, title, text } = steps[i];
  const last = i === steps.length - 1;
  return (
    <div className="gpa-sheet-overlay" role="dialog" aria-modal="true">
      <div className="gpa-sheet" style={box}>
        {missing[id]
          ? <Icon size={64} style={{ color: 'var(--accent-blue)', margin: '20px 0' }} />
          : <video key={id} src={`${import.meta.env.BASE_URL}tutorials/${id}.mp4`} autoPlay muted loop playsInline style={{ width: '100%', maxHeight: '40vh' }} onError={() => setMissing(m => ({ ...m, [id]: true }))} />}
        <h3>{title}</h3>
        <p className="gpa-routine-sub">{text}</p>
        <p aria-label={`Paso ${i + 1} de ${steps.length}`} style={{ letterSpacing: 6 }}>{steps.map((s, j) => <span key={s.id} style={{ opacity: j === i ? 1 : 0.25 }}>•</span>)}</p>
        <button className="gpa-btn gpa-btn-primary" style={{ width: '100%' }} onClick={() => last ? onClose() : setI(i + 1)}>{last ? 'Entendido' : 'Siguiente'}</button>
        {!last && <button className="gpa-link-btn faint" style={{ margin: '8px auto 0' }} onClick={onClose}>Omitir</button>}
      </div>
    </div>
  );
}

export function Summary({ data, onClose, onProgress }) {
  const [detail, setDetail] = useState(false);
  return (
    <div className="gpa-sheet-overlay" role="dialog" aria-modal="true">
      <div className="gpa-sheet" style={{ ...box, maxHeight: '85vh', overflowY: 'auto' }}>
        <h2 style={{ marginTop: 0 }}>Entrenamiento guardado</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
          {data.items.map(([value, label]) => <div key={label} className="gpa-routine-card" style={{ display: 'block', padding: 8 }}><b style={{ fontSize: 20 }}>{value}</b><div className="gpa-routine-sub">{label}</div></div>)}
        </div>
        {data.records > 0 && <p style={{ color: 'var(--accent-green)', fontWeight: 700 }}>Récords de peso hoy: {data.records}</p>}
        <button className="gpa-link-btn" style={{ margin: '0 auto 8px' }} onClick={() => setDetail(!detail)}>{detail ? 'Ocultar detalle' : 'Ver cada serie'}</button>
        {detail && data.exercises.map(e => (
          <div key={e.entryId} style={{ textAlign: 'left', marginBottom: 10 }}>
            <b>{e.exerciseName}</b>
            {e.sets.map((s, i) => <div key={i} className="gpa-routine-sub">Serie {i + 1}: {kgToDisplay(s.weight, data.unit)} {data.unit} × {s.reps}{s.rir !== null && s.rir !== undefined ? ` · RIR ${s.rir}` : ''}</div>)}
          </div>
        ))}
        <button className="gpa-btn gpa-btn-primary" style={{ width: '100%' }} onClick={onClose}>Listo</button>
        <button className="gpa-link-btn" style={{ margin: '8px auto 0' }} onClick={onProgress}>Ver mi progreso</button>
      </div>
    </div>
  );
}
