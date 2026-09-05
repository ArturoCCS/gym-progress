import { X } from 'lucide-react';
import { SET_TYPES } from '../utils/setTypes';

export default function SetTypeInfoModal({ onClose }) {
  return (
    <div className="gpa-sheet-overlay" onClick={onClose}>
      <div className="gpa-sheet" onClick={e => e.stopPropagation()}>
        <div className="gpa-sheet-handle" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ margin: 0, fontSize: 17 }}>Tipos de serie</h3>
          <button className="gpa-icon-btn faint" onClick={onClose}><X size={20} /></button>
        </div>

        <p style={{ color: 'var(--text-dim)', fontSize: 13.5, lineHeight: 1.5, marginTop: 0 }}>
          Cada serie puede llevar una etiqueta corta para anotar cómo la hiciste.
          Casi siempre usarás "Normal" — el resto son opcionales, para quien quiera
          ese nivel de detalle.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {SET_TYPES.map(t => (
            <div key={t.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <span
                style={{
                  flexShrink: 0, minWidth: 34, height: 26, padding: '0 6px', borderRadius: 8,
                  border: `1px solid var(--plate-${t.color})`, color: `var(--plate-${t.color})`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11.5, fontWeight: 700,
                }}
              >
                {t.short}
              </span>
              <div>
                <b style={{ fontSize: 13.5 }}>{t.label}</b>
                <p style={{ color: 'var(--text-dim)', fontSize: 12.5, margin: '2px 0 0', lineHeight: 1.45 }}>
                  {t.description}
                </p>
              </div>
            </div>
          ))}
        </div>

        <p style={{ color: 'var(--text-faint, var(--text-dim))', fontSize: 11.5, marginTop: 16 }}>
          Las de calentamiento no cuentan para tus récords ni tus gráficas de progreso —
          todas las demás sí.
        </p>
      </div>
    </div>
  );
}
