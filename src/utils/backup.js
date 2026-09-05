// ---------------------------------------------------------------------------
// Exportar / Importar el historial del usuario como un archivo .json.
//
// Pensado para el flujo: "vamos a lanzar una actualización grande -> pedimos
// a los testers que exporten su backup -> si algo se rompe con la
// actualización, lo vuelven a importar y recuperan todo tal cual estaba".
//
// El campo `schemaVersion` permite, en el futuro, migrar backups antiguos
// antes de aplicarlos (ver `migrateBackup`) sin romper a los usuarios que
// exportaron con una versión anterior de la app.
// ---------------------------------------------------------------------------

export const BACKUP_SCHEMA_VERSION = 1;

export function buildBackup({ username, exercises, routines, sessions }) {
  return {
    app: 'sobrecarga',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    username,
    exercises,
    routines,
    sessions,
  };
}

export function downloadBackup(backup) {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sobrecarga-backup-${backup.username || 'usuario'}-${dateStamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/**
 * Migra un backup de una versión de esquema antigua a la actual.
 * Por ahora solo existe la v1; este es el lugar donde añadir casos
 * `if (backup.schemaVersion === X) { ...transformar... }` en el futuro.
 */
export function migrateBackup(backup) {
  return backup;
}

/**
 * Valida que el archivo subido tenga la forma esperada de un backup.
 * Devuelve { ok: true, backup } o { ok: false, error }.
 */
export function parseAndValidateBackup(rawText) {
  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'El archivo no es un .json válido.' };
  }

  if (data.app !== 'sobrecarga') return { ok: false, error: 'Este archivo no parece un backup de Sobrecarga.' };
  if (!Array.isArray(data.exercises) || !Array.isArray(data.routines) || !Array.isArray(data.sessions)) {
    return { ok: false, error: 'El backup está incompleto o dañado.' };
  }

  const migrated = migrateBackup(data);
  return { ok: true, backup: migrated };
}

export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsText(file);
  });
}
