import { useState, useEffect, useMemo, useCallback } from 'react';
import { Dumbbell } from 'lucide-react';
import { loadKey, saveKey, buildProgressIndex, uid, emptySet, userKey } from './utils/helpers';
import { getSession, setSession, clearSession, getAccountById } from './utils/auth';
import { DEFAULT_EXERCISES, DEFAULT_ROUTINES } from './data/seed';

import Auth from './components/Auth';
import Profile from './components/Profile';
import ExerciseLibrary from './components/ExerciseLibrary';
import Dashboard from './components/Dashboard';
import BottomNav from './components/BottomNav';
import ActiveWorkout from './components/ActiveWorkout';
import RoutineEditor from './components/RoutineEditor';
import ProgressView from './components/ProgressView';
import HistoryView from './components/HistoryView';
import HelpGuide from './components/HelpGuide';

const DEFAULT_SETTINGS = { weightUnit: 'kg', effortMethod: 'rpe' };

function resolveInitialAccount() {
  const userId = getSession();
  if (!userId) return null;
  const found = getAccountById(userId);
  if (!found) { clearSession(); return null; } // la cuenta ya no existe (p.ej. localStorage manipulado)
  return found;
}

export default function App() {
  // --- Sesión / cuenta -----------------------------------------------------
  // Se resuelve de forma síncrona (lazy initializer) en vez de en un efecto,
  // para no provocar un render extra ni parpadeo de la pantalla de login.
  const [account, setAccount] = useState(resolveInitialAccount);

  function handleAuthenticated(acc) {
    setSession(acc.id);
    setAccount(acc);
  }

  function handleLogout() {
    clearSession();
    setAccount(null);
  }

  if (!account) return <Auth onAuthenticated={handleAuthenticated} />;

  return <AuthenticatedApp account={account} onLogout={handleLogout} />;
}

