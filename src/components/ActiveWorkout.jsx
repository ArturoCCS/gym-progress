import React, { useState, useEffect } from 'react';
import { Plus, Check, X, Timer, Info, Trash2, Search } from 'lucide-react';
import { emptySet, fmtClock, colorForGroup, uid, MUSCLE_GROUPS } from '../utils/helpers';

export default function ActiveWorkout({ workout, exercises, exerciseById, progressIndex, onUpdate, onFinish, onDiscard, onAddCustomExercise }) {
  const [elapsed, setElapsed] = useState(Math.floor((Date.now() - workout.startedAt) / 1000));
  const [showAddEx, setShowAddEx] = useState(false);
  const [searchEx, setSearchEx] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState('Otros');

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed(Math.floor((Date.now() - workout.startedAt) / 1000));
    }, 1000);
    return () => clearInterval(timer);
  }, [workout.startedAt]);

  const handleAddSet = (exIdx) => {
    const nw = { ...workout };
    const ex = nw.exercises[exIdx];
    ex.sets.push(emptySet(ex.sets.length + 1));
    onUpdate(nw);
  };

  const handleUpdateSet = (exIdx, setIdx, field, val) => {
    const nw = { ...workout };
    nw.exercises[exIdx].sets[setIdx][field] = val;
    onUpdate(nw);
  };

  const handleRemoveSet = (exIdx, setIdx) => {
    const nw = { ...workout };
    nw.exercises[exIdx].sets.splice(setIdx, 1);
    nw.exercises[exIdx].sets.forEach((s, i) => s.setNumber = i + 1);
    onUpdate(nw);
  };

  const handleRemoveExercise = (exIdx) => {
    const nw = { ...workout };
    nw.exercises.splice(exIdx, 1);
    onUpdate(nw);
  };

  const handleAddExerciseToWorkout = (exId) => {
    const ex = exerciseById[exId];
    if (!ex) return;
    const nw = { ...workout };
    nw.exercises.push({ exerciseId: exId, exerciseName: ex.name, sets: [emptySet(1)] });
    onUpdate(nw);
    setShowAddEx(false);
    setSearchEx('');
  };

  const handleCreateAndAdd = () => {
    if (!newName.trim()) return;
    const ne = onAddCustomExercise(newName.trim(), newGroup);
    handleAddExerciseToWorkout(ne.id);
    setShowNewForm(false);
    setNewName('');
  };

  const allCompleted = workout.exercises.every(e => e.sets.every(s => s.completed));
  const totalVolume = workout.exercises.reduce((acc, e) => acc + e.sets.filter(s => s.completed).reduce((a, s) => a + (parseFloat(s.weight) || 0) * (parseFloat(s.reps) || 0), 0), 0);

  if (showAddEx) {
    const filtered = exercises.filter(e => e.name.toLowerCase().includes(searchEx.toLowerCase()));
    return (
      <div className="gpa-page gpa-fullscreen">
        <header className="gpa-header">
          <button className="gpa-icon-btn" onClick={() => setShowAddEx(false)}><X size={22} /></button>
          <span className="gpa-header-title">Añadir Ejercicio</span>
          <span style={{ width: 40 }} />
        </header>
        <div className="gpa-scroll">
          <div className="gpa-search">
            <Search size={16} />
            <input placeholder="Buscar ejercicio…" value={searchEx} onChange={e => setSearchEx(e.target.value)} />
          </div>
          <div className="gpa-exercise-pick-list">
            {filtered.map(ex => (
              <div key={ex.id} className="gpa-pick-row" onClick={() => handleAddExerciseToWorkout(ex.id)}>
                <span className={`mini-plate ${colorForGroup(ex.muscleGroup)}`} />
                <div className="gpa-pick-info">
                  <div className="gpa-pick-name">{ex.name}</div>
                  <div className="gpa-pick-group">{ex.muscleGroup}</div>
                </div>
                <Plus size={18} color="var(--accent-blue)" />
              </div>
            ))}
          </div>
          {!showNewForm ? (
            <button className="gpa-link-btn" onClick={() => setShowNewForm(true)}><Plus size={16} /> Crear ejercicio nuevo</button>
          ) : (
            <div className="gpa-new-exercise">
              <input className="gpa-input" placeholder="Nombre del ejercicio" value={newName} onChange={e => setNewName(e.target.value)} />
              <select className="gpa-input" value={newGroup} onChange={e => setNewGroup(e.target.value)}>
                {MUSCLE_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
              <div className="gpa-row-gap">
                <button className="gpa-btn gpa-btn-ghost" onClick={() => setShowNewForm(false)}>Cancelar</button>
                <button className="gpa-btn gpa-btn-primary" onClick={handleCreateAndAdd}>Añadir</button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="gpa-page gpa-fullscreen">
      <header className="gpa-header" style={{ padding: '12px 16px' }}>
        <div>
          <div className="gpa-header-title">{workout.routineName}</div>
          <div style={{ fontSize: 13, color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600, marginTop: 4 }}>
            <Timer size={14} /> {fmtClock(elapsed)}
          </div>
        </div>
        <button className={`gpa-btn gpa-btn-primary ${allCompleted ? '' : 'gpa-btn-ghost'}`} style={{ padding: '8px 16px' }} onClick={onFinish}>
          Terminar
        </button>
      </header>

      <div className="gpa-scroll" style={{ paddingBottom: 100 }}>
        {workout.exercises.map((ex, exIdx) => {
          const past = progressIndex[ex.exerciseId];
          return (
            <div key={exIdx} className="gpa-routine-card" style={{ flexDirection: 'column', alignItems: 'stretch', padding: '16px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: 'var(--accent-blue)' }}>{ex.exerciseName}</h3>
                <button className="gpa-icon-btn faint" onClick={() => handleRemoveExercise(exIdx)}><X size={18} /></button>
              </div>
              
              {past && past.lastSets && past.lastSets.length > 0 && (
                <div style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg)', padding: '8px 12px', borderRadius: 8 }}>
                  <Info size={14} />
                  <span>Última vez: {past.lastSets.map(s => `${s.weight}kg×${s.reps}`).join(', ')}</span>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '30px 1fr 1fr 40px', gap: 8, marginBottom: 8, fontSize: 12, color: 'var(--text-dim)', fontWeight: 600, textAlign: 'center' }}>
                <div>Set</div>
                <div>kg</div>
                <div>Reps</div>
                <div><Check size={14} /></div>
              </div>

              {ex.sets.map((set, setIdx) => (
                <div key={setIdx} style={{ display: 'grid', gridTemplateColumns: '30px 1fr 1fr 40px', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ textAlign: 'center', fontWeight: 600, color: set.completed ? 'var(--accent-green)' : 'var(--text)' }}>{set.setNumber}</div>
                  <input type="number" className="gpa-input" style={{ margin: 0, textAlign: 'center', padding: '10px 4px', backgroundColor: set.completed ? 'var(--bg)' : 'var(--card-bg)' }} placeholder="0" value={set.weight} onChange={e => handleUpdateSet(exIdx, setIdx, 'weight', e.target.value)} disabled={set.completed} />
                  <input type="number" className="gpa-input" style={{ margin: 0, textAlign: 'center', padding: '10px 4px', backgroundColor: set.completed ? 'var(--bg)' : 'var(--card-bg)' }} placeholder="0" value={set.reps} onChange={e => handleUpdateSet(exIdx, setIdx, 'reps', e.target.value)} disabled={set.completed} />
                  
                  <button 
                    className={`gpa-checkbox ${set.completed ? 'checked' : ''}`} 
                    style={{ margin: '0 auto', width: 28, height: 28, borderRadius: 8, border: `2px solid ${set.completed ? 'var(--accent-green)' : 'var(--border)'}`, backgroundColor: set.completed ? 'var(--accent-green)' : 'transparent' }}
                    onClick={() => {
                      if (!set.weight || !set.reps) return;
                      handleUpdateSet(exIdx, setIdx, 'completed', !set.completed);
                    }}
                  >
                    {set.completed && <Check size={16} strokeWidth={3} color="white" />}
                  </button>
                </div>
              ))}

              <button className="gpa-link-btn" style={{ marginTop: 12, justifyContent: 'center', width: '100%' }} onClick={() => handleAddSet(exIdx)}>
                <Plus size={16} /> Añadir serie
              </button>
            </div>
          );
        })}

        <button className="gpa-btn gpa-btn-ghost" style={{ width: '100%', marginBottom: 24, borderStyle: 'dashed' }} onClick={() => setShowAddEx(true)}>
          <Plus size={18} /> Añadir ejercicio
        </button>

        <div style={{ textAlign: 'center', borderTop: '1px solid var(--border)', paddingTop: 24 }}>
          <button className="gpa-link-btn faint" style={{ margin: '0 auto' }} onClick={() => { if(window.confirm('¿Descartar el entrenamiento? No se guardará.')) onDiscard(); }}>
            <Trash2 size={16} /> Descartar Entrenamiento
          </button>
        </div>
      </div>
      
      <div className="gpa-bottom-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ color: 'var(--text-dim)', fontSize: 13 }}>Volumen Total:</span>
        <span className="accent-blue" style={{ fontSize: 16 }}>{Math.round(totalVolume)} kg</span>
      </div>
    </div>
  );
}