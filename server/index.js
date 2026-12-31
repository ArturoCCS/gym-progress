import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { readFile, mkdirSync } from 'node:fs';
import { join, extname, resolve, sep } from 'node:path';
import { PRIVACY_VERSION } from '../src/utils/privacy.js';
import { setup, org, catalog, gymColor } from './gyms.js';

const { PORT = 3000, DATA_DIR = './data', REGISTRATION = 'open', INVITE_CODE = '', ADMIN_USER, ADMIN_PASSWORD, COOKIE_SECURE } = process.env;
mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(join(DATA_DIR, 'gym.db'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE, hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user', active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS auth(token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS data(user_id TEXT NOT NULL REFERENCES users ON DELETE CASCADE, name TEXT NOT NULL,
  value TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY(user_id, name));`);

for (const col of ['consent', 'consent_at']) {
  if (!db.prepare('PRAGMA table_info(users)').all().some(c => c.name === col)) db.exec(`ALTER TABLE users ADD COLUMN ${col} TEXT`);
}
setup(db);

const q = (sql, ...a) => db.prepare(sql).all(...a);
const run = (sql, ...a) => db.prepare(sql).run(...a);
const sha = s => createHash('sha256').update(s).digest('hex');
const hashPw = (p, salt = randomBytes(16).toString('hex')) => `${salt}:${scryptSync(p, salt, 64).toString('hex')}`;
const checkPw = (p, h) => timingSafeEqual(Buffer.from(hashPw(p, h.split(':')[0])), Buffer.from(h));
const pub = u => ({ id: u.id, username: u.username, role: u.role, consent: u.consent, gym_id: u.gym_id, gym_role: u.gym_role });
const fail = (status, error) => { throw Object.assign(new Error(error), { status }); };

function createUser(username, password, role = 'user') {
  username = String(username || '').trim();
  if (username.length < 3) fail(400, 'El usuario debe tener al menos 3 caracteres.');
  if (String(password || '').length < 8) fail(400, 'La contraseña debe tener al menos 8 caracteres.');
  if (q('SELECT 1 FROM users WHERE username=?', username).length) fail(409, 'Ese nombre de usuario ya existe.');
  const u = { id: 'user_' + randomUUID(), username, role };
  run('INSERT INTO users(id,username,hash,role,created_at) VALUES(?,?,?,?,?)', u.id, username, hashPw(password), role, new Date().toISOString());
  return u;
}

// Cuenta admin por variables de entorno (también sirve para recuperar su contraseña).
if (ADMIN_USER && ADMIN_PASSWORD) try {
  const [u] = q('SELECT id FROM users WHERE username=?', ADMIN_USER);
  if (u) run("UPDATE users SET hash=?, role='admin', active=1 WHERE id=?", hashPw(ADMIN_PASSWORD), u.id);
  else createUser(ADMIN_USER, ADMIN_PASSWORD, 'admin');
} catch (e) {
  console.warn('No se aplicó ADMIN_USER/ADMIN_PASSWORD:', e.message);
}

const attempts = new Map();
const coachUse = new Map(); // consultas a la IA por usuario y día
const NAMES = ['exercises', 'routines', 'sessions', 'active_workout', 'settings'];

function startSession(res, userId) {
  const token = randomBytes(32).toString('hex');
  run('DELETE FROM auth WHERE expires<?', Date.now());
  run('INSERT INTO auth VALUES(?,?,?)', sha(token), userId, Date.now() + 30 * 864e5);
  res.setHeader('Set-Cookie', `sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=2592000${COOKIE_SECURE ? '; Secure' : ''}`);
}

async function api(req, res, path) {
  let raw = '';
  for await (const c of req) { raw += c; if (raw.length > 5e6) fail(413, 'Demasiados datos.'); }
  if (raw && !req.headers['content-type']?.startsWith('application/json')) fail(415, 'Se esperaba JSON.');
  const body = raw ? JSON.parse(raw) : null;
  const token = /(?:^|; )sid=(\w+)/.exec(req.headers.cookie || '')?.[1];
  const route = `${req.method} ${path}`;

  if (route === 'POST /api/register') {
    if (REGISTRATION === 'closed') fail(403, 'El registro está cerrado. Pide tu cuenta al administrador.');
    if (REGISTRATION === 'invite' && (!INVITE_CODE || body.inviteCode !== INVITE_CODE)) fail(403, 'Código de invitación incorrecto.');
    const first = !ADMIN_USER && !q('SELECT 1 FROM users LIMIT 1').length;
    const u = createUser(body.username, body.password, first ? 'admin' : 'user');
    startSession(res, u.id);
    return { account: pub(u) };
  }
  if (route === 'POST /api/login') {
    const key = String(body.username).toLowerCase();
    const a = attempts.get(key);
    if (a && a.n >= 8 && Date.now() - a.t < 9e5) fail(429, 'Demasiados intentos. Espera 15 minutos.');
    const [u] = q('SELECT * FROM users WHERE username=?', key);
    if (!u || !u.active || !checkPw(String(body.password), u.hash)) {
      attempts.set(key, { n: a && Date.now() - a.t < 9e5 ? a.n + 1 : 1, t: Date.now() });
      fail(401, 'Usuario o contraseña incorrectos.');
    }
    attempts.delete(key);
    startSession(res, u.id);
    return { account: pub(u) };
  }

  const [me] = token ? q('SELECT u.* FROM auth a JOIN users u ON u.id=a.user_id WHERE a.token=? AND a.expires>? AND u.active=1', sha(token), Date.now()) : [];
  if (!me) fail(401, 'Sesión caducada.');
  if (route === 'POST /api/coach') {
    const key = process.env.GEMINI_API_KEY, model = process.env.GEMINI_MODEL || 'gemini-helium';
    if (!key) fail(503, 'El coach con IA aún no está configurado.');
    const id = me.id + new Date().toISOString().slice(0, 10);
    if ((coachUse.get(id) || 0) >= 5) fail(429, 'Llegaste al límite de consultas de hoy.');
    coachUse.set(id, (coachUse.get(id) || 0) + 1);
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', signal: AbortSignal.timeout(30000), headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: 'Eres un coach de fuerza prudente. Responde en español, máximo 120 palabras, con 3 acciones concretas. No diagnostiques ni des dietas; ante dolor recomienda un profesional.' }] },
        contents: [{ parts: [{ text: String(body?.summary || '').slice(0, 4000) }] }],
      }),
    });
    if (!r.ok) fail(502, 'La IA no respondió. Intenta más tarde.');
    const out = await r.json();
    return { text: out.candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || '').join('') || 'Sin respuesta.' };
  }
  if (route === 'POST /api/logout') { run('DELETE FROM auth WHERE token=?', sha(token)); return {}; }
  if (route === 'POST /api/consent') {
    if (body?.version !== PRIVACY_VERSION) fail(409, 'El aviso cambió. Recarga la página.');
    run('UPDATE users SET consent=?, consent_at=? WHERE id=?', PRIVACY_VERSION, new Date().toISOString(), me.id);
    return { account: pub({ ...me, consent: PRIVACY_VERSION }) };
  }
  if (route === 'DELETE /api/me') {
    if (me.role === 'admin') fail(400, 'Una cuenta admin debe quitarla otro administrador.');
    run('DELETE FROM users WHERE id=?', me.id);
    return {};
  }
  if (route === 'GET /api/data') {
    return { account: pub(me), catalog: catalog(me.gym_id), color: gymColor(me.gym_id), data: Object.fromEntries(q('SELECT name,value FROM data WHERE user_id=?', me.id).map(r => [r.name, JSON.parse(r.value)])) };
  }
  if (path.startsWith('/api/org')) {
    if (me.consent !== PRIVACY_VERSION) fail(403, 'Falta aceptar el aviso de privacidad.');
    return org({ me, method: req.method, path, body, createUser, hashPw, fail });
  }
  const [, , section, id, name] = path.split('/');
  if (section === 'data' && req.method === 'PUT') {
    if (id !== me.id || !NAMES.includes(name)) fail(403, 'No permitido.');
    if (me.consent !== PRIVACY_VERSION) fail(403, 'Falta aceptar el aviso de privacidad.');
    run('INSERT INTO data VALUES(?,?,?,?) ON CONFLICT(user_id,name) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at',
      me.id, name, JSON.stringify(body.value), new Date().toISOString());
    return {};
  }

  if (section !== 'admin' || me.role !== 'admin') fail(403, 'No permitido.');
  if (route === 'GET /api/admin') {
    return { users: q('SELECT u.id,u.username,u.role,u.active,MAX(d.updated_at) AS last FROM users u LEFT JOIN data d ON d.user_id=u.id GROUP BY u.id ORDER BY u.username') };
  }
  if (route === 'POST /api/admin') { createUser(body.username, body.password); return {}; }
  if (id === me.id) fail(400, 'No puedes modificar tu propia cuenta desde aquí.');
  const [target] = q('SELECT username FROM users WHERE id=?', id);
  if (req.method === 'DELETE') run('DELETE FROM users WHERE id=?', id);
  else if (req.method === 'PATCH') {
    if ('active' in body) run('UPDATE users SET active=? WHERE id=?', body.active ? 1 : 0, id);
    if (['admin', 'user'].includes(body.role)) run('UPDATE users SET role=? WHERE id=?', body.role, id);
    if (body.password) {
      if (body.password.length < 8) fail(400, 'Mínimo 8 caracteres.');
      run('UPDATE users SET hash=? WHERE id=?', hashPw(body.password), id);
    }
    if (body.password || body.active === false) run('DELETE FROM auth WHERE user_id=?', id);
  }
  run('INSERT INTO audit VALUES(?,?,?,?)', new Date().toISOString(), me.username, req.method === 'DELETE' ? 'borrar usuario' : 'modificar usuario', target?.username || '');
  return {};
}

const DIST = resolve('dist');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json' };

createServer(async (req, res) => {
  const path = req.url.split('?')[0];
  if (path.startsWith('/api/')) {
    let status = 200, out;
    try { out = await api(req, res, path); }
    catch (e) { status = e.status || 500; out = { error: e.status ? e.message : 'Error del servidor.' }; if (!e.status) console.error(e); }
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    return res.end(JSON.stringify(out));
  }
  let file = join(DIST, path);
  if (!file.startsWith(DIST + sep) || !extname(file)) file = join(DIST, 'index.html');
  readFile(file, (err, buf) => {
    res.writeHead(err ? 404 : 200, { 'Content-Type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(err ? 'No encontrado' : buf);
  });
}).listen(PORT, () => console.log(`Sobrecarga en http://localhost:${PORT}`));