// ---------------------------------------------------------------------------
// Todo lo que necesita una cuenta ya identificada vive aquí, para que cada
// clave de almacenamiento pueda namespacearse por `account.id` (ver
// utils/helpers.js -> userKey) y así aislar los datos entre usuarios.
// ---------------------------------------------------------------------------
function AuthenticatedApp({ account, onLogout }) {
  const userId = account.id;
  const K = {
    exercises: userKey(userId, 'exercises'),
    routines: userKey(userId, 'routines'),
    sessions: userKey(userId, 'sessions'),
    activeWorkout: userKey(userId, 'active_workout'),
    settings: userKey(userId, 'settings'),
  };

  const [ready, setReady] = useState(false);
  const [exercises, setExercises] = useState([]);
  const [routines, setRoutines] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const [tab, setTab] = useState('home');
  const [view, setView] = useState('tabs');
  const [editingRoutine, setEditingRoutine] = useState(null);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    (async () => {
      const ex = await loadKey(K.exercises, null);
      const rt = await loadKey(K.routines, null);
      const ss = await loadKey(K.sessions, []);
      const aw = await loadKey(K.activeWorkout, null);
      const st = await loadKey(K.settings, DEFAULT_SETTINGS);
      // Importante: `null` significa "todavía no existe nada guardado" (cuenta
      // nueva) y ahí sí sembramos los datos por defecto. Un array vacío `[]`
      // significa "el usuario borró todo a propósito" — eso se respeta y NO
      // se vuelve a rellenar con las plantillas por defecto en cada recarga.
      const finalEx = ex === null ? DEFAULT_EXERCISES : ex;
      const finalRt = rt === null ? DEFAULT_ROUTINES : rt;

      if (ex === null) await saveKey(K.exercises, finalEx);
      if (rt === null) await saveKey(K.routines, finalRt);

      setExercises(finalEx); setRoutines(finalRt); setSessions(ss); setActiveWorkout(aw);
      setSettings({ ...DEFAULT_SETTINGS, ...st });
      if (aw) setView('workout');
      setReady(true);
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const persistExercises = useCallback(n => { setExercises(n); saveKey(K.exercises, n); }, [K.exercises]);
  const persistRoutines = useCallback(n => { setRoutines(n); saveKey(K.routines, n); }, [K.routines]);
  const persistSessions = useCallback(n => { setSessions(n); saveKey(K.sessions, n); }, [K.sessions]);
  const persistActiveWorkout = useCallback(n => { setActiveWorkout(n); saveKey(K.activeWorkout, n); }, [K.activeWorkout]);
  const persistSettings = useCallback(n => { setSettings(n); saveKey(K.settings, n); }, [K.settings]);

  const exerciseById = useMemo(() => Object.fromEntries(exercises.map(e => [e.id, e])), [exercises]);
  const analytics = useMemo(() => buildProgressIndex(sessions), [sessions]);

  function startWorkout(routine) {
    const exList = (routine ? routine.exercises : []).map(exId => {
      const ex = exerciseById[exId];
      return { entryId: uid(), exerciseId: exId, exerciseName: ex ? ex.name : 'Ejercicio', sets: [emptySet(1)], feeling: null };
    });
    const draft = { id: uid(), routineId: routine ? routine.id : null, routineName: routine ? routine.name : 'Entrenamiento Libre', date: new Date().toISOString(), startedAt: Date.now(), exercises: exList };
    persistActiveWorkout(draft);
    setView('workout');
  }

  function finishWorkout() {
    if (!activeWorkout) return;
    const durationSeconds = Math.round((Date.now() - activeWorkout.startedAt) / 1000);
    const rest = { ...activeWorkout };
    delete rest.startedAt;
    persistSessions([{ ...rest, date: new Date().toISOString(), durationSeconds }, ...sessions]);
    persistActiveWorkout(null);
    setView('tabs'); setTab('home');
  }

  function discardWorkout() { persistActiveWorkout(null); setView('tabs'); }
  function deleteSession(id) { persistSessions(sessions.filter(s => s.id !== id)); }
  function updateSession(id, newExercises) {
    persistSessions(sessions.map(s => s.id === id ? { ...s, exercises: newExercises } : s));
  }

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
  function updateExercise(id, updates) {
    persistExercises(exercises.map(e => e.id === id ? { ...e, ...updates } : e));
  }
  function deleteExercise(id) {
    persistExercises(exercises.filter(e => e.id !== id));
    // Por seguridad, también lo quitamos de cualquier rutina que lo referenciara.
    persistRoutines(routines.map(r => ({ ...r, exercises: r.exercises.filter(exId => exId !== id) })));
  }

  function handleImportBackup({ exercises: bx, routines: br, sessions: bs }) {
    // `bx`/`br` ya vienen validados como arrays (ver parseAndValidateBackup) —
    // si el backup dice que no tenías ejercicios o rutinas, eso es lo que
    // había en ese momento y se respeta tal cual, sin rellenar con plantillas.
    persistExercises(bx);
    persistRoutines(br);
    persistSessions(bs);
    persistActiveWorkout(null);
    setView('tabs'); setTab('profile');
  }

  if (!ready) {
    return (
      <div className="gpa">
        <div className="gpa-loading"><Dumbbell size={32} className="spin" /><p>Cargando tus datos…</p></div>
      </div>
    );
  }

  return (
    <div className="gpa">
      {view === 'workout' && activeWorkout && (
        <ActiveWorkout
          workout={activeWorkout} exercises={exercises} exerciseById={exerciseById}
          progressIndex={analytics.index} settings={settings}
          onUpdate={persistActiveWorkout} onFinish={finishWorkout} onDiscard={discardWorkout}
          onAddCustomExercise={addCustomExercise}
        />
      )}
      {view === 'routineEdit' && (
        <RoutineEditor
          routine={editingRoutine} exercises={exercises} routines={routines}
          onAddCustomExercise={addCustomExercise}
          onUpdateExercise={updateExercise} onDeleteExercise={deleteExercise}
          onCancel={() => { setView('tabs'); setEditingRoutine(null); }} onSave={saveRoutine}
        />
      )}
      {view === 'tabs' && (
        <>
          <div className="gpa-content">
            {tab === 'home' && (
              <Dashboard
                routines={routines} sessions={sessions} exercises={exercises} exerciseById={exerciseById}
                progressIndex={analytics.index}
                onStart={startWorkout} onFreestyle={() => startWorkout(null)}
                onEditRoutine={r => { setEditingRoutine(r); setView('routineEdit'); }}
                onNewRoutine={() => { setEditingRoutine(null); setView('routineEdit'); }}
                onDeleteRoutine={deleteRoutine}
                onOpenHelp={() => setShowHelp(true)}
              />
            )}
            {tab === 'exercises' && (
              <ExerciseLibrary
                exercises={exercises} routines={routines} progressIndex={analytics.index}
                onCreate={addCustomExercise} onUpdate={updateExercise} onDelete={deleteExercise}
              />
            )}
            {tab === 'progress' && <ProgressView exercises={exercises} progressIndex={analytics.index} />}
            {tab === 'history' && <HistoryView sessions={sessions} onDelete={deleteSession} onUpdateSession={updateSession} />}
            {tab === 'profile' && (
              <Profile
                account={account} exercises={exercises} routines={routines} sessions={sessions}
                settings={settings} onUpdateSettings={persistSettings}
                onImport={handleImportBackup} onLogout={onLogout}
                onOpenHelp={() => setShowHelp(true)}
              />
            )}
          </div>
          <BottomNav tab={tab} setTab={setTab} />
        </>
      )}
      {showHelp && <HelpGuide onClose={() => setShowHelp(false)} />}
    </div>
  );
}
