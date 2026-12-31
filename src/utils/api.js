import { DEFAULT_EXERCISES, DEFAULT_ROUTINES } from '../data/seed';

export const SERVER = import.meta.env.CF_SERVER === '1';
const NAMES = ['exercises', 'routines', 'sessions', 'active_workout', 'settings'];
const keyOf = (id, name) => `sobrecarga:u:${id}:${name}`;

export async function api(path, method = 'GET', body) {
  const res = await fetch('/api/' + path, { method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body && JSON.stringify(body) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(out.error || 'Error del servidor.'), { status: res.status });
  return out;
}

const queue = {};
// Envía al servidor lo último guardado; si no hay red queda marcado como pendiente.
export function push(key) {
  localStorage.setItem(key + ':dirty', '1');
  const [, , id, name] = key.split(':');
  queue[key] = (queue[key] || Promise.resolve()).then(async () => {
    const raw = localStorage.getItem(key);
    await api(`data/${id}/${name}`, 'PUT', { value: JSON.parse(raw) });
    if (localStorage.getItem(key) === raw) localStorage.removeItem(key + ':dirty');
  }).catch(e => console.warn('Pendiente de sincronizar', name, e.message));
  return queue[key];
}

const pending = id => NAMES.map(n => keyOf(id, n)).filter(k => localStorage.getItem(k + ':dirty'));
window.addEventListener('online', () => {
  const id = localStorage.getItem('sobrecarga:session');
  if (id) pending(id).forEach(push);
});

// Antes de cargar la app: sube lo pendiente y baja lo del servidor.
export async function pullData(account) {
  if (!SERVER) return true;
  const { id, username } = account;
  try {
    await Promise.all(pending(id).map(push));
    const { data, account: fresh, catalog = [], color } = await api('data');
    if (color) document.documentElement.style.setProperty('--accent-blue', color);
    else document.documentElement.style.removeProperty('--accent-blue');
    localStorage.setItem('sobrecarga:server_account', JSON.stringify(fresh));
    for (const n of NAMES) {
      if (n in data && !localStorage.getItem(keyOf(id, n) + ':dirty')) localStorage.setItem(keyOf(id, n), JSON.stringify(data[n]));
    }
    if (!Object.keys(data).length) migrateLocal(id, username);
    mergeCatalog(id, catalog);
    localStorage.setItem('sobrecarga:synced:' + id, '1');
    return true;
  } catch (e) {
    if (e.status === 401) { localStorage.removeItem('sobrecarga:session'); location.reload(); return false; }
    return !!localStorage.getItem('sobrecarga:synced:' + id);
  }
}

// Migra los datos de una cuenta antigua (solo navegador) con el mismo usuario.
function migrateLocal(id, username) {
  const old = JSON.parse(localStorage.getItem('sobrecarga:accounts') || '[]')
    .find(a => a.username.toLowerCase() === username.toLowerCase());
  if (!old || !window.confirm('Hay datos guardados en este navegador con tu usuario. ¿Subirlos a tu cuenta?')) return;
  for (const n of NAMES) {
    const raw = localStorage.getItem(keyOf(old.id, n));
    if (raw) { localStorage.setItem(keyOf(id, n), raw); push(keyOf(id, n)); }
  }
}

// Aplica el catálogo global y del gym sobre los ejercicios del usuario.
function mergeCatalog(id, catalog) {
  const read = n => JSON.parse(localStorage.getItem(keyOf(id, n)) || 'null');
  const list = new Map((read('exercises') || DEFAULT_EXERCISES).map(e => [e.id, e]));
  const used = new Set((read('routines') || DEFAULT_ROUTINES).flatMap(r => r.exercises));
  for (const c of catalog) {
    if (!c.hidden) list.set(c.id, { ...list.get(c.id), id: c.id, name: c.name, muscleGroup: c.muscleGroup, type: 'weight_reps' });
    else if (!used.has(c.id)) list.delete(c.id);
  }
  localStorage.setItem(keyOf(id, 'exercises'), JSON.stringify([...list.values()]));
}
