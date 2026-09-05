import { useMemo, useState } from 'react';
import { Dumbbell, Play, Plus, Trash2, Sparkles, TrendingUp, Moon, ShieldAlert, Repeat, HelpCircle } from 'lucide-react';
import { getRecommendations } from '../utils/recommendations';

const REC_ICON = { increase_weight: TrendingUp, deload: Moon, caution: ShieldAlert, switch_exercise: Repeat, rest: Moon, consistency: Sparkles };

export default function Dashboard({ routines, sessions, exercises, exerciseById, progressIndex, onStart, onFreestyle, onEditRoutine, onNewRoutine, onDeleteRoutine, onOpenHelp }) {
  const [confirmDelete, setConfirmDelete] = useState(null);
  const recommendations = useMemo(
    () => getRecommendations({ exercises, sessions, progressIndex, exerciseById }),
    [exercises, sessions, progressIndex, exerciseById]
  );

  return (
    <div className="gpa-page">
      <header className="gpa-header">
        <div className="gpa-brand"><Dumbbell size={22} /><span>SOBRECARGA</span></div>
        <button className="gpa-icon-btn faint" onClick={onOpenHelp} aria-label="Guía rápida"><HelpCircle size={20} /></button>
      </header>

      {recommendations.length > 0 && (
        <div style={{ padding: '0 16px 16px' }}>
          <div className="gpa-section-head" style={{ padding: '0 0 8px' }}>
            <h2><Sparkles size={13} style={{ verticalAlign: -2, marginRight: 4 }} />Sugerencias para ti</h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {recommendations.map(rec => {
              const Icon = REC_ICON[rec.type] || Sparkles;
              return (
                <div key={rec.id} className="gpa-routine-card" style={{ alignItems: 'flex-start', gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(59,130,246,0.12)', color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={16} />
                  </div>
                  <div>
                    <div className="gpa-routine-name" style={{ fontSize: 13.5 }}>{rec.title}</div>
                    <div className="gpa-routine-sub" style={{ lineHeight: 1.4 }}>{rec.message}</div>
                  </div>
                </div>
              );
            })}
          </div>
          <p style={{ color: 'var(--text-dim)', fontSize: 11, marginTop: 8 }}>
            Sugerencias automáticas basadas en tu historial reciente (RPE/RIR, cómo te sentiste y tu progreso). No sustituyen el consejo de un entrenador.
          </p>
        </div>
      )}

      <div style={{ padding: '0 16px 16px' }}>
        <button className="gpa-btn gpa-btn-primary gpa-btn-lg" style={{ width: '100%', margin: 0 }} onClick={onFreestyle}>
          <Play size={20} fill="currentColor" /> Iniciar Entrenamiento Libre
        </button>
      </div>

      <div className="gpa-section-head">
        <h2>Tus rutinas</h2>
        <button className="gpa-link-btn" onClick={onNewRoutine}><Plus size={16} /> Nueva</button>
      </div>
      
      {routines.length === 0 && <div className="gpa-empty">Aún no tienes rutinas. Crea una o entrena libre.</div>}

      <div className="gpa-routine-list">
        {routines.map(r => (
          <div className="gpa-routine-card" key={r.id}>
            <div className="gpa-routine-info" onClick={() => onEditRoutine(r)}>
              <div className="gpa-routine-plates">
                {r.exercises.slice(0, 4).map((_, i) => <span key={i} className="mini-plate blue" />)}
              </div>
              <div>
                <div className="gpa-routine-name">{r.name}</div>
                <div className="gpa-routine-sub">{r.exercises.length} ejercicios</div>
              </div>
            </div>
            <div className="gpa-routine-actions">
              <button className="gpa-icon-btn" onClick={() => onStart(r)} aria-label="Iniciar rutina">
                <Play size={18} fill="currentColor" />
              </button>
              {confirmDelete === r.id ? (
                <div className="gpa-confirm-inline">
                  <button className="gpa-mini-btn danger" onClick={() => { onDeleteRoutine(r.id); setConfirmDelete(null); }}>Sí</button>
                  <button className="gpa-mini-btn" onClick={() => setConfirmDelete(null)}>No</button>
                </div>
              ) : (
                <button className="gpa-icon-btn faint" onClick={() => setConfirmDelete(r.id)} aria-label="Eliminar rutina">
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}