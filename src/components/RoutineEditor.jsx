import React, { useState } from 'react';
import { ChevronLeft, Plus, Search, Check } from 'lucide-react';
import { uid, colorForGroup, MUSCLE_GROUPS } from '../utils/helpers';

export default function RoutineEditor({ routine, exercises, onAddCustomExercise, onCancel, onSave }) {
  const [name, setName] = useState(routine ? routine.name : '');
  const [selected, setSelected] = useState(routine ? [...routine.exercises] : []);
  const [query, setQuery] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState('Otros');

  const filtered = exercises.filter(e => e.name.toLowerCase().includes(query.toLowerCase()));

  function toggle(id) { setSelected(sel => sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id]); }
  
  function handleCreateExercise() {
    if (!newName.trim()) return;
    const ne = onAddCustomExercise(newName.trim(), newGroup);
    setSelected(sel => [...sel, ne.id]);
    setNewName('');
    setShowNew(false);
  }
  
  function handleSave() {
    if (!name.trim() || selected.length === 0) return;
    onSave({ id: routine ? routine.id : uid(), name: name.trim(), exercises: selected });
  }

  return (
    <div className="gpa-page gpa-fullscreen">
      <header className="gpa-header">
        <button className="gpa-icon-btn" onClick={onCancel}><ChevronLeft size={22} /></button>
        <span className="gpa-header-title">{routine ? 'Editar Rutina' : 'Nueva Rutina'}</span>
        <span style={{ width: 40 }} />
      </header>
      <div className="gpa-scroll">
        <input className="gpa-input" placeholder="Nombre de la rutina (ej. Día A - Torso)" value={name} onChange={e => setName(e.target.value)} />
        <div className="gpa-section-head" style={{ marginTop: 20 }}><h2>Ejercicios ({selected.length})</h2></div>
        
        <div className="gpa-search">
          <Search size={16} />
          <input placeholder="Buscar ejercicio…" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        
        <div className="gpa-exercise-pick-list">
          {filtered.map(ex => {
            const isSel = selected.includes(ex.id);
            return (
              <div key={ex.id} className={`gpa-pick-row ${isSel ? 'selected' : ''}`} onClick={() => toggle(ex.id)}>
                <span className={`mini-plate ${colorForGroup(ex.muscleGroup)}`} />
                <div className="gpa-pick-info">
                  <div className="gpa-pick-name">{ex.name}</div>
                  <div className="gpa-pick-group">{ex.muscleGroup}</div>
                </div>
                <div className={`gpa-checkbox ${isSel ? 'checked' : ''}`}>{isSel && <Check size={14} strokeWidth={3} />}</div>
              </div>
            );
          })}
        </div>
        
        {!showNew ? (
          <button className="gpa-link-btn" style={{ marginTop: 10 }} onClick={() => setShowNew(true)}><Plus size={16} /> Crear ejercicio nuevo</button>
        ) : (
          <div className="gpa-new-exercise">
            <input className="gpa-input" placeholder="Nombre del ejercicio" value={newName} onChange={e => setNewName(e.target.value)} />
            <select className="gpa-input" value={newGroup} onChange={e => setNewGroup(e.target.value)}>
              {MUSCLE_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
            <div className="gpa-row-gap">
              <button className="gpa-btn gpa-btn-ghost" onClick={() => setShowNew(false)}>Cancelar</button>
              <button className="gpa-btn gpa-btn-primary" onClick={handleCreateExercise}>Añadir</button>
            </div>
          </div>
        )}
      </div>
      <div className="gpa-bottom-bar">
        <button className="gpa-btn gpa-btn-primary gpa-btn-lg" disabled={!name.trim() || selected.length === 0} onClick={handleSave}>Guardar Rutina</button>
      </div>
    </div>
  );
}