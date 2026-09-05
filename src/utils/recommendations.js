// ---------------------------------------------------------------------------
// Motor de recomendaciones — v1, basado en reglas (no es un modelo de IA
// entrenado). Analiza tu historial reciente (RPE/RIR, cómo te sentiste,
// progreso de 1RM, días de descanso) y sugiere: subir peso, bajarlo/descansar,
// o probar otro ejercicio si algo se estancó.
//
// Se diseñó como un módulo puro y con una interfaz sencilla
// (`getRecommendations(...) -> Recomendacion[]`) a propósito: el día de
// mañana, este mismo punto de entrada se puede reemplazar por una llamada a
// un servicio de IA real (necesitaría un backend, ver README) sin tocar la
// UI que lo consume (Dashboard.jsx).
// ---------------------------------------------------------------------------

import { estOneRM } from './helpers';

const MS_DAY = 86400000;

function daysSince(iso) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / MS_DAY);
}

/** Últimas N apariciones (no-warmup) de un ejercicio, más recientes primero. */
function recentEntriesFor(exerciseId, sessions, n = 3) {
  const entries = [];
  for (const s of [...sessions].sort((a, b) => new Date(b.date) - new Date(a.date))) {
    const found = s.exercises.find(e => e.exerciseId === exerciseId);
    if (!found) continue;
    const workingSets = found.sets.filter(st => st.completed && st.type !== 'warmup' && st.weight && st.reps);
    if (!workingSets.length) continue;
    const rpes = workingSets.map(st => st.rpe).filter(v => v !== null && v !== undefined);
    const rirs = workingSets.map(st => st.rir).filter(v => v !== null && v !== undefined);
    entries.push({
      date: s.date,
      feeling: found.feeling || null,
      avgRpe: rpes.length ? rpes.reduce((a, b) => a + b, 0) / rpes.length : null,
      avgRir: rirs.length ? rirs.reduce((a, b) => a + b, 0) / rirs.length : null,
      maxWeight: Math.max(...workingSets.map(st => parseFloat(st.weight))),
      best1RM: Math.max(...workingSets.map(st => estOneRM(st.weight, st.reps))),
    });
    if (entries.length >= n) break;
  }
  return entries;
}

function feelsEasy(entry) {
  if (entry.feeling === 'easy') return true;
  if (entry.avgRir !== null && entry.avgRir >= 3) return true;
  if (entry.avgRpe !== null && entry.avgRpe <= 7) return true;
  return false;
}
function feelsVeryHard(entry) {
  if (entry.feeling === 'very_hard') return true;
  if (entry.avgRir !== null && entry.avgRir <= 0.5) return true;
  if (entry.avgRpe !== null && entry.avgRpe >= 9.5) return true;
  return false;
}

export function getRecommendations({ sessions, progressIndex, exerciseById }) {
  const recs = [];
  if (!sessions.length) return recs;

  // --- 1. Descanso / retomar, a nivel general ------------------------------
  const lastSession = [...sessions].sort((a, b) => new Date(b.date) - new Date(a.date))[0];
  const gap = daysSince(lastSession.date);
  if (gap >= 7) {
    recs.push({
      id: 'resume', type: 'rest', title: 'Retoma el ritmo',
      message: `Han pasado ${gap} días desde tu último entrenamiento. Empieza con pesos algo más conservadores en tu primera vuelta.`,
    });
  }

  // --- 2. Por ejercicio: subir peso / bajar-descansar / estancado ----------
  const exercisesWithHistory = Object.keys(progressIndex).filter(id => progressIndex[id].history.length >= 2);

  for (const exId of exercisesWithHistory) {
    const meta = exerciseById[exId];
    if (!meta) continue;
    const recent = recentEntriesFor(exId, sessions, 3);
    if (recent.length < 2) continue;

    // Subir peso: las últimas 2 veces se sintieron fáciles.
    if (recent.slice(0, 2).every(feelsEasy)) {
      const bump = Math.max(1, Math.round(progressIndex[exId].bestWeight * 0.025));
      recs.push({
        id: `up_${exId}`, type: 'increase_weight', exerciseId: exId,
        title: `Sube peso en ${meta.name}`,
        message: `Tus últimas sesiones se sintieron cómodas (RIR alto / esfuerzo bajo). Prueba +${bump}kg la próxima vez.`,
      });
      continue; // no mezclamos "subir" y "bajar" para el mismo ejercicio
    }

    // Descanso / deload: muy duro 2 veces seguidas y el 1RM no sube.
    if (recent.slice(0, 2).every(feelsVeryHard)) {
      const history = progressIndex[exId].history;
      const stagnant = history.length >= 3 && history[history.length - 1].oneRM <= history[history.length - 3].oneRM;
      recs.push({
        id: `down_${exId}`, type: stagnant ? 'deload' : 'caution', exerciseId: exId,
        title: stagnant ? `Considera un deload en ${meta.name}` : `Ve con cuidado en ${meta.name}`,
        message: stagnant
          ? 'Llevas dos sesiones al límite y tu 1RM estimado no mejora. Baja el peso ~10% una sesión, o añade un día extra de descanso antes.'
          : 'Tus últimas series fueron muy exigentes. Está bien, pero vigila la técnica y el descanso entre series.',
      });
      continue;
    }

    // Estancado: 4+ sesiones sin mejorar el 1RM pese a esfuerzo normal.
    const history = progressIndex[exId].history;
    if (history.length >= 4) {
      const last4 = history.slice(-4);
      const improved = last4[last4.length - 1].oneRM > last4[0].oneRM;
      if (!improved) {
        recs.push({
          id: `switch_${exId}`, type: 'switch_exercise', exerciseId: exId,
          title: `${meta.name} lleva un tiempo plano`,
          message: 'Tu 1RM estimado no ha subido en tus últimas 4 sesiones. Puede ser buen momento para probar una variante (agarre, ángulo, o un ejercicio distinto para el mismo grupo muscular).',
        });
      }
    }
  }

  // --- 3. Balance entre grupos musculares ----------------------------------
  const lastTrainedByGroup = {};
  for (const s of sessions) {
    for (const e of s.exercises) {
      const meta = exerciseById[e.exerciseId];
      if (!meta) continue;
      const hasWork = e.sets.some(st => st.completed && st.type !== 'warmup');
      if (!hasWork) continue;
      const prev = lastTrainedByGroup[meta.muscleGroup];
      if (!prev || new Date(s.date) > new Date(prev)) lastTrainedByGroup[meta.muscleGroup] = s.date;
    }
  }
  const groupEntries = Object.entries(lastTrainedByGroup);
  if (groupEntries.length >= 2) {
    const [neglectedGroup, neglectedDate] = groupEntries.sort((a, b) => new Date(a[1]) - new Date(b[1]))[0];
    const idleDays = daysSince(neglectedDate);
    const others = groupEntries.filter(([g]) => g !== neglectedGroup);
    const avgOthers = others.reduce((acc, [, d]) => acc + daysSince(d), 0) / others.length;
    if (idleDays >= 6 && idleDays > avgOthers * 1.8) {
      recs.push({
        id: `balance_${neglectedGroup}`, type: 'consistency',
        title: `${neglectedGroup} necesita atención`,
        message: `Llevas ${idleDays} días sin entrenar ${neglectedGroup.toLowerCase()}, más que el resto de grupos. Considera priorizarlo en tu próximo entrenamiento libre.`,
      });
    }
  }

  return recs.slice(0, 5); // no saturar el Dashboard
}
