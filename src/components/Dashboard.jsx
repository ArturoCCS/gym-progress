import { useMemo, useState } from 'react';
import { Dumbbell, Play, Plus, Trash2, Sparkles, TrendingUp, Moon, ShieldAlert, Repeat, HelpCircle } from 'lucide-react';
import { ask } from '../utils/ask';
import { getRecommendations } from '../utils/recommendations';
import { planFor, todayPlan, days } from '../utils/coach';
import { kgToDisplay } from '../utils/units';
import WeekStrip from './WeekStrip';

const REC_ICON = { increase_weight: TrendingUp, deload: Moon, caution: ShieldAlert, switch_exercise: Repeat, rest: Moon, consistency: Sparkles };

export default function Dashboard({ routines, sessions, exercises, exerciseById, progressIndex, onStart, onFreestyle, onEditRoutine, onNewRoutine, onDeleteRoutine, onOpenHelp, unit, settings, tipCard }) {
  const [allRecs, setAllRecs] = useState(false);
  const [openRec, setOpenRec] = useState(null);
  const today = todayPlan(routines, sessions);
  const firstId = today?.routine.exercises.find(id => exerciseById[id]);
  const first = firstId && planFor(firstId, sessions, today.routine.targets?.[firstId], settings);
  const recommendations = useMemo(
    () => getRecommendations({ exercises, sessions, progressIndex, exerciseById }),
    [exercises, sessions, progressIndex, exerciseById]
  );

  return (
    <div className="gpa-page gpa-dashboard">
      <header className="gpa-header">
        <div className="gpa-brand"><Dumbbell size={22} /><span>SOBRECARGA</span></div>
        <button className="gpa-icon-btn faint" onClick={onOpenHelp} aria-label="Guía rápida"><HelpCircle size={20} /></button>
      </header>

      <div className="gpa-dashboard-grid">
        <main className="gpa-dashboard-main">
          <WeekStrip sessions={sessions} routines={routines} settings={settings} />

          {first && (
            <section className="gpa-today-card">
                <div className="gpa-today-copy">
                  <div className="gpa-eyebrow">{today.inDays ? (today.inDays === 1 ? 'MAÑANA' : `EN ${today.inDays} DÍAS`) : 'HOY TE TOCA'} · {today.last ? `hace ${days(today.last)} días` : 'aún sin hacer'}</div>
                  <h1>{today.routine.name}</h1>
                  <p>Empieza con <b>{exerciseById[firstId].name}</b>: {first.sets.length} series · {first.sets.map(s => s.reps).join(' / ')} reps{first.top > 0 && ` · ${kgToDisplay(first.top, unit)} ${unit}`}</p>
                  <div className="gpa-today-tip">{first.tip}</div>
              </div>
                <button className="gpa-btn gpa-btn-primary" onClick={() => onStart(today.routine)}><Play size={16} fill="currentColor" /> Empezar entrenamiento</button>
            </section>
          )}

          <section className="gpa-routines-section">
            <div className="gpa-section-head">
                <div><div className="gpa-eyebrow">TU PLAN</div><h2>Tus rutinas</h2></div>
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
                      <button className="gpa-icon-btn faint" onClick={async () => { if (await ask({ title: `Eliminar ${r.name}`, text: 'Tu historial se conserva.', no: 'No, conservar', yes: 'Sí, eliminar' })) onDeleteRoutine(r.id); }} aria-label="Eliminar rutina">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))}
            </div>
            <button className="gpa-btn gpa-btn-ghost gpa-btn-lg gpa-freestyle-btn" onClick={onFreestyle}>
                <Play size={18} fill="currentColor" /> Iniciar entrenamiento libre
            </button>
          </section>
        </main>

        <aside className="gpa-dashboard-aside">
          {tipCard}
          {recommendations.length > 0 && (
            <section className="gpa-recommendations">
                <div className="gpa-section-head">
                  <div><div className="gpa-eyebrow">A TU RITMO</div><h2>Para tener en cuenta</h2></div>
                </div>
                <div className="gpa-recommendation-list">
                  {recommendations.slice(0, allRecs ? 5 : 3).map(rec => {
                    const Icon = REC_ICON[rec.type] || Sparkles;
                    return (
                      <button key={rec.id} className="gpa-routine-card gpa-recommendation" aria-expanded={openRec === rec.id} onClick={() => setOpenRec(openRec === rec.id ? null : rec.id)}>
                        <div className="gpa-routine-name"><Icon size={16} />{rec.title}</div>
                        {openRec === rec.id && <div className="gpa-routine-sub">{rec.message}</div>}
                      </button>
                    );
                  })}
                </div>
                {recommendations.length > 3 && <button className="gpa-link-btn" onClick={() => setAllRecs(!allRecs)}>{allRecs ? 'Ver menos' : `Ver ${recommendations.length - 3} más`}</button>}
                <p className="gpa-disclaimer">Sugerencias automáticas basadas en tu historial. No sustituyen el consejo de un entrenador.</p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}