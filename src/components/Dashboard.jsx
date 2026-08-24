import React, { useState } from 'react';
import { Dumbbell, Play, Plus, Trash2 } from 'lucide-react';

export default function Dashboard({ routines, onStart, onFreestyle, onEditRoutine, onNewRoutine, onDeleteRoutine }) {
  const [confirmDelete, setConfirmDelete] = useState(null);

  return (
    <div className="gpa-page">
      <header className="gpa-header">
        <div className="gpa-brand"><Dumbbell size={22} /><span>SOBRECARGA</span></div>
      </header>

      <div style={{ padding: '16px' }}>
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