import { useState, useEffect, useLayoutEffect, useMemo, useCallback, useRef } from 'react';
import { Dumbbell } from 'lucide-react';
import { loadKey, saveKey, buildProgressIndex, uid, emptySet, userKey } from './utils/helpers';
import { getSession, setSession, clearSession, getAccountById, acceptPrivacy } from './utils/auth';
import { SERVER } from './utils/api';
import { PRIVACY_VERSION } from './utils/privacy';
import Panel from './components/Panel';
import PrivacyNotice from './components/PrivacyNotice';
import { DEFAULT_EXERCISES, DEFAULT_ROUTINES } from './data/seed';

import { pullData } from './utils/api';

import { planFor } from './utils/coach';
import Onboarding from './components/Onboarding';
import { ConfirmHost, Summary } from './components/Modals';
import TipCard from './components/TipCard';
import { nextTip } from './utils/tips';
import { applyTheme } from './utils/theme';
import { ask } from './utils/ask';
import { kgToDisplay } from './utils/units';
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

const DEFAULT_SETTINGS = { weightUnit: 'kg', effortMethod: 'none' };

function readStoredSettings(key) {
  try {
    const raw = localStorage.getItem(key);
    return { ...DEFAULT_SETTINGS, ...(raw ? JSON.parse(raw) : {}) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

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

  if (SERVER && account.consent !== PRIVACY_VERSION) {
    return <PrivacyNotice onClose={handleLogout} onAccept={async () => setAccount(await acceptPrivacy(PRIVACY_VERSION))} />;
  }

  if (SERVER && ['/admin', '/gym'].includes(window.location.pathname)) return <Panel account={account} />;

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
  const [settings, setSettings] = useState(() => readStoredSettings(K.settings));

  const [offline, setOffline] = useState(false);
  const [tab, setTab] = useState('home');
  const [view, setView] = useState('tabs');
  const [editingRoutine, setEditingRoutine] = useState(null);
  const [showHelp, setShowHelp] = useState(false);
  const [summary, setSummary] = useState(null);
  const finishingWorkout = useRef(false);
  useLayoutEffect(() => { applyTheme(settings.theme); }, [settings.theme, settings.onboarded]);

  useEffect(() => {
    (async () => {
      if (!(await pullData(account))) { setOffline(true); return; }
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

  function draftSets(exId, routine) {
    const target = routine?.targets?.[exId] || {};
    const sets = planFor(exId, sessions, target, settings).sets.map(s => ({ ...emptySet(0), ...s }));
    if (target.warmup && sets[0] && !sets.some(s => s.type === 'warmup')) sets.unshift({ ...sets[0], type: 'warmup', weight: sets[0].weight ? Math.round(sets[0].weight) / 2 : '' });
    return sets.map((s, i) => ({ ...s, setNumber: i + 1 }));
  }

  const shapeOf = list => JSON.stringify(list.map(e => [e.exerciseId, e.sets.map(s => s.type)]));

  function startWorkout(routine) {
    const exList = (routine ? routine.exercises : []).map(exId => {
      const ex = exerciseById[exId];
      return { entryId: uid(), exerciseId: exId, exerciseName: ex ? ex.name : 'Ejercicio', sets: draftSets(exId, routine), feeling: null };
    });
    const draft = { id: uid(), routineId: routine ? routine.id : null, routineName: routine ? routine.name : 'Entrenamiento Libre', date: new Date().toISOString(), startedAt: Date.now(), exercises: exList, shape: shapeOf(exList) };
    persistActiveWorkout(draft);
    setView('workout');
  }

  async function finishWorkout(workoutToFinish = activeWorkout) {
    if (!workoutToFinish || finishingWorkout.current) return;
    finishingWorkout.current = true;
    try {
      const durationSeconds = Math.round((Date.now() - workoutToFinish.startedAt) / 1000);
      const rest = { ...workoutToFinish };
      delete rest.startedAt;
      delete rest.shape;
      const routine = routines.find(r => r.id === workoutToFinish.routineId);
      if (routine && workoutToFinish.shape && shapeOf(workoutToFinish.exercises) !== workoutToFinish.shape &&
        await ask({ title: 'Cambiaste la rutina', text: `¿Guardar estos cambios en ${routine.name}?`, no: 'No, solo por hoy', yes: 'Sí, guardar' })) {
        const targets = Object.fromEntries(workoutToFinish.exercises.map(e => [e.exerciseId, { ...routine.targets?.[e.exerciseId], sets: '', reps: '', warmup: false, plan: e.sets.map((s, j) => ({ type: s.type, reps: routine.targets?.[e.exerciseId]?.plan?.[j]?.reps || s.reps, weight: s.weight })) }]));
        persistRoutines(routines.map(r => r.id === routine.id ? { ...r, exercises: workoutToFinish.exercises.map(e => e.exerciseId), targets } : r));
      }
      rest.exercises = rest.exercises.map(e => ({ ...e, sets: e.sets.filter(s => s.completed) })).filter(e => e.sets.length);
      if (!rest.exercises.length) { discardWorkout(); return; }
      persistSessions([{ ...rest, date: new Date().toISOString(), durationSeconds }, ...sessions]);
      const sets = rest.exercises.flatMap(e => e.sets.filter(s => s.type !== 'warmup'));
      const total = sets.reduce((a, s) => a + (+s.weight || 0) * (+s.reps || 0), 0);
      const minutes = Math.max(1, Math.round((Date.now() - new Date(workoutToFinish.startedAt)) / 60000));
      setSummary({
        items: [[rest.exercises.length, 'ejercicios'], [sets.length, 'series'], [sets.reduce((a, s) => a + (+s.reps || 0), 0), 'reps'],
          [Math.round(kgToDisplay(total, settings.weightUnit)), `${settings.weightUnit} movidos`], [minutes, 'minutos'], [sets.length ? (minutes / sets.length).toFixed(1) : '—', 'min por serie']],
        exercises: rest.exercises, unit: settings.weightUnit,
        records: rest.exercises.filter(e => analytics.index[e.exerciseId] && e.sets.some(s => s.type !== 'warmup' && +s.weight > analytics.index[e.exerciseId].bestWeight)).length,
      });
      persistActiveWorkout(null);
      setView('tabs'); setTab('home');
    } finally {
      finishingWorkout.current = false;
    }
  }

  function answerTip(tip, accept) {
    persistSettings({ ...settings, ...(accept ? tip.change : {}), dismissedTips: [...(settings.dismissedTips || []), tip.id] });
    if (accept && tip.warmup) {
      persistRoutines(routines.map(r => r.exercises.length ? { ...r, targets: { ...r.targets, [r.exercises[0]]: { ...r.targets?.[r.exercises[0]], warmup: true } } } : r));
    }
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
        <div className="gpa-loading"><Dumbbell size={32} className="spin" /><p>{offline ? 'Sin conexión. Recarga cuando vuelvas a tener red.' : 'Cargando tus datos…'}</p></div>
      </div>
    );
  }

  if (!settings.onboarded) return <Onboarding settings={settings} onDone={v => persistSettings({ ...settings, ...v, onboarded: true })} />;

  return (
    <div className="gpa">
      <ConfirmHost />
      {summary && <Summary data={summary} onClose={() => setSummary(null)} onProgress={() => { setSummary(null); setTab('progress'); }} />}
      {view === 'workout' && activeWorkout && (
        <ActiveWorkout
          workout={activeWorkout} exercises={exercises} exerciseById={exerciseById}
          progressIndex={analytics.index} settings={settings}
          sessions={sessions} routine={routines.find(r => r.id === activeWorkout.routineId)}
          onUpdateSettings={persistSettings} onUpdate={persistActiveWorkout} onFinish={finishWorkout} onDiscard={discardWorkout}
          onAddCustomExercise={addCustomExercise}
        />
      )}
      {view === 'routineEdit' && (
        <RoutineEditor
          unit={settings.weightUnit} routine={editingRoutine} exercises={exercises} routines={routines}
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
                progressIndex={analytics.index} unit={settings.weightUnit}
                settings={settings} tipCard={<TipCard tip={nextTip(settings, sessions.length, routines)} onAnswer={answerTip} />} onStart={startWorkout} onFreestyle={() => startWorkout(null)}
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
            {tab === 'progress' && <ProgressView exercises={exercises} exerciseById={exerciseById} progressIndex={analytics.index} sessions={sessions} settings={settings} onUpdateSettings={persistSettings} />}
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
