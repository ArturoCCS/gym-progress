import React, { useState } from 'react';
import { History as HistoryIcon, Trash2 } from 'lucide-react';
import { fmtDateLong, fmtClock } from '../utils/helpers';

export default function HistoryView({ sessions, onDelete }) {
  const [expanded, setExpanded] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  return (
    <div className="gpa-page">
      <header className="gpa-header">
        <div className="gpa-brand"><HistoryIcon size={20} /><span>HISTORIAL</span></div>
      </header>
      
      {sessions.length === 0 && <div className="gpa-empty">Todavía no has guardado ningún entrenamiento.</div>}
      
      <div className="gpa-session-list">
        {sessions.map(s => {
          const volume = s.exercises.reduce((acc, e) => acc + e.sets.filter(st => st.completed).reduce((a, st) => a + (parseFloat(st.weight) || 0) * (parseFloat(st.reps) || 0), 0), 0);
          const setCount = s.exercises.reduce((acc, e) => acc + e.sets.filter(st => st.completed).length, 0);
          const isOpen = expanded === s.id;

          return (
            <div className="gpa-session-card" key={s.id}>
              <div className="gpa-session-head" onClick={() => setExpanded(isOpen ? null : s.id)}>
                <div>
                  <div className="gpa-session-name">{s.routineName}</div>
                  <div className="gpa-session-sub">{fmtDateLong(s.date)}</div>
                </div>
                <div className="gpa-session-stats">
                  <span>{setCount} series</span>
                  <span className="accent-blue">{Math.round(volume)} kg vol.</span>
                  {typeof s.durationSeconds === 'number' && <span>{fmtClock(s.durationSeconds)}</span>}
                </div>
              </div>
              
              {isOpen && (
                <div className="gpa-session-detail">
                  {s.exercises.map((e, i) => (
                    <div className="gpa-session-ex" key={i}>
                      <div className="gpa-session-ex-name">{e.exerciseName}</div>
                      <div className="gpa-session-ex-sets">
                        {e.sets.filter(st => st.completed).map((st, j) => <span key={j} className="set-pill">{st.weight}kg×{st.reps}</span>)}
                        {e.sets.every(st => !st.completed) && <span className="gpa-pick-group">Sin series completadas</span>}
                      </div>
                    </div>
                  ))}
                  
                  <div className="gpa-row-gap" style={{ marginTop: 10 }}>
                    {confirmDelete === s.id ? (
                      <>
                        <span style={{ color: 'var(--text-dim)', fontSize: 13, alignSelf: 'center' }}>¿Eliminar sesión?</span>
                        <button className="gpa-mini-btn danger" onClick={() => { onDelete(s.id); setConfirmDelete(null); }}>Sí</button>
                        <button className="gpa-mini-btn" onClick={() => setConfirmDelete(null)}>No</button>
                      </>
                    ) : (
                      <button className="gpa-link-btn faint" onClick={() => setConfirmDelete(s.id)}><Trash2 size={14} /> Eliminar</button>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}