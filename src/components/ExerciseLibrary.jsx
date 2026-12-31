import { useState } from 'react';
import { ask } from '../utils/ask';
import { Dumbbell, Search, Plus, Pencil, Trash2, Check, X, AlertTriangle } from 'lucide-react';
import { colorForGroup, MUSCLE_GROUPS } from '../utils/helpers';

export default function ExerciseLibrary({ exercises, routines, progressIndex, onCreate, onUpdate, onDelete }) {
  const [query, setQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editGroup, setEditGroup] = useState('Otros');
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState('Otros');
  const [blockedMsg, setBlockedMsg] = useState(null);

  const filtered = exercises
    .filter(e => e.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  function routinesUsing(exId) {
    return routines.filter(r => r.exercises.includes(exId));
  }

  function startEdit(ex) {
    setBlockedMsg(null);
    setEditingId(ex.id);
    setEditName(ex.name);
    setEditGroup(ex.muscleGroup);
  }

  function saveEdit() {
    if (!editName.trim()) return;
    onUpdate(editingId, { name: editName.trim(), muscleGroup: editGroup });
    setEditingId(null);
  }

  async function handleDelete(ex) {
    const usedIn = routinesUsing(ex.id);
    if (usedIn.length > 0) {
      setBlockedMsg(`"${ex.name}" se usa en ${usedIn.length} rutina(s) (${usedIn.map(r => r.name).join(', ')}). Quítalo de esas rutinas antes de eliminarlo.`);
      return;
    }
    const hasHistory = progressIndex[ex.id] && progressIndex[ex.id].history.length > 0;
    const warning = hasHistory
      ? `"${ex.name}" tiene entrenamientos registrados. Seguirán visibles en tu Historial, pero dejará de aparecer en Progreso. ¿Eliminar de la librería igualmente?`
      : `¿Eliminar "${ex.name}" de tu librería de ejercicios?`;
    if (await ask({ title: 'Eliminar ejercicio', text: warning, no: 'No, conservar', yes: 'Sí, eliminar' })) onDelete(ex.id);
  }

  function handleCreate() {
    if (!newName.trim()) return;
    onCreate(newName.trim(), newGroup);
    setNewName(''); setNewGroup('Otros'); setShowNew(false);
  }

  return (
    <div className="gpa-page">
      <header className="gpa-header">
        <div className="gpa-brand"><Dumbbell size={22} /><span>EJERCICIOS</span></div>
      </header>

      <div style={{ padding: '16px' }}>
        <div className="gpa-search" style={{ marginBottom: 8 }}>
          <Search size={16} />
          <input placeholder="Buscar ejercicio…" value={query} onChange={e => setQuery(e.target.value)} />
        </div>

        {!showNew ? (
          <button className="gpa-btn gpa-btn-ghost" style={{ width: '100%', marginBottom: 16, borderStyle: 'dashed' }} onClick={() => setShowNew(true)}>
            <Plus size={18} /> Nuevo ejercicio
          </button>
        ) : (
          <div className="gpa-new-exercise" style={{ marginBottom: 16, marginTop: 0 }}>
            <input className="gpa-input" placeholder="Nombre del ejercicio" value={newName} onChange={e => setNewName(e.target.value)} autoFocus />
            <select className="gpa-input" value={newGroup} onChange={e => setNewGroup(e.target.value)}>
              {MUSCLE_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
            <div className="gpa-row-gap">
              <button className="gpa-btn gpa-btn-ghost" onClick={() => setShowNew(false)}>Cancelar</button>
              <button className="gpa-btn gpa-btn-primary" onClick={handleCreate}>Añadir</button>
            </div>
          </div>
        )}

        {blockedMsg && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', background: 'rgba(239,68,68,0.1)', color: 'var(--danger)', padding: '10px 12px', borderRadius: 10, fontSize: 13, marginBottom: 12 }}>
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{blockedMsg}</span>
          </div>
        )}

        {filtered.length === 0 && <div className="gpa-empty">No hay ejercicios que coincidan.</div>}

        <div className="gpa-exercise-pick-list" style={{ marginBottom: 0 }}>
          {filtered.map(ex => {
            const isEditing = editingId === ex.id;
            if (isEditing) {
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
              <div key={ex.id} className="gpa-pick-row" style={{ cursor: 'default' }}>
                <span className={`mini-plate ${colorForGroup(ex.muscleGroup)}`} />
                <div className="gpa-pick-info">
                  <div className="gpa-pick-name">{ex.name}</div>
                  <div className="gpa-pick-group">{ex.muscleGroup}</div>
                </div>
                <button className="gpa-icon-btn faint" onClick={() => startEdit(ex)} aria-label="Editar ejercicio"><Pencil size={16} /></button>
                <button className="gpa-icon-btn faint" onClick={() => handleDelete(ex)} aria-label="Eliminar ejercicio"><Trash2 size={16} /></button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
