import { FEELINGS } from '../utils/feelings';

/**
 * Overlay corto y opcional que aparece al terminar un ejercicio.
 * `onPick(feelingId)` guarda la respuesta; `onSkip()` continúa sin anotar
 * nada — nunca debe sentirse obligatorio, es una señal más para las
 * recomendaciones, no un requisito para entrenar.
 */
export default function FeelingPrompt({ exerciseName, onPick, onSkip }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', zIndex: 100,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
    }}>
      <div style={{ background: 'var(--card-bg)', borderRadius: 18, padding: '24px 20px', width: '100%', maxWidth: 340, textAlign: 'center' }}>
        <h3 style={{ margin: '0 0 4px', fontSize: 16 }}>¿Cómo te sentiste?</h3>
        <p style={{ color: 'var(--text-dim)', fontSize: 13, margin: '0 0 18px' }}>{exerciseName}</p>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
          {FEELINGS.map(f => (
            <button
              key={f.id}
              onClick={() => onPick(f.id)}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
                padding: '14px 8px', borderRadius: 14, border: '1px solid var(--border)',
                background: 'transparent', color: 'var(--text)', cursor: 'pointer', fontSize: 13, fontWeight: 600,
              }}
            >
              <span style={{ fontSize: 26 }}>{f.emoji}</span>
              {f.label}
            </button>
          ))}
        </div>

        <button className="gpa-link-btn faint" style={{ margin: '0 auto' }} onClick={onSkip}>Omitir</button>
      </div>
    </div>
  );
}
