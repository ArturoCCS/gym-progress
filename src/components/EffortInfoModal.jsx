import { X } from 'lucide-react';
import { RPE_RIR_TABLE } from '../utils/effort';

export default function EffortInfoModal({ onClose }) {
  return (
    <div className="gpa-sheet-overlay" onClick={onClose}>
      <div className="gpa-sheet" onClick={e => e.stopPropagation()}>
        <div className="gpa-sheet-handle" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: 17 }}>¿Qué son RPE y RIR?</h3>
          <button className="gpa-icon-btn faint" onClick={onClose}><X size={20} /></button>
        </div>

        <p style={{ color: 'var(--text-dim)', fontSize: 13.5, lineHeight: 1.5, marginTop: 0 }}>
          Son dos formas de anotar qué tan cerca del fallo terminaste una serie —
          útiles para saber si de verdad necesitas subir peso o si ya estás al límite.
        </p>

        <div style={{ marginBottom: 14 }}>
          <b style={{ fontSize: 13.5 }}>RIR (Repeticiones en Reserva)</b>
          <p style={{ color: 'var(--text-dim)', fontSize: 13, margin: '4px 0 0' }}>
            Cuántas repeticiones más sentiste que podías hacer. "RIR 2" = te quedaban
            2 repes en el tanque. Es la forma más intuitiva de empezar.
          </p>
        </div>

        <div style={{ marginBottom: 16 }}>
          <b style={{ fontSize: 13.5 }}>RPE (Percepción del Esfuerzo)</b>
          <p style={{ color: 'var(--text-dim)', fontSize: 13, margin: '4px 0 0' }}>
            Escala de 6 a 10 usada en powerlifting. RPE 10 = fallo total, no podías
            hacer ni una repetición más.
          </p>
        </div>

        <div style={{ border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '50px 50px 1fr', background: 'var(--surface-2, rgba(255,255,255,0.03))', padding: '8px 10px', fontSize: 11, color: 'var(--text-dim)', fontWeight: 600 }}>
            <span>RPE</span><span>RIR</span><span>Sensación</span>
          </div>
          {RPE_RIR_TABLE.map(row => (
            <div key={row.rpe} style={{ display: 'grid', gridTemplateColumns: '50px 50px 1fr', padding: '8px 10px', fontSize: 12.5, borderTop: '1px solid var(--border)' }}>
              <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{row.rpe}</span>
              <span style={{ fontFamily: 'monospace' }}>{row.rir}</span>
              <span style={{ color: 'var(--text-dim)' }}>{row.label}</span>
            </div>
          ))}
        </div>

        <p style={{ color: 'var(--text-faint, var(--text-dim))', fontSize: 11.5, marginTop: 12 }}>
          No hace falta anotarlo en cada serie — es opcional, pero cuanto más lo uses,
          mejores serán las recomendaciones de descanso y progresión.
        </p>
      </div>
    </div>
  );
}
