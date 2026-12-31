import { MUSCLE_GROUPS } from './helpers';
import { days } from './coach';

export const doneSets = list => list.flatMap(s => s.exercises).flatMap(e => e.sets).filter(s => s.completed && s.type !== 'warmup');

/** Entrenamientos, series y kg por semana (desde el lunes) o por mes. */
export function buckets(sessions, period, n, weekStart = 1) {
  const start = d => {
    const x = new Date(d); x.setHours(0, 0, 0, 0);
    if (period === 'week') x.setDate(x.getDate() - ((x.getDay() + 7 - weekStart) % 7)); else x.setDate(1);
    return x;
  };
  return Array.from({ length: n }, (_, i) => {
    const from = start(new Date()), back = n - 1 - i;
    if (period === 'week') from.setDate(from.getDate() - 7 * back); else from.setMonth(from.getMonth() - back);
    const list = sessions.filter(s => +start(s.date) === +from);
    const sets = doneSets(list);
    return {
      label: period === 'week' ? `${from.getDate()}/${from.getMonth() + 1}` : from.toLocaleDateString('es', { month: 'short' }),
      entrenos: list.length, series: sets.length, kg: sets.reduce((a, s) => a + (+s.weight || 0) * (+s.reps || 0), 0),
    };
  });
}

/** Series por grupo muscular, como promedio semanal del periodo. */
export function byMuscle(sessions, exerciseById, period) {
  const list = sessions.filter(s => days(s.date) < period).flatMap(s => s.exercises);
  return MUSCLE_GROUPS.filter(g => g !== 'Otros').map(group => {
    const total = list.filter(e => exerciseById[e.exerciseId]?.muscleGroup === group)
      .flatMap(e => e.sets).filter(s => s.completed && s.type !== 'warmup').length;
    return { group, sets: Math.round(total / (period / 7)) };
  });
}
