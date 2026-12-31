import { useState } from 'react';
import { DAYS } from '../utils/profile';
import SetPlanEditor from './SetPlanEditor';
import { ask } from '../utils/ask';
import { ChevronLeft, Plus, Search, Check, Pencil, Trash2, X, ChevronUp, ChevronDown, GripVertical } from 'lucide-react';
import { uid, colorForGroup, MUSCLE_GROUPS } from '../utils/helpers';

export default function RoutineEditor({ routine, exercises, routines, onAddCustomExercise, onUpdateExercise, onDeleteExercise, onCancel, onSave, unit }) {
  const [name, setName] = useState(routine ? routine.name : '');
  const [selected, setSelected] = useState(routine ? [...routine.exercises] : []);
  const [targets, setTargets] = useState(routine?.targets || {});
  const [days, setDays] = useState(routine?.days || []);
  const [query, setQuery] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState('Otros');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editGroup, setEditGroup] = useState('Otros');

  const filtered = exercises.filter(e => e.name.toLowerCase().includes(query.toLowerCase()));
  const exerciseById = Object.fromEntries(exercises.map(e => [e.id, e]));

  function toggle(id) { setSelected(sel => sel.includes(id) ? sel.filter(x => x !== id) : [...sel, id]); }

  function moveSelected(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= selected.length) return;
    setSelected(sel => {
      const next = [...sel];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function startEdit(e, ex) {
    e.stopPropagation();
    setEditingId(ex.id); setEditName(ex.name); setEditGroup(ex.muscleGroup);
  }

  function saveEdit() {
    if (!editName.trim()) return;
    onUpdateExercise(editingId, { name: editName.trim(), muscleGroup: editGroup });
    setEditingId(null);
  }

  async function handleDelete(e, ex) {
    e.stopPropagation();
    const usedElsewhere = (routines || []).filter(r => r.id !== (routine && routine.id) && r.exercises.includes(ex.id));
    if (usedElsewhere.length > 0) {
      window.alert(`"${ex.name}" también se usa en otras rutinas (${usedElsewhere.map(r => r.name).join(', ')}). Quítalo de ahí primero, o edítalo desde la pantalla "Ejercicios".`);
      return;
    }
    if (await ask({ title: 'Eliminar ejercicio', text: `¿Eliminar "${ex.name}" de tu librería de ejercicios? Se quitará de esta rutina.`, no: 'No, conservar', yes: 'Sí, eliminar' })) {
      onDeleteExercise(ex.id);
      setSelected(sel => sel.filter(id => id !== ex.id));
    }
  }

  function handleCreateExercise() {
    if (!newName.trim()) return;
    const ne = onAddCustomExercise(newName.trim(), newGroup);
    setSelected(sel => [...sel, ne.id]);
    setNewName('');
    setShowNew(false);
  }
  
  function handleSave() {
    if (!name.trim() || selected.length === 0) return;
    onSave({ id: routine ? routine.id : uid(), name: name.trim(), exercises: selected, targets, days });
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

        <div className="gpa-routine-sub">Días en que la haces (opcional)</div>
        <div style={{ display: 'flex', gap: 6, margin: '8px 0' }}>
          {DAYS.map(([d, label]) => <button key={d} className={`gpa-chip ${days.includes(d) ? 'active' : ''}`} aria-pressed={days.includes(d)} onClick={() => setDays(days.includes(d) ? days.filter(x => x !== d) : [...days, d])}>{label}</button>)}
        </div>

        {selected.length > 0 && (
          <>
            <div className="gpa-section-head" style={{ marginTop: 16, padding: '0 0 8px' }}>
              <h2>Orden de ejecución ({selected.length})</h2>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 8 }}>
              {selected.map((exId, i) => {
                const ex = exerciseById[exId];
                if (!ex) return null;
                return (
                  <div key={exId}>
                  <div className="gpa-pick-row" style={{ cursor: 'default' }}>
                    <GripVertical size={14} style={{ color: 'var(--text-dim)', flexShrink: 0 }} />
                    <span style={{ fontFamily: 'monospace', fontSize: 12, color: 'var(--text-dim)', width: 16, flexShrink: 0 }}>{i + 1}</span>
                    <span className={`mini-plate ${colorForGroup(ex.muscleGroup)}`} />
                    <div className="gpa-pick-info">
                      <div className="gpa-pick-name">{ex.name}</div>
                    </div>
                    <button className="gpa-icon-btn faint" style={{ width: 30, height: 30 }} disabled={i === 0} onClick={() => moveSelected(i, -1)} aria-label="Subir"><ChevronUp size={16} /></button>
                    <button className="gpa-icon-btn faint" style={{ width: 30, height: 30 }} disabled={i === selected.length - 1} onClick={() => moveSelected(i, 1)} aria-label="Bajar"><ChevronDown size={16} /></button>
                    <button className="gpa-icon-btn faint" style={{ width: 30, height: 30 }} onClick={() => toggle(exId)} aria-label="Quitar de la rutina"><X size={16} /></button>
                  </div>
                  <SetPlanEditor value={targets[exId]} unit={unit} onChange={v => setTargets(t => ({ ...t, [exId]: v }))} />
                  </div>
                );
              })}
            </div>
            <p style={{ color: 'var(--text-dim)', fontSize: 11.5, marginTop: -2, marginBottom: 16 }}>
              Este es el orden por defecto al empezar el entrenamiento — igual podrás cambiarlo o saltar a otro ejercicio sobre la marcha.
            </p>
          </>
        )}

        <div className="gpa-section-head" style={{ marginTop: selected.length ? 0 : 20 }}><h2>Añadir ejercicios</h2></div>
        
        <div className="gpa-search">
          <Search size={16} />
          <input placeholder="Buscar ejercicio…" value={query} onChange={e => setQuery(e.target.value)} />
        </div>
        
        <div className="gpa-exercise-pick-list">
          {filtered.map(ex => {
            const isSel = selected.includes(ex.id);
            if (editingId === ex.id) {
              return (
                <div key={ex.id} className="gpa-new-exercise" style={{ marginTop: 0 }}>
                  <input className="gpa-input" value={editName} onChange={e => setEditName(e.target.value)} autoFocus />
                  <select className="gpa-input" value={editGroup} onChange={e => setEditGroup(e.target.value)}>
                    {MUSCLE_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                  <div className="gpa-row-gap">
                    <button className="gpa-btn gpa-btn-ghost" onClick={() => setEditingId(null)}><X size={16} /> Cancelar</button>
                    <button className="gpa-btn gpa-btn-primary" onClick={saveEdit}><Check size={16} /> Guardar</button>
                  </div>
                </div>
              );
            }
            return (
              <div key={ex.id} className={`gpa-pick-row ${isSel ? 'selected' : ''}`} onClick={() => toggle(ex.id)}>
                <span className={`mini-plate ${colorForGroup(ex.muscleGroup)}`} />
                <div className="gpa-pick-info">
                  <div className="gpa-pick-name">{ex.name}</div>
                  <div className="gpa-pick-group">{ex.muscleGroup}</div>
                </div>
                <button className="gpa-icon-btn faint" onClick={e => startEdit(e, ex)} aria-label="Editar ejercicio"><Pencil size={14} /></button>
                <button className="gpa-icon-btn faint" onClick={e => handleDelete(e, ex)} aria-label="Eliminar ejercicio"><Trash2 size={14} /></button>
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