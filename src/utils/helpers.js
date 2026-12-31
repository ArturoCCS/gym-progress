import { SERVER, push } from './api';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

// Namespacea cada clave de almacenamiento por usuario, para que varias
// cuentas puedan convivir en el mismo navegador sin mezclar sus datos.
export function userKey(userId, name) {
  return `sobrecarga:u:${userId}:${name}`;
}

export async function loadKey(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : fallback;
  } catch { return fallback; }
}

export async function saveKey(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    if (SERVER) push(key);
  } catch (e) { console.error('storage error', key, e); }
}

export function estOneRM(weight, reps) {
  const w = parseFloat(weight), r = parseFloat(reps);
  if (!w || !r) return 0;
  return Math.round(w * (1 + r / 30) * 10) / 10;
}

export function dayKey(iso) { return new Date(iso).toISOString().slice(0, 10); }
export function fmtDateShort(iso) { return new Date(iso).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' }); }
export function fmtDateLong(iso) { return new Date(iso).toLocaleDateString('es-ES', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }); }
export function fmtClock(seconds) {
  const m = Math.floor(seconds / 60).toString().padStart(2, '0');
  const s = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

const GROUP_COLOR = { 'Pecho': 'red', 'Espalda': 'blue', 'Piernas': 'yellow', 'Hombro': 'green', 'Brazos': 'purple', 'Core': 'cyan', 'Otros': 'blue' };
export function colorForGroup(group) { return GROUP_COLOR[group] || 'blue'; }
export const MUSCLE_GROUPS = ['Pecho', 'Espalda', 'Piernas', 'Hombro', 'Brazos', 'Core', 'Otros'];
export function emptySet(n, type = 'normal') {
  return { setNumber: n, weight: '', reps: '', completed: false, type, rpe: null, rir: null };
}

// Las series de calentamiento no cuentan para PRs, volumen ni las gráficas de
// progreso: no reflejan tu capacidad real y distorsionarían el histórico.
export function buildProgressIndex(sessions) {
  const sorted = [...sessions].sort((a, b) => new Date(a.date) - new Date(b.date));
  const index = {};
  let totalSets = 0, totalVolume = 0, prCount = 0;

  for (const session of sorted) {
    for (const ex of session.exercises) {
      const completed = ex.sets.filter(s => s.completed && s.weight && s.reps && s.type !== 'warmup');
      if (!completed.length) continue;
      if (!index[ex.exerciseId]) index[ex.exerciseId] = { bestWeight: 0, best1RM: 0, lastDate: null, lastSets: [], history: [] };
      const bucket = index[ex.exerciseId];

      let sessionMaxWeight = 0, sessionBest1RM = 0, sessionHasPR = false;
      for (const s of completed) {
        const w = parseFloat(s.weight), r = parseFloat(s.reps), orm = estOneRM(w, r);
        totalSets++; totalVolume += w * r;
        if (w > bucket.bestWeight || orm > bucket.best1RM) sessionHasPR = true;
        bucket.bestWeight = Math.max(bucket.bestWeight, w);
        bucket.best1RM = Math.max(bucket.best1RM, orm);
        sessionMaxWeight = Math.max(sessionMaxWeight, w);
        sessionBest1RM = Math.max(sessionBest1RM, orm);
      }
      if (sessionHasPR) prCount++;
      bucket.lastDate = session.date;
      bucket.lastSets = completed;
      bucket.history.push({ date: session.date, label: fmtDateShort(session.date), maxWeight: sessionMaxWeight, oneRM: sessionBest1RM });
    }
  }
  return { index, totalSets, totalVolume, prCount };
}