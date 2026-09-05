// ---------------------------------------------------------------------------
// Esfuerzo percibido: RPE (Rate of Perceived Exertion) y RIR (Reps in Reserve).
//
// Ambas son formas de anotar "qué tan cerca del fallo" terminó una serie:
//   - RIR (0-5+): repeticiones que sentiste que te quedaban en el tanque.
//     Más intuitivo para principiantes ("me quedaban 2 repes más").
//   - RPE (6-10, en pasos de 0.5): escala de esfuerzo de Mike Tuchscherer,
//     estándar en powerlifting/fuerza. RPE 10 = fallo total.
// Están relacionadas por una tabla de correspondencia bien establecida en el
// entrenamiento de fuerza, así que si el usuario elige "ambos", con marcar
// uno derivamos el otro automáticamente (ver rpeFromRir / rirFromRpe).
// ---------------------------------------------------------------------------

// Tabla RPE <-> RIR (de más a menos esfuerzo). Fuente: escala RPE de
// Tuchscherer, adoptada ampliamente en programas de fuerza (p. ej. RTS).
export const RPE_RIR_TABLE = [
  { rpe: 10, rir: 0, label: 'Fallo total — ni una repetición más' },
  { rpe: 9.5, rir: 0.5, label: 'Casi al fallo — quizá 1 repetición más' },
  { rpe: 9, rir: 1, label: 'Muy duro — 1 repetición en reserva' },
  { rpe: 8.5, rir: 1.5, label: 'Duro — entre 1 y 2 repeticiones en reserva' },
  { rpe: 8, rir: 2, label: 'Exigente — 2 repeticiones en reserva' },
  { rpe: 7.5, rir: 2.5, label: 'Moderado-duro — entre 2 y 3 en reserva' },
  { rpe: 7, rir: 3, label: 'Moderado — 3 repeticiones en reserva' },
  { rpe: 6.5, rir: 3.5, label: 'Cómodo — entre 3 y 4 en reserva' },
  { rpe: 6, rir: 4, label: 'Ligero — 4 repeticiones en reserva' },
];

export const RPE_OPTIONS = RPE_RIR_TABLE.map(r => r.rpe); // 6 .. 10
export const RIR_OPTIONS = [5, 4, 3, 2, 1, 0]; // 5 = "5 o más en reserva" (muy fácil)

export function rirFromRpe(rpe) {
  if (rpe === null || rpe === undefined) return null;
  const row = RPE_RIR_TABLE.find(r => r.rpe === rpe);
  return row ? Math.round(row.rir) : null;
}

export function rpeFromRir(rir) {
  if (rir === null || rir === undefined) return null;
  if (rir >= 5) return 5.5; // fuera de tabla: muy por debajo del esfuerzo de trabajo
  const row = [...RPE_RIR_TABLE].reverse().find(r => Math.round(r.rir) === rir);
  return row ? row.rpe : null;
}

export function describeRpe(rpe) {
  const row = RPE_RIR_TABLE.find(r => r.rpe === rpe);
  return row ? row.label : '';
}

export function describeRir(rir) {
  if (rir >= 5) return 'Muy fácil — 5 o más repeticiones en reserva';
  const row = [...RPE_RIR_TABLE].reverse().find(r => Math.round(r.rir) === rir);
  return row ? row.label : '';
}

export const EFFORT_METHODS = [
  { id: 'rpe', label: 'RPE', hint: 'Escala 6–10 (fuerza/powerlifting)' },
  { id: 'rir', label: 'RIR', hint: 'Reps en reserva, 0–5 (más intuitivo)' },
  { id: 'both', label: 'Ambos', hint: 'Marca uno, calculamos el otro' },
];
