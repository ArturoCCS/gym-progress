import { useState, useRef, useEffect } from 'react';
import {
  Plus, Check, X, Timer, Info, Trash2, Search, Minus, Copy, Trophy,
  ChevronUp, ChevronDown, ArrowUpDown, GripVertical,
} from 'lucide-react';
import { emptySet, fmtClock, colorForGroup, MUSCLE_GROUPS, uid } from '../utils/helpers';
import { kgToDisplay, displayToKg, equivalenceLabel } from '../utils/units';
import { SET_TYPES, setTypeInfo } from '../utils/setTypes';
import EffortPicker from './EffortPicker';
import FeelingPrompt from './FeelingPrompt';
import SetTypeInfoModal from './SetTypeInfoModal';
import { ask } from '../utils/ask';
import { injuryFor } from '../utils/profile';
import WorkoutBar from './WorkoutBar';
import ExerciseExtras from './ExerciseExtras';
import HScroll from './HScroll';
import LogModes from './LogModes';
import Tutorial from './Tutorial';
import { planFor, goalOf } from '../utils/coach';

const restUntil = seconds => ({ endsAt: Date.now() + seconds * 1000, total: seconds });

export default function ActiveWorkout({ workout, exercises, exerciseById, progressIndex, settings, onUpdate, onFinish, onDiscard, onAddCustomExercise, sessions, routine, onUpdateSettings }) {
  const [elapsed, setElapsed] = useState(() => Math.floor((Date.now() - workout.startedAt) / 1000));
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [reorderMode, setReorderMode] = useState(false);
  const [showAddEx, setShowAddEx] = useState(false);
  const [picked, setPicked] = useState([]);
  const [group, setGroup] = useState('');
  const [rest, setRest] = useState({ endsAt: null, total: 90 });
  const [searchEx, setSearchEx] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState('Otros');
  const [pendingNav, setPendingNav] = useState(null); // { targetIndex, exerciseName }
  const [showSetTypeInfo, setShowSetTypeInfo] = useState(false);

  const unit = settings.weightUnit;
  const askedFeelingFor = useRef(new Set());
  const finishLock = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => setElapsed(Math.floor((Date.now() - workout.startedAt) / 1000)), 1000);
    return () => clearInterval(timer);
  }, [workout.startedAt]);

  const mode = settings.logMode || 'lista';

  const total = workout.exercises.length;
  const clamp = i => Math.max(0, Math.min(total - 1, i));

  function isEntryDone(entry) {
    return entry.sets.length > 0 && entry.sets.every(s => s.completed);
  }
  function hasWorkingSet(entry) {
    return settings.effortMethod !== 'none' && entry.sets.some(s => s.completed && s.type !== 'warmup');
  }

  const linked = j => routine?.targets?.[workout.exercises[j]?.exerciseId]?.superset && workout.exercises[j + 1];

  function startRest(j) {
    const seconds = +routine?.targets?.[workout.exercises[j]?.exerciseId]?.rest || +settings.rest || goalOf(settings).rest;
    setRest(restUntil(seconds));
  }

  function updateEntry(index, updater) {
    const next = updater(workout.exercises[index]);
    const doneCount = e => e.sets.filter(s => s.completed).length;
    // El descanso arranca solo al marcar una serie; en superserie, al terminar la vuelta.
    if (doneCount(next) > doneCount(workout.exercises[index]) && !linked(index)) startRest(index);
    onUpdate({ ...workout, exercises: workout.exercises.map((e, i) => i === index ? next : e) });
  }
  const partner = linked(focusedIndex) ? focusedIndex + 1 : focusedIndex > 0 && linked(focusedIndex - 1) ? focusedIndex - 1 : null;

  function patchSets(filter, changes) {
    // En superserie guiada, sin preguntas de esfuerzo, se pasa solo al otro ejercicio.
    if (mode === 'guiado' && settings.effortMethod === 'none' && partner !== null && workout.exercises[partner].sets.some(s => !s.completed)
      && workout.exercises[focusedIndex].sets.some((s, j) => filter(s, j) && changes(s).completed)) setFocusedIndex(partner);
    updateEntry(focusedIndex, e => ({ ...e, sets: e.sets.map((s, j) => filter(s, j) ? { ...s, ...changes(s) } : s) }));
  }

  function handleAddSet(index) {
    updateEntry(index, e => ({ ...e, sets: [...e.sets, { ...emptySet(e.sets.length + 1), weight: e.sets.at(-1)?.weight ?? '', reps: e.sets.at(-1)?.reps ?? '' }] }));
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

  function addMany(list) {
    if (!list.length) return;
    const added = list.map(ex => ({ entryId: uid(), exerciseId: ex.id, exerciseName: ex.name, feeling: null,
      sets: planFor(ex.id, sessions, {}, settings).sets.map((s, i) => ({ ...emptySet(i + 1), ...s })) }));
    onUpdate({ ...workout, exercises: [...workout.exercises, ...added] });
    setShowAddEx(false); setSearchEx(''); setPicked([]);
    setFocusedIndex(workout.exercises.length);
  }
  function handleCreateAndAdd() {
    if (!newName.trim()) return;
    addMany([onAddCustomExercise(newName.trim(), newGroup)]);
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
  async function requestFinish() {
    if (finishLock.current || pendingNav) return;
    finishLock.current = true;
    try {
      const completedCount = workout.exercises.reduce((count, exercise) => count + exercise.sets.filter(set => set.completed && set.type !== 'warmup').length, 0);
      const pendingCount = workout.exercises.reduce((count, exercise) => count + exercise.sets.filter(set => !set.completed && set.type !== 'warmup').length, 0);
      if (!completedCount) {
        if (await ask({ title: 'No hay series registradas', text: 'Si terminas ahora, este entrenamiento no se guardará en tu historial.', no: 'Seguir entrenando', yes: 'Descartar entrenamiento' })) onDiscard();
        return;
      }
      if (pendingCount && !await ask({ title: '¿Terminar ahora?', text: `Quedan ${pendingCount} serie${pendingCount === 1 ? '' : 's'} sin marcar. Solo se guardarán las series que ya marcaste.`, no: 'Seguir entrenando', yes: 'Terminar y guardar' })) return;

      const entry = workout.exercises[focusedIndex];
      if (entry && hasWorkingSet(entry) && !entry.feeling && !askedFeelingFor.current.has(entry.entryId)) {
        setPendingNav({ targetIndex: null, entryId: entry.entryId, exerciseName: entry.exerciseName, finish: true });
        return;
      }
      await onFinish(workout);
    } finally {
      finishLock.current = false;
    }
  }

  function resolveFeeling(feelingId) {
    if (!pendingNav) return;
    const updatedWorkout = {
      ...workout,
      exercises: workout.exercises.map((e, i) => i === focusedIndex ? { ...e, feeling: feelingId } : e),
    };
    onUpdate(updatedWorkout);
    askedFeelingFor.current.add(pendingNav.entryId);
    const { targetIndex, finish } = pendingNav;
    setPendingNav(null);
    if (finish) onFinish(updatedWorkout);
    else if (targetIndex >= 0 && targetIndex < total) setFocusedIndex(targetIndex);
  }
  function skipFeeling() {
    if (!pendingNav) return;
    askedFeelingFor.current.add(pendingNav.entryId);
    const { targetIndex, finish } = pendingNav;
    setPendingNav(null);
    if (finish) onFinish(workout);
    else if (targetIndex >= 0 && targetIndex < total) setFocusedIndex(targetIndex);
  }

  const allCompleted = workout.exercises.every(e => e.sets.every(s => s.completed));
  // --- Pantalla: añadir ejercicio ------------------------------------------
  if (showAddEx) {
    const filtered = exercises.filter(e => e.name.toLowerCase().includes(searchEx.toLowerCase()) && (!group || e.muscleGroup === group));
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
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '10px 0' }}>
            {['', ...MUSCLE_GROUPS].map(g => <button key={g} className={`gpa-chip ${group === g ? 'active' : ''}`} onClick={() => setGroup(g)}>{g || 'Todos'}</button>)}
          </div>
          <div className="gpa-exercise-pick-list">
            {filtered.map(ex => (
              <div key={ex.id} className={`gpa-pick-row ${picked.includes(ex.id) ? 'selected' : ''}`} role="checkbox" aria-checked={picked.includes(ex.id)} onClick={() => setPicked(picked.includes(ex.id) ? picked.filter(x => x !== ex.id) : [...picked, ex.id])}>
                <span className={`mini-plate ${colorForGroup(ex.muscleGroup)}`} />
                <div className="gpa-pick-info">
                  <div className="gpa-pick-name">{ex.name}</div>
                  <div className="gpa-pick-group">{ex.muscleGroup}</div>
                </div>
                <span style={{ color: 'var(--accent-blue)', fontWeight: 800 }}>{picked.includes(ex.id) ? picked.indexOf(ex.id) + 1 : '○'}</span>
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
        {picked.length > 0 && (
          <div className="gpa-bottom-bar">
            <button className="gpa-btn gpa-btn-primary" style={{ width: '100%' }} onClick={() => addMany(picked.map(id => exerciseById[id]).filter(Boolean))}>Añadir {picked.length}</button>
          </div>
        )}
      </div>
    );
  }

  const entry = workout.exercises[focusedIndex];
  const past = entry ? progressIndex[entry.exerciseId] : null;
  const entryDone = entry ? isEntryDone(entry) : false;
  const isLastExercise = focusedIndex === total - 1;

  const coach = entry ? planFor(entry.exerciseId, sessions, routine?.targets?.[entry.exerciseId], settings) : null;
  const lastSets = past?.lastSets || [];
  const canCopyLastPerformance = entry?.sets.some(s => !s.completed && s.type !== 'warmup') && lastSets.length > 0;

  function copyLastPerformance() {
    if (!canCopyLastPerformance) return;
    let workingSetIndex = 0;
    updateEntry(focusedIndex, current => ({
      ...current,
      sets: current.sets.map(set => {
        if (set.completed || set.type === 'warmup') return set;
        const previous = lastSets[workingSetIndex++];
        return previous ? { ...set, weight: previous.weight, reps: previous.reps } : set;
      }),
    }));
  }

  return (
    <div className="gpa-page gpa-fullscreen">
      <header className="gpa-header gpa-active-workout-header" style={{ padding: '12px 16px' }}>
        <div>
          <div className="gpa-header-title">{workout.routineName}</div>
          <div style={{ fontSize: 13, color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600, marginTop: 4 }}>
            <Timer size={14} /> {fmtClock(elapsed)}
          </div>
        </div>
        <button className={`gpa-btn gpa-btn-primary ${allCompleted ? '' : 'gpa-btn-ghost'}`} style={{ padding: '8px 16px' }} onClick={requestFinish} disabled={!!pendingNav}>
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

      <div className="gpa-scroll gpa-workout-scroll" style={{ paddingBottom: 110 }}>
        {entry && (
        <div className="gpa-exercise-workspace" style={{ padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: 'var(--accent-blue)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.exerciseName}</h3>
                {entryDone && (
                  <span style={{ flexShrink: 0, display: 'flex', alignItems: 'center', gap: 3, fontSize: 11, fontWeight: 700, color: 'var(--accent-green)', background: 'color-mix(in srgb, var(--accent-green) 12%, var(--card-bg))', padding: '3px 8px', borderRadius: 999 }}>
                    <Check size={11} strokeWidth={3} /> Listo
                  </span>
                )}
              </div>
              <button className="gpa-icon-btn faint" style={{ flexShrink: 0 }} onClick={() => handleRemoveExercise(focusedIndex)}><Trash2 size={16} /></button>
            </div>

            <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' }}>
              <Tutorial id="registrar" />
            </div>
            <div style={{ marginBottom: 10 }}>
              {injuryFor(entry.exerciseName, settings) && <div style={{ fontSize: 13, color: 'var(--plate-yellow)' }}>Marcaste molestia en {injuryFor(entry.exerciseName, settings).toLowerCase()}: usa un peso cómodo y para si duele.</div>}
              {partner !== null && (
                <button className="gpa-btn gpa-btn-ghost" style={{ width: '100%', margin: '6px 0' }} onClick={() => setFocusedIndex(partner)}>Superserie: ir a {workout.exercises[partner].exerciseName}</button>
              )}
              <ExerciseExtras key={entry.entryId} entry={entry} settings={settings} onUpdateSettings={onUpdateSettings} />
              {routine?.targets?.[entry.exerciseId]?.note && <div className="gpa-routine-sub">Nota: {routine.targets[entry.exerciseId].note}</div>}
              {!entryDone && <b style={{ fontSize: 13.5 }}>{coach.tip}</b>}
              {coach.suggest && !injuryFor(entry.exerciseName, settings) && entry.sets.some(s => !s.completed && s.type !== 'warmup' && s.weight < coach.suggest) && (
                <button className="gpa-btn gpa-btn-primary" style={{ marginTop: 6 }} onClick={() => patchSets(s => !s.completed && s.type !== 'warmup', s => ({ weight: Math.round(((+s.weight || 0) + coach.suggest - coach.top) * 100) / 100 }))}>
                  Subir a {kgToDisplay(coach.suggest, unit)} {unit}
                </button>
              )}
            </div>

            {lastSets.length > 0 && (
              <div className="gpa-previous-performance">
                <div className="gpa-previous-copy">
                  <Info size={16} />
                  <div>
                    <b>La última vez</b>
                    <span>{lastSets.map(s => `${kgToDisplay(s.weight, unit)} ${unit} × ${s.reps}`).join(' · ')}</span>
                    {past.bestWeight > 0 && <small>Mejor peso: {kgToDisplay(past.bestWeight, unit)} {unit}</small>}
                  </div>
                </div>
                {canCopyLastPerformance && (
                  <button className="gpa-btn gpa-btn-ghost gpa-copy-previous" onClick={copyLastPerformance}>
                    <Copy size={15} /> Copiar series
                  </button>
                )}
              </div>
            )}

            {mode !== 'lista' ? (
              <LogModes mode={mode} entry={entry} unit={unit} effortMethod={settings.effortMethod} step={settings.step} onPatch={patchSets}
                onAdd={() => handleAddSet(focusedIndex)} onRemove={j => handleRemoveSet(focusedIndex, j)} />
            ) : (<>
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
                  className="gpa-workout-set"
                  style={{
                    marginBottom: 10, padding: 10, borderRadius: 12,
                    border: `1px solid ${set.completed ? 'var(--accent-green)' : 'var(--border)'}`,
                    background: set.type === 'warmup' ? 'color-mix(in srgb, var(--plate-cyan) 8%, var(--card-bg))' : 'var(--card-bg)',
                  }}
                >
                  {set.type !== 'warmup' && +set.weight > past?.bestWeight && (
                    <div className="gpa-set-record"><Trophy size={13} /> Nuevo peso máximo</div>
                  )}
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
                      {set.completed && <Check size={16} strokeWidth={3} color="var(--accent-contrast)" />}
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

            </>)}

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
            </div>
          </div>
        )}

        <div style={{ padding: '0 16px' }}>
          <button className="gpa-btn gpa-btn-ghost" style={{ width: '100%', marginBottom: 24, borderStyle: 'dashed' }} onClick={() => setShowAddEx(true)}>
            <Plus size={18} /> Añadir ejercicio
          </button>

          <div style={{ textAlign: 'center', borderTop: '1px solid var(--border)', paddingTop: 24 }}>
            <button className="gpa-link-btn faint" style={{ margin: '0 auto' }} onClick={async () => { if (await ask({ title: 'Descartar entrenamiento', text: 'Se borrará lo registrado hoy.', no: 'No, seguir', yes: 'Sí, descartar' })) onDiscard(); }}>
              <Trash2 size={16} /> Descartar Entrenamiento
            </button>
          </div>
        </div>
      </div>

      <WorkoutBar rest={rest} onStart={() => startRest(focusedIndex)} onStop={() => setRest({ ...rest, endsAt: null })}
        canPrev={focusedIndex > 0} canNext={focusedIndex < total - 1} onPrev={() => requestNavigate(focusedIndex - 1)} onNext={() => requestNavigate(focusedIndex + 1)}
        unit={unit} weight={entry?.sets.find(s => !s.completed)?.weight} />

      {pendingNav && (
        <FeelingPrompt exerciseName={pendingNav.exerciseName} onPick={resolveFeeling} onSkip={skipFeeling} />
      )}
      {showSetTypeInfo && <SetTypeInfoModal onClose={() => setShowSetTypeInfo(false)} />}
    </div>
  );
}
