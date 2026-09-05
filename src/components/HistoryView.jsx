import { useState } from 'react';
import { History as HistoryIcon, Trash2, Pencil, Check, X, Plus } from 'lucide-react';
import { fmtDateLong, fmtClock, emptySet } from '../utils/helpers';
import { FEELINGS } from '../utils/feelings';

function feelingInfo(id) { return FEELINGS.find(f => f.id === id) || null; }

/** Sensación "típica" de la sesión: la más repetida entre los ejercicios que
 * sí la anotaron. Da una idea de un vistazo, sin tener que expandir nada. */
function dominantFeeling(exercisesList) {
  const counts = {};
  for (const e of exercisesList) {
    if (!e.feeling) continue;
    counts[e.feeling] = (counts[e.feeling] || 0) + 1;
  }
  const ids = Object.keys(counts);
  if (!ids.length) return null;
  ids.sort((a, b) => counts[b] - counts[a]);
  return feelingInfo(ids[0]);
}

export default function HistoryView({ sessions, onDelete, onUpdateSession }) {
  const [expanded, setExpanded] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(null); // copia editable de session.exercises

  function startEdit(session) {
    setEditingId(session.id);
    setDraft(JSON.parse(JSON.stringify(session.exercises)));
    setExpanded(session.id);
  }

  function cancelEdit() { setEditingId(null); setDraft(null); }

  function saveEdit(sessionId) {
    onUpdateSession(sessionId, draft);
    setEditingId(null);
    setDraft(null);
  }

  function updateDraftSet(exIdx, setIdx, field, value) {
    setDraft(d => d.map((e, i) => i !== exIdx ? e : {
      ...e,
      sets: e.sets.map((s, j) => j === setIdx ? { ...s, [field]: value } : s),
    }));
  }

  function toggleDraftCompleted(exIdx, setIdx) {
    setDraft(d => d.map((e, i) => i !== exIdx ? e : {
      ...e,
      sets: e.sets.map((s, j) => j === setIdx ? { ...s, completed: !s.completed } : s),
    }));
  }

  function addDraftSet(exIdx) {
    setDraft(d => d.map((e, i) => i !== exIdx ? e : { ...e, sets: [...e.sets, emptySet(e.sets.length + 1)] }));
  }

  function removeDraftSet(exIdx, setIdx) {
    setDraft(d => d.map((e, i) => i !== exIdx ? e : {
      ...e,
      sets: e.sets.filter((_, j) => j !== setIdx).map((s, j) => ({ ...s, setNumber: j + 1 })),
    }));
  }

  function removeDraftExercise(exIdx) {
    if (draft.length <= 1) {
      window.alert('Un entrenamiento necesita al menos un ejercicio. Bórralo desde el historial si quieres eliminarlo entero.');
      return;
    }
    setDraft(d => d.filter((_, i) => i !== exIdx));
  }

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
          const isEditing = editingId === s.id;
          const feeling = dominantFeeling(s.exercises);

          return (
            <div className="gpa-session-card" key={s.id}>
              <div className="gpa-session-head" onClick={() => !isEditing && setExpanded(isOpen ? null : s.id)}>
                <div>
                  <div className="gpa-session-name">{s.routineName}</div>
                  <div className="gpa-session-sub">{fmtDateLong(s.date)}</div>
                </div>
                <div className="gpa-session-stats">
                  <span>{setCount} series</span>
                  <span className="accent-blue">{Math.round(volume)} kg vol.</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {typeof s.durationSeconds === 'number' && fmtClock(s.durationSeconds)}
                    {feeling && <span title={`Cómo te sentiste, en general: ${feeling.label}`}>{feeling.emoji}</span>}
                  </span>
                </div>
              </div>

              {isOpen && !isEditing && (
                <div className="gpa-session-detail">
                  {s.exercises.map((e, i) => {
                    const exFeeling = feelingInfo(e.feeling);
                    return (
                      <div className="gpa-session-ex" key={i}>
                        <div className="gpa-session-ex-name" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {e.exerciseName}
                          {exFeeling && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 500, color: 'var(--text-dim)' }}>
                              {exFeeling.emoji} {exFeeling.label}
                            </span>
                          )}
                        </div>
                        <div className="gpa-session-ex-sets">
                          {e.sets.filter(st => st.completed).map((st, j) => (
                            <span key={j} className="set-pill">
                              {st.weight}kg×{st.reps}
                              {st.rpe != null && <span style={{ color: 'var(--text-dim)' }}> · RPE {st.rpe}</span>}
                              {st.rpe == null && st.rir != null && <span style={{ color: 'var(--text-dim)' }}> · RIR {st.rir}{st.rir === 5 ? '+' : ''}</span>}
                            </span>
                          ))}
                          {e.sets.every(st => !st.completed) && <span className="gpa-pick-group">Sin series completadas</span>}
                        </div>
                      </div>
                    );
                  })}

                  <div className="gpa-row-gap" style={{ marginTop: 12 }}>
                    <button className="gpa-link-btn" onClick={() => startEdit(s)}><Pencil size={14} /> Editar</button>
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

              {isOpen && isEditing && draft && (
                <div className="gpa-session-detail">
                  {draft.map((ex, exIdx) => (
                    <div key={exIdx} style={{ marginTop: 12, paddingTop: exIdx > 0 ? 12 : 0, borderTop: exIdx > 0 ? '1px solid var(--border)' : 'none' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <div className="gpa-session-ex-name" style={{ marginBottom: 0 }}>{ex.exerciseName}</div>
                        <button className="gpa-icon-btn faint" onClick={() => removeDraftExercise(exIdx)} aria-label="Quitar ejercicio de esta sesión"><Trash2 size={14} /></button>
                      </div>

                      {ex.sets.map((st, setIdx) => (
                        <div key={setIdx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 40px 32px', gap: 8, alignItems: 'center', marginBottom: 6 }}>
                          <input type="number" className="gpa-input" style={{ margin: 0, textAlign: 'center', padding: '8px 4px' }} placeholder="kg" value={st.weight} onChange={e => updateDraftSet(exIdx, setIdx, 'weight', e.target.value)} />
                          <input type="number" className="gpa-input" style={{ margin: 0, textAlign: 'center', padding: '8px 4px' }} placeholder="reps" value={st.reps} onChange={e => updateDraftSet(exIdx, setIdx, 'reps', e.target.value)} />
                          <button
                            className={`gpa-checkbox ${st.completed ? 'checked' : ''}`}
                            style={{ margin: '0 auto', width: 26, height: 26, borderRadius: 8 }}
                            onClick={() => toggleDraftCompleted(exIdx, setIdx)}
                            aria-label="Marcar como completada"
                          >
                            {st.completed && <Check size={14} strokeWidth={3} />}
                          </button>
                          <button className="gpa-icon-btn faint" style={{ width: 32, height: 32 }} onClick={() => removeDraftSet(exIdx, setIdx)} aria-label="Quitar serie"><X size={14} /></button>
                        </div>
                      ))}
                      <button className="gpa-link-btn" onClick={() => addDraftSet(exIdx)}><Plus size={14} /> Añadir serie</button>
                    </div>
                  ))}

                  <div className="gpa-row-gap" style={{ marginTop: 16 }}>
                    <button className="gpa-btn gpa-btn-ghost" onClick={cancelEdit}>Cancelar</button>
                    <button className="gpa-btn gpa-btn-primary" onClick={() => saveEdit(s.id)}>Guardar cambios</button>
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
