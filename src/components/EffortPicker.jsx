import { useState } from 'react';
import { Info } from 'lucide-react';
import { RPE_OPTIONS, RIR_OPTIONS, rirFromRpe, rpeFromRir } from '../utils/effort';
import EffortInfoModal from './EffortInfoModal';
import HScroll from './HScroll';

/**
 * Selector compacto de esfuerzo percibido para una serie ya completada.
 * `method`: 'rpe' | 'rir' | 'both' (preferencia del usuario, ver Perfil).
 * Siempre reporta { rpe, rir } — si el método es uno solo, el otro se
 * deriva automáticamente con la tabla de conversión (ver utils/effort.js).
 */
export default function EffortPicker({ method, rpe, rir, onChange }) {
  const [showInfo, setShowInfo] = useState(false);
  const showRpe = method === 'rpe' || method === 'both';
  const showRir = method === 'rir' || method === 'both';
  const missing = (showRpe && rpe == null) || (showRir && rir == null);

  if (method === 'none') return null;
  if (method === 'simple') {
    return (
      <div style={{ margin: '10px 0' }}>
        <div style={{ fontSize: 13, marginBottom: 6 }}>¿Cómo estuvo la serie que hiciste?</div>
        <div style={{ display: 'flex', gap: 6 }}>
          {[['Fácil', 'podías 4 o más', 4], ['Bien', 'podías 2', 2], ['Duro', 'podías 1', 1], ['Al límite', 'ni una más', 0]].map(([word, hint, v]) => (
            <button key={word} className={`gpa-chip ${rir === v ? 'active' : ''}`} style={{ flex: 1, padding: '8px 2px' }} aria-pressed={rir === v} onClick={() => pickRir(v)}>
              <b style={{ display: 'block' }}>{word}</b><span style={{ fontSize: 10 }}>{hint}</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  function pickRpe(value) {
    onChange({ rpe: value, rir: rirFromRpe(value) });
  }
  function pickRir(value) {
    onChange({ rpe: rpeFromRir(value), rir: value });
  }

  return (
    <div style={{ marginTop: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
        <span style={{ fontSize: 11, color: missing ? 'var(--accent-blue)' : 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: missing ? 700 : 400 }}>
          ¿Qué tan duro fue?{missing ? ' · opcional' : ''}
        </span>
        <button className="gpa-icon-btn faint" style={{ width: 22, height: 22 }} onClick={() => setShowInfo(true)} aria-label="¿Qué es RPE/RIR?">
          <Info size={14} />
        </button>
      </div>

      {showRpe && (
        <HScroll>
          {RPE_OPTIONS.map(v => (
            <button key={v} onClick={() => pickRpe(v)} className={`gpa-chip ${rpe === v ? 'active' : ''}`}>
              RPE {v}
            </button>
          ))}
        </HScroll>
      )}

      {showRir && (
        <div style={{ marginTop: showRpe ? 6 : 0 }}>
          <HScroll>
            {[...RIR_OPTIONS].reverse().map(v => (
              <button key={v} onClick={() => pickRir(v)} className={`gpa-chip ${rir === v ? 'active' : ''}`}>
                RIR {v}{v === 5 ? '+' : ''}
              </button>
            ))}
          </HScroll>
        </div>
      )}

      {showRir && <div className="gpa-routine-sub">RIR = repeticiones que te sobraban. 0: ni una más. 5+: muy fácil.</div>}

      {showInfo && <EffortInfoModal onClose={() => setShowInfo(false)} />}
    </div>
  );
}
