import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Dumbbell, Lock } from 'lucide-react';
import { loadKey, saveKey, buildProgressIndex, uid, emptySet } from './utils/helpers';
import { DEFAULT_EXERCISES, DEFAULT_ROUTINES } from './data/seed';

import Dashboard from './components/Dashboard';
import BottomNav from './components/BottomNav';
import ActiveWorkout from './components/ActiveWorkout';
import RoutineEditor from './components/RoutineEditor';
import ProgressView from './components/ProgressView';
import HistoryView from './components/HistoryView';

const APP_PASSWORD = import.meta.env.VITE_APP_PASSWORD || '';

export default function App() {
  const [unlocked, setUnlocked] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState(false);

  const [ready, setReady] = useState(false);
  const [exercises, setExercises] = useState([]);
  const [routines, setRoutines] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activeWorkout, setActiveWorkout] = useState(null);

  const [tab, setTab] = useState('home');
  const [view, setView] = useState('tabs');
  const [editingRoutine, setEditingRoutine] = useState(null);

  useEffect(() => {
    (async () => {
      const ex = await loadKey('gpa:exercises', null);
      const rt = await loadKey('gpa:routines', null);
      const ss = await loadKey('gpa:sessions', []);
      const aw = await loadKey('gpa:active_workout', null);
      
      const finalEx = ex && ex.length ? ex : DEFAULT_EXERCISES;
      const finalRt = rt && rt.length ? rt : DEFAULT_ROUTINES;
      
      if (!ex) await saveKey('gpa:exercises', finalEx);
      if (!rt) await saveKey('gpa:routines', finalRt);
      
      setExercises(finalEx); setRoutines(finalRt); setSessions(ss); setActiveWorkout(aw);
      if (aw) setView('workout');
      setReady(true);
    })();
  }, []);

  const persistExercises = useCallback(n => { setExercises(n); saveKey('gpa:exercises', n); }, []);
  const persistRoutines = useCallback(n => { setRoutines(n); saveKey('gpa:routines', n); }, []);
  const persistSessions = useCallback(n => { setSessions(n); saveKey('gpa:sessions', n); }, []);
  const persistActiveWorkout = useCallback(n => { setActiveWorkout(n); saveKey('gpa:active_workout', n); }, []);

  const exerciseById = useMemo(() => Object.fromEntries(exercises.map(e => [e.id, e])), [exercises]);
  const analytics = useMemo(() => buildProgressIndex(sessions), [sessions]);

  function handleLogin(e) {
    e.preventDefault();
    if (passInput === APP_PASSWORD) {
      setUnlocked(true);
      setPassError(false);
    } else {
      setPassError(true);
      setPassInput('');
    }
  }

  function startWorkout(routine) {
    const exList = (routine ? routine.exercises : []).map(exId => {
      const ex = exerciseById[exId];
      return { exerciseId: exId, exerciseName: ex ? ex.name : 'Ejercicio', sets: [emptySet(1)] };
    });
    const draft = { id: uid(), routineId: routine ? routine.id : null, routineName: routine ? routine.name : 'Entrenamiento Libre', date: new Date().toISOString(), startedAt: Date.now(), exercises: exList };
    persistActiveWorkout(draft);
    setView('workout');
  }

  function finishWorkout() {
    if (!activeWorkout) return;
    const durationSeconds = Math.round((Date.now() - activeWorkout.startedAt) / 1000);
    const { startedAt, ...rest } = activeWorkout;
    persistSessions([{ ...rest, date: new Date().toISOString(), durationSeconds }, ...sessions]);
    persistActiveWorkout(null);
    setView('tabs'); setTab('home');
  }

  function discardWorkout() { persistActiveWorkout(null); setView('tabs'); }
  function deleteSession(id) { persistSessions(sessions.filter(s => s.id !== id)); }
  
  function saveRoutine(routine) {
    const exists = routines.some(r => r.id === routine.id);
    persistRoutines(exists ? routines.map(r => r.id === routine.id ? routine : r) : [...routines, routine]);
    setView('tabs'); setEditingRoutine(null);
  }
  
  function deleteRoutine(id) { persistRoutines(routines.filter(r => r.id !== id)); }
  
  function addCustomExercise(name, muscleGroup) {
    const ne = { id: 'ex_' + uid(), name, muscleGroup, type: 'weight_reps' };
    persistExercises([...exercises, ne]);
    return ne;
  }

  if (!ready) {
    return (
      <div className="gpa">
        <div className="gpa-loading"><Dumbbell size={32} className="spin" /><p>Cargando tus datos…</p></div>
      </div>
    );
  }

  // Pantalla de bloqueo si no se ha introducido la contraseña
  if (!unlocked) {
    return (
      <div className="gpa">
        <div className="gpa-page" style={{ justifyContent: 'center', alignItems: 'center', padding: '24px' }}>
          <div style={{ background: 'var(--card-bg)', padding: '24px', borderRadius: '16px', border: '1px solid var(--border)', width: '100%', maxWidth: '320px', textAlign: 'center' }}>
            <div style={{ background: 'rgba(59, 130, 246, 0.1)', width: '48px', height: '48px', borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px', color: 'var(--accent-blue)' }}>
              <Lock size={24} />
            </div>
            <h2 style={{ margin: '0 0 8px', fontSize: '18px' }}>Acceso Restringido</h2>
            <p style={{ color: 'var(--text-dim)', fontSize: '13px', margin: '0 0 20px' }}>Introduce tu contraseña para acceder a tus entrenamientos.</p>
            
            <form onSubmit={handleLogin}>
              <input 
                type="password" 
                className="gpa-input" 
                placeholder="Contraseña" 
                value={passInput} 
                onChange={e => setPassInput(e.target.value)} 
                style={{ textAlign: 'center', letterSpacing: '4px' }}
                autoFocus
              />
              {passError && <div style={{ color: 'var(--danger)', fontSize: '12px', marginBottom: '12px' }}>Contraseña incorrecta</div>}
              <button type="submit" className="gpa-btn gpa-btn-primary" style={{ width: '100%' }}>Desbloquear</button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="gpa">
      {view === 'workout' && activeWorkout && (
        <ActiveWorkout
          workout={activeWorkout} exercises={exercises} exerciseById={exerciseById}
          progressIndex={analytics.index}
          onUpdate={persistActiveWorkout} onFinish={finishWorkout} onDiscard={discardWorkout}
          onAddCustomExercise={addCustomExercise}
        />
      )}
      {view === 'routineEdit' && (
        <RoutineEditor
          routine={editingRoutine} exercises={exercises} onAddCustomExercise={addCustomExercise}
          onCancel={() => { setView('tabs'); setEditingRoutine(null); }} onSave={saveRoutine}
        />
      )}
      {view === 'tabs' && (
        <>
          <div className="gpa-content">
            {tab === 'home' && (
              <Dashboard
                routines={routines}
                onStart={startWorkout} onFreestyle={() => startWorkout(null)}
                onEditRoutine={r => { setEditingRoutine(r); setView('routineEdit'); }}
                onNewRoutine={() => { setEditingRoutine(null); setView('routineEdit'); }}
                onDeleteRoutine={deleteRoutine}
              />
            )}
            {tab === 'progress' && <ProgressView exercises={exercises} progressIndex={analytics.index} />}
            {tab === 'history' && <HistoryView sessions={sessions} onDelete={deleteSession} />}
          </div>
          <BottomNav tab={tab} setTab={setTab} />
        </>
      )}
    </div>
  );
}