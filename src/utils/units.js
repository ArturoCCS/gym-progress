// ---------------------------------------------------------------------------
// Conversión de peso kg <-> lb.
//
// Todo se guarda internamente SIEMPRE en kilogramos (es el "canónico"), sin
// importar qué unidad esté usando el usuario en un momento dado. Así:
//   - las gráficas de progreso y los PRs son comparables aunque el usuario
//     cambie de unidad a mitad de camino,
//   - cambiar la preferencia en Perfil solo cambia cómo se MUESTRAN los
//     números, nunca los datos guardados.
// ---------------------------------------------------------------------------

const KG_PER_LB = 0.45359237;

export function kgToLb(kg) { return kg / KG_PER_LB; }
export function lbToKg(lb) { return lb * KG_PER_LB; }

/** Redondeo "de gimnasio": kg a 0.5, lb a 1 (así los inputs no muestran decimales raros). */
export function roundForUnit(value, unit) {
  if (!Number.isFinite(value)) return 0;
  return unit === 'lb' ? Math.round(value) : Math.round(value * 2) / 2;
}

/** kg guardado -> número a mostrar en el input, según la unidad activa. */
export function kgToDisplay(kg, unit) {
  if (kg === '' || kg === null || kg === undefined || isNaN(kg)) return '';
  const k = parseFloat(kg);
  return unit === 'lb' ? roundForUnit(kgToLb(k), 'lb') : roundForUnit(k, 'kg');
}

/** Valor tecleado por el usuario (en su unidad activa) -> kg para guardar. */
export function displayToKg(value, unit) {
  if (value === '' || value === null || value === undefined || isNaN(value)) return '';
  const v = parseFloat(value);
  return unit === 'lb' ? Math.round(lbToKg(v) * 100) / 100 : v;
}

/** Texto de equivalencia para mostrar junto al input: "80 kg ≈ 176 lb". */
export function equivalenceLabel(kg, unit) {
  const k = parseFloat(kg);
  if (!k) return null;
  return unit === 'lb'
    ? `≈ ${roundForUnit(k, 'kg')} kg`
    : `≈ ${roundForUnit(kgToLb(k), 'lb')} lb`;
}

export const UNIT_LABEL = { kg: 'kg', lb: 'lb' };
