import { useState, useRef } from 'react';
import {
  Plus, Check, X, Timer, Info, Trash2, Search, Minus, ChevronLeft, ChevronRight,
  ChevronUp, ChevronDown, ArrowUpDown, GripVertical,
} from 'lucide-react';
import { emptySet, fmtClock, colorForGroup, MUSCLE_GROUPS, uid } from '../utils/helpers';
import { kgToDisplay, displayToKg, equivalenceLabel } from '../utils/units';
import { SET_TYPES, setTypeInfo } from '../utils/setTypes';
import EffortPicker from './EffortPicker';
import FeelingPrompt from './FeelingPrompt';
import SetTypeInfoModal from './SetTypeInfoModal';
import HScroll from './HScroll';

export default function ActiveWorkout({ workout, exercises, exerciseById, progressIndex, settings, onUpdate, onFinish, onDiscard, onAddCustomExercise }) {
  const [elapsed, setElapsed] = useState(() => Math.floor((Date.now() - workout.startedAt) / 1000));
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [reorderMode, setReorderMode] = useState(false);
  const [showAddEx, setShowAddEx] = useState(false);
  const [searchEx, setSearchEx] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState('Otros');
  const [pendingNav, setPendingNav] = useState(null); // { targetIndex, exerciseName }
  const [showSetTypeInfo, setShowSetTypeInfo] = useState(false);

  const unit = settings.weightUnit;
  const askedFeelingFor = useRef(new Set());

  useState(() => {
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - workout.startedAt) / 1000)), 1000);
    return () => clearInterval(timer);
  });

  const total = workout.exercises.length;
  const clamp = i => Math.max(0, Math.min(total - 1, i));

  function isEntryDone(entry) {
    return entry.sets.length > 0 && entry.sets.every(s => s.completed);
  }
  function hasWorkingSet(entry) {
    return entry.sets.some(s => s.completed && s.type !== 'warmup');
  }

  function updateEntry(index, updater) {
    const nw = { ...workout, exercises: workout.exercises.map((e, i) => i === index ? updater(e) : e) };
    onUpdate(nw);
  }

  function handleAddSet(index) {
    updateEntry(index, e => ({ ...e, sets: [...e.sets, emptySet(e.sets.length + 1)] }));
  }
  function handleRemoveSet(index, setIdx) {
    updateEntry(index, e => ({
      ...e,
      sets: e.sets.filter((_, j) => j !== setIdx).map((s, j) => ({ ...s, setNumber: j + 1 })),
    }));
  }
  function handleUpdateSet(index, setIdx, field, value) {
    updateEntry(index, e => ({ ...e, sets: e.sets.map((s, j) => j === setIdx ? { ...s, [field]: value } : s) }));
  }
  function handleSetEffort(index, setIdx, { rpe, rir }) {
    updateEntry(index, e => ({ ...e, sets: e.sets.map((s, j) => j === setIdx ? { ...s, rpe, rir } : s) }));
  }
  function handleToggleComplete(index, setIdx) {
    const entry = workout.exercises[index];
    const set = entry.sets[setIdx];
    if (!set.weight || !set.reps) return;
    // Marcamos la serie y nos quedamos aquí — nada avanza solo. Así hay
    // tiempo de sobra para anotar RPE/RIR antes de pasar al siguiente
    // ejercicio, que ahora es siempre una decisión explícita del usuario
    // (botón "Ejercicio terminado" / "Siguiente").
    updateEntry(index, e => ({ ...e, sets: e.sets.map((s, j) => j === setIdx ? { ...s, completed: !s.completed } : s) }));
  }

  function handleRemoveExercise(index) {
    const nw = { ...workout, exercises: workout.exercises.filter((_, i) => i !== index) };
    onUpdate(nw);
    setFocusedIndex(i => clamp(i >= index ? i - 1 : i));
  }

  function moveExercise(index, dir) {
    const target = index + dir;
    if (target < 0 || target >= total) return;
    const next = [...workout.exercises];
    [next[index], next[target]] = [next[target], next[index]];
    onUpdate({ ...workout, exercises: next });
    if (focusedIndex === index) setFocusedIndex(target);
    else if (focusedIndex === target) setFocusedIndex(index);
  }

  function handleAddExerciseToWorkout(exId) {
    const ex = exerciseById[exId];
    if (!ex) return;
    const nw = { ...workout, exercises: [...workout.exercises, { entryId: uid(), exerciseId: exId, exerciseName: ex.name, sets: [emptySet(1)], feeling: null }] };
    onUpdate(nw);
    setShowAddEx(false); setSearchEx('');
    setFocusedIndex(nw.exercises.length - 1);
  }
  function handleCreateAndAdd() {
    if (!newName.trim()) return;
    const ne = onAddCustomExercise(newName.trim(), newGroup);
    handleAddExerciseToWorkout(ne.id);
    setShowNewForm(false); setNewName('');
  }

  /** Antes de salir de un ejercicio con series de trabajo hechas y sin
   * feedback, preguntamos cómo se sintió (una sola vez por ejercicio). */
  function requestNavigate(targetIndex) {
    const entry = workout.exercises[focusedIndex];
    if (entry && hasWorkingSet(entry) && !entry.feeling && !askedFeelingFor.current.has(entry.entryId)) {
      setPendingNav({ targetIndex, entryId: entry.entryId, exerciseName: entry.exerciseName, finish: false });
      return;
    }
    if (targetIndex >= 0 && targetIndex < total) setFocusedIndex(targetIndex);
  }

  /** Igual que requestNavigate, pero para cuando el botón de CTA del último
   * ejercicio lleva directo a terminar el entrenamiento en vez de a otro
   * ejercicio — también merece la oportunidad de anotar cómo se sintió. */
  function requestFinish() {
    const entry = workout.exercises[focusedIndex];
    if (entry && hasWorkingSet(entry) && !entry.feeling && !askedFeelingFor.current.has(entry.entryId)) {
      setPendingNav({ targetIndex: null, entryId: entry.entryId, exerciseName: entry.exerciseName, finish: true });
      return;
    }
    onFinish();
  }

  function resolveFeeling(feelingId) {
    if (!pendingNav) return;
    updateEntry(focusedIndex, e => ({ ...e, feeling: feelingId }));
    askedFeelingFor.current.add(pendingNav.entryId);
    const { targetIndex, finish } = pendingNav;
    setPendingNav(null);
    if (finish) onFinish();
    else if (targetIndex >= 0 && targetIndex < total) setFocusedIndex(targetIndex);
  }
  function skipFeeling() {
    if (!pendingNav) return;
    askedFeelingFor.current.add(pendingNav.entryId);
    const { targetIndex, finish } = pendingNav;
    setPendingNav(null);
    if (finish) onFinish();
    else if (targetIndex >= 0 && targetIndex < total) setFocusedIndex(targetIndex);
  }

  const allCompleted = workout.exercises.every(e => e.sets.every(s => s.completed));
  const workingVolume = workout.exercises.reduce((acc, e) =>
    acc + e.sets.filter(s => s.completed && s.type !== 'warmup').reduce((a, s) => a + (parseFloat(s.weight) || 0) * (parseFloat(s.reps) || 0), 0), 0);

  // --- Pantalla: añadir ejercicio ------------------------------------------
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

  const entry = workout.exercises[focusedIndex];
  const past = entry ? progressIndex[entry.exerciseId] : null;
  const entryDone = entry ? isEntryDone(entry) : false;
  const isLastExercise = focusedIndex === total - 1;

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

      {/* Navegador de orden — tocar salta al ejercicio; "Reordenar" cambia el orden por defecto */}
      <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: reorderMode ? 8 : 0 }}>
          <span style={{ fontSize: 11, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Ejercicio {focusedIndex + 1} de {total}
          </span>
          <button className="gpa-link-btn faint" style={{ padding: '4px 6px' }} onClick={() => setReorderMode(m => !m)}>
            <ArrowUpDown size={14} /> {reorderMode ? 'Listo' : 'Reordenar'}
          </button>
        </div>

        {!reorderMode ? (
          <HScroll>
            {workout.exercises.map((e, i) => (
              <button
                key={e.entryId}
                onClick={() => requestNavigate(i)}
                className={`gpa-chip ${i === focusedIndex ? 'active' : ''}`}
                style={isEntryDone(e) && i !== focusedIndex ? { borderColor: 'var(--accent-green)', color: 'var(--accent-green)' } : undefined}
              >
                {isEntryDone(e) && <Check size={12} strokeWidth={3} />}
                {i + 1}. {e.exerciseName}
              </button>
            ))}
          </HScroll>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {workout.exercises.map((e, i) => (
              <div key={e.entryId} className="gpa-pick-row" style={{ cursor: 'default', padding: '8px 10px' }}>
                <GripVertical size={14} style={{ color: 'var(--text-dim)', flexShrink: 0 }} />
                <div className="gpa-pick-info"><div className="gpa-pick-name" style={{ fontSize: 13 }}>{i + 1}. {e.exerciseName}</div></div>
                <button className="gpa-icon-btn faint" style={{ width: 28, height: 28 }} disabled={i === 0} onClick={() => moveExercise(i, -1)}><ChevronUp size={15} /></button>
                <button className="gpa-icon-btn faint" style={{ width: 28, height: 28 }} disabled={i === total - 1} onClick={() => moveExercise(i, 1)}><ChevronDown size={15} /></button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="gpa-scroll" style={{ paddingBottom: 110 }}>
        {entry && (
          <div style={{ padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--accent-blue)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.exerciseName}</h3>
                {entryDone && (
                  <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 700, color: 'var(--accent-green)', background: 'rgba(16,185,129,0.12)', padding: '3px 8px', borderRadius: 999 }}>
                    <Check size={11} strokeWidth={3} /> Listo
                  </span>
                )}
              </div>
              <button className="gpa-icon-btn faint" style={{ flexShrink: 0 }} onClick={() => handleRemoveExercise(focusedIndex)}><Trash2 size={16} /></button>
            </div>

            {past && past.lastSets && past.lastSets.length > 0 && (
              <div style={{ fontSize: 12, color: 'var(--text-dim)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6, background: 'var(--bg)', padding: '8px 12px', borderRadius: 8 }}>
                <Info size={14} style={{ flexShrink: 0 }} />
                <span>
                  Última vez: {past.lastSets.map(s => `${kgToDisplay(s.weight, unit)}${unit}×${s.reps}`).join(', ')}
                  {past.bestWeight > 0 && <> · Mejor: {kgToDisplay(past.bestWeight, unit)}{unit}</>}
                </span>
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '52px 1fr 1fr 40px', gap: 8, alignItems: 'center', padding: '0 10px', marginBottom: 6 }}>
              <button
                onClick={() => setShowSetTypeInfo(true)}
                style={{ display: 'flex', alignItems: 'center', gap: 3, background: 'none', border: 'none', padding: 0, color: 'var(--text-dim)', fontSize: 10.5, fontWeight: 600 }}
              >
                Tipo <Info size={11} />
              </button>
              <span style={{ fontSize: 10.5, color: 'var(--text-dim)', fontWeight: 600, textAlign: 'center' }}>{unit}</span>
              <span style={{ fontSize: 10.5, color: 'var(--text-dim)', fontWeight: 600, textAlign: 'center' }}>reps</span>
              <span />
            </div>

            {entry.sets.map((set, setIdx) => {
              const typeInfo = setTypeInfo(set.type);
              const equiv = set.weight ? equivalenceLabel(set.weight, unit) : null;
              return (
                <div
                  key={setIdx}
                  style={{
                    marginBottom: 10, padding: 10, borderRadius: 12,
                    border: `1px solid ${set.completed ? 'var(--accent-green)' : 'var(--border)'}`,
                    background: set.type === 'warmup' ? 'rgba(6,182,212,0.06)' : 'transparent',
                  }}
                >
                  <div style={{ display: 'grid', gridTemplateColumns: '52px 1fr 1fr 40px', gap: 8, alignItems: 'center' }}>
                    <select
                      value={set.type}
                      onChange={e => handleUpdateSet(focusedIndex, setIdx, 'type', e.target.value)}
                      disabled={set.completed}
                      style={{
                        fontSize: 11, fontWeight: 700, borderRadius: 8, padding: '6px 2px', textAlign: 'center',
                        border: `1px solid var(--plate-${typeInfo.color})`, color: `var(--plate-${typeInfo.color})`,
                        background: 'transparent',
                      }}
                      title={typeInfo.label}
                    >
                      {SET_TYPES.map(t => <option key={t.id} value={t.id}>{t.short}</option>)}
                    </select>

                    <div>
                      <input
                        type="number" inputMode="decimal" className="gpa-input"
                        style={{ margin: 0, textAlign: 'center', padding: '10px 4px', backgroundColor: set.completed ? 'var(--bg)' : 'var(--card-bg)' }}
                        placeholder={unit}
                        value={kgToDisplay(set.weight, unit)}
                        onChange={e => handleUpdateSet(focusedIndex, setIdx, 'weight', displayToKg(e.target.value, unit))}
                        disabled={set.completed}
                      />
                      {equiv && <div style={{ fontSize: 10, color: 'var(--text-dim)', textAlign: 'center', marginTop: 2 }}>{equiv}</div>}
                    </div>

                    <input
                      type="number" inputMode="numeric" className="gpa-input"
                      style={{ margin: 0, textAlign: 'center', padding: '10px 4px', backgroundColor: set.completed ? 'var(--bg)' : 'var(--card-bg)' }}
                      placeholder="reps"
                      value={set.reps}
                      onChange={e => handleUpdateSet(focusedIndex, setIdx, 'reps', e.target.value)}
                      disabled={set.completed}
                    />

                    <button
                      className={`gpa-checkbox ${set.completed ? 'checked' : ''}`}
                      style={{ margin: '0 auto', width: 28, height: 28, borderRadius: 8, border: `2px solid ${set.completed ? 'var(--accent-green)' : 'var(--border)'}`, backgroundColor: set.completed ? 'var(--accent-green)' : 'transparent' }}
                      onClick={() => handleToggleComplete(focusedIndex, setIdx)}
                    >
                      {set.completed && <Check size={16} strokeWidth={3} color="white" />}
                    </button>
                  </div>

                  {set.completed && set.type !== 'warmup' && (
                    <EffortPicker
                      method={settings.effortMethod}
                      rpe={set.rpe}
                      rir={set.rir}
                      onChange={val => handleSetEffort(focusedIndex, setIdx, val)}
                    />
                  )}
                </div>
              );
            })}

            <div className="gpa-row-gap" style={{ marginTop: 4 }}>
              <button className="gpa-link-btn" style={{ justifyContent: 'center', flex: 1 }} onClick={() => handleAddSet(focusedIndex)}>
                <Plus size={16} /> Añadir serie
              </button>
              {entry.sets.length > 1 && (
                <button className="gpa-link-btn faint" style={{ justifyContent: 'center', flex: 1 }} onClick={() => handleRemoveSet(focusedIndex, entry.sets.length - 1)}>
                  <Minus size={16} /> Quitar última
                </button>
              )}
            </div>

            <div style={{ marginTop: 20 }}>
              {entryDone && (
                <button
                  className="gpa-cta-done"
                  style={{ marginBottom: 12 }}
                  onClick={() => isLastExercise ? requestFinish() : requestNavigate(focusedIndex + 1)}
                >
                  <Check size={18} strokeWidth={3} />
                  {isLastExercise ? 'Ejercicio terminado — Ir a Terminar entrenamiento' : 'Ejercicio terminado — Siguiente'}
                </button>
              )}
              <div className="gpa-row-gap">
                <button className="gpa-btn gpa-btn-ghost" style={{ flex: 1 }} disabled={focusedIndex === 0} onClick={() => requestNavigate(focusedIndex - 1)}>
                  <ChevronLeft size={16} /> Anterior
                </button>
                {!entryDone && (
                  <button className="gpa-btn gpa-btn-ghost" style={{ flex: 1 }} disabled={isLastExercise} onClick={() => requestNavigate(focusedIndex + 1)}>
                    Siguiente <ChevronRight size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div style={{ padding: '0 16px' }}>
          <button className="gpa-btn gpa-btn-ghost" style={{ width: '100%', marginBottom: 24, borderStyle: 'dashed' }} onClick={() => setShowAddEx(true)}>
            <Plus size={18} /> Añadir ejercicio
          </button>

          <div style={{ textAlign: 'center', borderTop: '1px solid var(--border)', paddingTop: 24 }}>
            <button className="gpa-link-btn faint" style={{ margin: '0 auto' }} onClick={() => { if (window.confirm('¿Descartar el entrenamiento? No se guardará.')) onDiscard(); }}>
              <Trash2 size={16} /> Descartar Entrenamiento
            </button>
          </div>
        </div>
      </div>

      <div className="gpa-bottom-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ color: 'var(--text-dim)', fontSize: 13 }}>Volumen de trabajo:</span>
        <span className="accent-blue" style={{ fontSize: 16 }}>{Math.round(kgToDisplay(workingVolume, unit))} {unit}</span>
      </div>

      {pendingNav && (
        <FeelingPrompt exerciseName={pendingNav.exerciseName} onPick={resolveFeeling} onSkip={skipFeeling} />
      )}
      {showSetTypeInfo && <SetTypeInfoModal onClose={() => setShowSetTypeInfo(false)} />}
    </div>
  );
}
