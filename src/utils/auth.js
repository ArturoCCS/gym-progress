// ---------------------------------------------------------------------------
// Autenticación local por cuentas (sin backend).
//
// IMPORTANTE — límites de este esquema:
//   - Las cuentas y sus contraseñas (hasheadas) viven en el localStorage del
//     NAVEGADOR donde se registró el usuario. No hay servidor ni base de
//     datos: si el usuario prueba la app en otro dispositivo o navegador,
//     no verá las mismas cuentas ni los mismos datos.
//   - El hash es SHA-256 vía Web Crypto (no texto plano, pero tampoco es
//     un esquema de nivel producción como bcrypt/argon2 con backend real).
//     Es apropiado para "dejar entrar a testers de confianza", no para
//     proteger datos sensibles de verdad.
//   - Cada cuenta tiene su propio espacio de datos aislado (ver
//     utils/helpers.js -> userKey), así que varios usuarios pueden probar
//     la app en el mismo navegador sin mezclar rutinas/entrenamientos.
// ---------------------------------------------------------------------------

import { uid } from './helpers';
import { SERVER, api } from './api';

const REMOTE_KEY = 'sobrecarga:server_account';

async function remote(path, body) {
  try {
    const { account } = await api(path, 'POST', body);
    localStorage.setItem(REMOTE_KEY, JSON.stringify(account));
    return { ok: true, account };
  } catch (e) {
    return { ok: false, error: e.status ? e.message : 'No hay conexión con el servidor.' };
  }
}

const ACCOUNTS_KEY = 'sobrecarga:accounts';
const SESSION_KEY = 'sobrecarga:session';

// Código de invitación opcional para controlar quién puede registrarse
// durante la beta. Si no se define CF_INVITE_CODE, el registro queda abierto.
export const INVITE_CODE = import.meta.env.CF_INVITE_CODE || '';

async function hashPassword(password) {
  const enc = new TextEncoder().encode(password);
  const buf = await crypto.subtle.digest('SHA-256', enc);
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

function getAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveAccounts(accounts) {
  try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts)); }
  catch (e) { console.error('No se pudieron guardar las cuentas', e); }
}

export function getSession() {
  try { return localStorage.getItem(SESSION_KEY) || null; } catch { return null; }
}

export function setSession(userId) {
  try { localStorage.setItem(SESSION_KEY, userId); } catch { /* noop */ }
}

export function clearSession() {
  if (SERVER) api('logout', 'POST').catch(() => {});
  try { localStorage.removeItem(SESSION_KEY); } catch { /* noop */ }
}

export function getAccountById(userId) {
  if (SERVER) {
    const acc = JSON.parse(localStorage.getItem(REMOTE_KEY) || 'null');
    return acc?.id === userId ? acc : null;
  }
  return getAccounts().find(a => a.id === userId) || null;
}

/**
 * Registra una cuenta nueva.
 * Devuelve { ok: true, account } o { ok: false, error }.
 */
export async function registerAccount({ username, password, inviteCode }) {
  if (SERVER) return remote('register', { username, password, inviteCode });
  const cleanUsername = username.trim();
  if (cleanUsername.length < 3) return { ok: false, error: 'El usuario debe tener al menos 3 caracteres.' };
  if (password.length < 4) return { ok: false, error: 'La contraseña debe tener al menos 4 caracteres.' };
  if (INVITE_CODE && inviteCode !== INVITE_CODE) return { ok: false, error: 'Código de invitación incorrecto.' };

  const accounts = getAccounts();
  const exists = accounts.some(a => a.username.toLowerCase() === cleanUsername.toLowerCase());
  if (exists) return { ok: false, error: 'Ese nombre de usuario ya existe.' };

  const account = {
    id: 'user_' + uid(),
    username: cleanUsername,
    passwordHash: await hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  saveAccounts([...accounts, account]);
  return { ok: true, account };
}

/**
 * Inicia sesión. Devuelve { ok: true, account } o { ok: false, error }.
 */
export async function loginAccount({ username, password }) {
  if (SERVER) return remote('login', { username, password });
  const accounts = getAccounts();
  const account = accounts.find(a => a.username.toLowerCase() === username.trim().toLowerCase());
  if (!account) return { ok: false, error: 'Usuario o contraseña incorrectos.' };
  const hash = await hashPassword(password);
  if (hash !== account.passwordHash) return { ok: false, error: 'Usuario o contraseña incorrectos.' };
  return { ok: true, account };
}

export async function acceptPrivacy(version) {
  const { account } = await api('consent', 'POST', { version });
  localStorage.setItem(REMOTE_KEY, JSON.stringify(account));
  return account;
}

export async function deleteOwnAccount(id) {
  await api('me', 'DELETE');
  Object.keys(localStorage)
    .filter(k => k.includes(id) || k === REMOTE_KEY || k === SESSION_KEY)
    .forEach(k => localStorage.removeItem(k));
  location.reload();
}
