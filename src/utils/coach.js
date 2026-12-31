// Coach por reglas (doble progresión): sin IA ni costo, funciona sin conexión.
import { kgToDisplay, displayToKg } from './units';

const work = e => (e?.sets || []).filter(s => s.completed && s.type !== 'warmup' && s.reps);
const byDate = list => [...list].sort((a, b) => new Date(b.date) - new Date(a.date));
export const days = iso => Math.floor((Date.now() - new Date(iso)) / 86400000);
export const stepKg = (kg, unit, dir = 1, step) =>
  displayToKg(Math.max(0, (Number(kgToDisplay(kg || 0, unit)) || 0) + dir * (+step || (unit === 'lb' ? 5 : 2.5))), unit);

const upper = r => +String(r ?? '').split('-').pop() || 0;
const lower = r => parseInt(r, 10) || 0;

export function planFor(exId, sessions, target = {}, settings = {}) {
  const unit = settings.weightUnit || 'kg';
  const defReps = +settings.defReps || goalOf(settings).reps;
  const last = byDate(sessions).flatMap(s => s.exercises).find(e => e.exerciseId === exId && work(e).length);
  const prev = (last?.sets || []).filter(s => s.completed && s.reps);
  const typeOf = s => s.type || 'normal';
  let shape = target.plan?.length ? target.plan : null;
  if (!shape && prev.length && !target.sets && !target.reps) shape = prev; // igual que la última vez
  if (!shape) {
    const w = prev.filter(s => s.type !== 'warmup');
    shape = Array.from({ length: +target.sets || +settings.defSets || 3 }, (_, i) => ({ reps: target.reps || w[i]?.reps || defReps }));
  }
  const seen = {};
  const sets = shape.map(p => {
    const type = typeOf(p);
    const k = seen[type] = (seen[type] ?? -1) + 1;
    const same = prev.filter(s => typeOf(s) === type);
    const h = same[k] || same[same.length - 1];
    const lo = lower(p.reps) || defReps, hi = upper(p.reps) || lo;
    const reps = lo !== hi && h ? Math.min(hi, Math.max(lo, +h.reps)) : lo;
    return { type, weight: h?.weight ?? p.weight ?? target.weight ?? '', reps: String(reps) };
  });
  const goals = shape.filter(p => typeOf(p) === 'normal').map(p => target.plan?.length ? upper(p.reps) : +target.reps || defReps);
  const done = prev.filter(s => typeOf(s) === 'normal');
  const top = Math.max(0, ...(done.length ? done : prev).map(s => +s.weight || 0)) || +target.weight || 0;
  const hard = last?.feeling === 'very_hard' || prev.some(s => s.rpe >= 9.5 || (s.rir !== null && s.rir !== undefined && s.rir <= 0));
  let tip = 'Primera vez: elige un peso con el que te sobren 2 o 3 reps.', suggest = null;
  if (prev.length && hard) tip = 'La última vez costó mucho: repite el peso y cuida la técnica.';
  else if (goals.length && done.length >= goals.length && goals.every((g, i) => +done[i].reps >= g) && top) {
    suggest = stepKg(top, unit, 1, settings.step);
    tip = 'Llegaste a todas las reps: hoy toca subir peso.';
  } else if (prev.length) tip = 'Mismo peso: intenta llegar a todas las reps.';
  return { sets, tip, suggest, top };
}

/** Rutina que lleva más tiempo sin hacerse. */
export function todayPlan(routines, sessions) {
  const lastOf = r => byDate(sessions.filter(s => s.routineId === r.id))[0]?.date;
  const list = routines.filter(r => r.exercises.length).map(r => ({ routine: r, last: lastOf(r) }))
    .sort((a, b) => new Date(a.last || 0) - new Date(b.last || 0));
  const today = new Date().getDay();
  const scheduled = list.filter(x => x.routine.days?.length);
  for (let d = 0; scheduled.length && d < 8; d++) {
    const hit = scheduled.find(x => x.routine.days.includes((today + d) % 7) && (d > 0 || !x.last || days(x.last) > 0));
    if (hit) return { ...hit, inDays: d };
  }
  return list[0] || null;
}

/** Totales de los últimos 7 días frente a los 7 anteriores. */
export function weekStats(sessions) {
  const sum = list => ({
    count: list.length,
    volume: list.flatMap(s => s.exercises).flatMap(work).reduce((a, s) => a + (+s.weight || 0) * +s.reps, 0),
  });
  return {
    now: sum(sessions.filter(s => days(s.date) < 7)),
    before: sum(sessions.filter(s => days(s.date) >= 7 && days(s.date) < 14)),
  };
}
export const LOG_MODES = [['lista', 'Lista'], ['guiado', 'Guiado'], ['rapido', 'Rápido']];
export const GOALS = { musculo: { reps: 10, rest: 90 }, fuerza: { reps: 5, rest: 180 }, resistencia: { reps: 15, rest: 60 } };
export const goalOf = settings => GOALS[settings.goal] || GOALS.musculo;
