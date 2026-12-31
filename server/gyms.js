import { randomUUID } from 'node:crypto';
import { stats } from './stats.js';
import { DEFAULT_EXERCISES } from '../src/data/seed.js';
import { DEFAULT_PLANS, SETTINGS, KINDS, limit, monthly, stateOf } from '../src/utils/plans.js';

let q, run;
const plans = () => Object.fromEntries(q('SELECT * FROM plans').map(r => [r.id, JSON.parse(r.data)]));
const settings = () => ({ ...SETTINGS, ...JSON.parse(q('SELECT data FROM config')[0]?.data || '{}') });
const num = v => Math.max(0, parseInt(v) || 0);
export function setup(db) {
  q = (s, ...a) => db.prepare(s).all(...a);
  run = (s, ...a) => db.prepare(s).run(...a);
  db.exec(`CREATE TABLE IF NOT EXISTS gyms(id TEXT PRIMARY KEY, name TEXT NOT NULL, plan TEXT, kind TEXT, packs INTEGER DEFAULT 0, until TEXT);
  CREATE TABLE IF NOT EXISTS payments(gym TEXT, amount INTEGER, months INTEGER, date TEXT);
  CREATE TABLE IF NOT EXISTS exercises(gym TEXT, id TEXT, name TEXT, grp TEXT, hidden INTEGER DEFAULT 0, PRIMARY KEY(gym,id));`);
  db.exec(`CREATE TABLE IF NOT EXISTS plans(id TEXT PRIMARY KEY, data TEXT);
  CREATE TABLE IF NOT EXISTS config(id INTEGER PRIMARY KEY, data TEXT);`);
  if (!q('SELECT 1 FROM plans').length) for (const [id, p] of Object.entries(DEFAULT_PLANS)) run('INSERT OR IGNORE INTO plans VALUES(?,?)', id, JSON.stringify(p));
  const gymCols = q('PRAGMA table_info(gyms)').map(c => c.name);
  if (!gymCols.includes('price')) db.exec('ALTER TABLE gyms ADD COLUMN price INTEGER; ALTER TABLE gyms ADD COLUMN color TEXT');
  for (const c of ['xrec', 'xown']) if (!q('PRAGMA table_info(gyms)').some(x => x.name === c)) db.exec(`ALTER TABLE gyms ADD COLUMN ${c} INTEGER DEFAULT 0`);
  db.exec('CREATE TABLE IF NOT EXISTS audit(date TEXT, user TEXT, action TEXT, detail TEXT)');
  const cols = q('PRAGMA table_info(users)').map(c => c.name);
  for (const c of ['gym_id', 'gym_role', 'tag', 'tag_until']) if (!cols.includes(c)) db.exec(`ALTER TABLE users ADD COLUMN ${c} TEXT`);
  for (const e of DEFAULT_EXERCISES) run("INSERT OR IGNORE INTO exercises(gym,id,name,grp) VALUES('',?,?,?)", e.id, e.name, e.muscleGroup);
}

export const catalog = gym => Object.values(Object.fromEntries(
  q("SELECT * FROM exercises WHERE gym IN ('',?) ORDER BY gym", gym || '')
    .map(e => [e.id, { id: e.id, name: e.name, muscleGroup: e.grp, hidden: !!e.hidden, changed: e.gym !== '' }])));

const count = (gym, role) => q('SELECT COUNT(*) n FROM users WHERE gym_id=? AND gym_role=? AND active=1', gym, role)[0].n;
const view = g => {
  const members = count(g.id, 'member');
  const p = plans()[g.plan], s = settings();
  return { ...g, members, limit: limit(g, p, s), amount: monthly(g, members, p, s), state: stateOf(g.until, s) };
};
export const gymColor = id => q('SELECT color FROM gyms WHERE id=?', id || '')[0]?.color || null;
const day = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

export function org({ me, method, path, body, createUser, hashPw, fail }) {
  const [, , , action, param] = path.split('/');
  const admin = me.role === 'admin';
  if (!admin && !['owner', 'reception', 'trainer'].includes(me.gym_role)) fail(403, 'No permitido.');
  const role = admin ? 'owner' : me.gym_role;
  const gymId = admin ? (body?.gym ?? param ?? '') : me.gym_id;
  const [gym] = q('SELECT * FROM gyms WHERE id=?', gymId);
  const all = plans(), cfg = settings();
  if (!admin) {
    const state = stateOf(gym.until, cfg);
    if (state === 'suspendida') fail(403, 'Suscripción suspendida.');
    if (state === 'solo lectura' && method === 'POST') fail(403, 'Suscripción en solo lectura.');
  }
  if (method === 'GET') {
    const [, , , , , months, tz] = path.split('/');
    if (action === 'stats') return stats(q, admin ? (param === 'all' ? '' : param) : gymId, months, tz, admin);
    if (action === 'g') return {
      people: q("SELECT id,username,active,gym_role AS role,(SELECT updated_at FROM data WHERE user_id=users.id AND name='sessions') AS last FROM users WHERE gym_id=? ORDER BY username", gymId),
      exercises: catalog(gymId),
    };
    return {
      me: { admin, role },
      gyms: q('SELECT * FROM gyms WHERE ?=1 OR id=? ORDER BY name', admin ? 1 : 0, me.gym_id || '').map(view),
      plans: all, settings: cfg,
      users: admin ? q("SELECT u.id,u.username,u.role,u.active,u.tag,u.tag_until,g.name AS gym,(SELECT MAX(updated_at) FROM data WHERE user_id=u.id) AS last FROM users u LEFT JOIN gyms g ON g.id=u.gym_id ORDER BY u.username") : [],
    };
  }
  const assign = (user, id, r) => run('UPDATE users SET gym_id=?, gym_role=? WHERE id=?', id, r, user.id);
  if (['newGym', 'setGym', 'pay', 'tag', 'deleteGym', 'savePlan', 'deletePlan', 'settings'].includes(action) && !admin) fail(403, 'No permitido.');
  if (action === 'newGym' || action === 'setGym') {
    const plan = all[body.plan] ? body.plan : 'trial';
    const kind = KINDS[body.kind] ? body.kind : 'paid';
    const until = body.until || (action === 'setGym' ? gym.until : day(plan === 'trial' ? cfg.trialDays : 30));
    const packs = num(body.packs);
    const price = body.price === '' || body.price == null ? null : num(body.price);
    if (action === 'setGym') run('UPDATE gyms SET name=?,plan=?,kind=?,packs=?,until=?,price=?,color=? WHERE id=?', body.name?.trim() || gym.name, plan, kind, packs, until, price, body.color || null, gymId);
    if (action === 'setGym') run('UPDATE gyms SET xrec=?, xown=? WHERE id=?', num(body.xrec), body.xown ? 1 : 0, gymId);
    else {
      if (!body.name?.trim()) fail(400, 'Falta el nombre del gym.');
      const owner = createUser(body.username, body.password);
      const id = randomUUID();
      run('INSERT INTO gyms(id,name,plan,kind,packs,until) VALUES(?,?,?,?,?,?)', id, body.name.trim(), plan, kind, packs, until);
      assign(owner, id, 'owner');
    }
  } else if (action === 'deleteGym') {
    run('UPDATE users SET gym_id=NULL, gym_role=NULL WHERE gym_id=?', gymId);
    run('DELETE FROM exercises WHERE gym=? AND gym<>?', gymId, '');
    run('DELETE FROM gyms WHERE id=?', gymId);
  } else if (action === 'savePlan') {
    if (!body.name?.trim()) fail(400, 'Falta el nombre del plan.');
    const data = { name: body.name.trim(), ownExercises: !!body.ownExercises, benefits: (body.benefits || []).map(String).filter(Boolean) };
    for (const k of ['price', 'members', 'reception', 'annual', 'perMember']) data[k] = num(body[k]);
    run('INSERT OR REPLACE INTO plans VALUES(?,?)', body.id || 'p_' + randomUUID(), JSON.stringify(data));
  } else if (action === 'deletePlan') {
    if (body.id === 'trial' || q('SELECT 1 FROM gyms WHERE plan=?', body.id).length) fail(409, 'No se puede: es el plan de prueba o hay gyms que lo usan.');
    run('DELETE FROM plans WHERE id=?', body.id);
  } else if (action === 'settings') {
    const next = Object.fromEntries(Object.keys(SETTINGS).map(k => [k, num(body[k])]));
    next.founder = Math.min(100, next.founder);
    run('INSERT OR REPLACE INTO config VALUES(1,?)', JSON.stringify(next));
  } else if (action === 'pay') {
    const annual = all[gym.plan].annual;
    const months = body.months === '12' && annual ? 12 : 1;
    const amount = parseInt(body.amount) || view(gym).amount * (months === 12 ? annual : 1);
    const next = new Date(gym.until > day(0) ? gym.until : day(0));
    next.setMonth(next.getMonth() + months);
    run('INSERT INTO payments VALUES(?,?,?,?)', gymId, amount, months, day(0));
    run('UPDATE gyms SET until=? WHERE id=?', next.toISOString().slice(0, 10), gymId);
  } else if (action === 'tag') {
    run('UPDATE users SET tag=?, tag_until=? WHERE username=?', KINDS[body.kind] || null, body.until || day(90), body.username);
  } else if (action === 'newPerson') {
    const r = ['reception', 'trainer'].includes(body.role) ? body.role : 'member';
    if (!gym || role === 'trainer' || (role === 'reception' && r !== 'member')) fail(403, 'No permitido.');
    if (r === 'member' && limit(gym, all[gym.plan], cfg) && count(gymId, r) >= limit(gym, all[gym.plan], cfg)) fail(409, 'Llegaste al límite de socios de tu plan.');
    if (r === 'reception' && all[gym.plan].reception && count(gymId, r) >= all[gym.plan].reception + gym.xrec) fail(409, 'Límite de recepcionistas del plan.');
    assign(createUser(body.username, body.password), gymId, r);
  } else if (action === 'person') {
    const [u] = q("SELECT * FROM users WHERE id=? AND gym_id=? AND role<>'admin'", body.id, gymId);
    if (!u || role === 'trainer' || (role === 'reception' && u.gym_role !== 'member') || (!admin && u.gym_role === 'owner')) fail(403, 'No permitido.');
    if (body.password) {
      if (body.password.length < 8) fail(400, 'Mínimo 8 caracteres.');
      run('UPDATE users SET hash=? WHERE id=?', hashPw(body.password), u.id);
    } else {
      if (!u.active && u.gym_role === 'member' && limit(gym, all[gym.plan], cfg) && count(gymId, 'member') >= limit(gym, all[gym.plan], cfg)) fail(409, 'Límite de socios alcanzado.');
      if (!u.active && u.gym_role === 'reception' && all[gym.plan].reception && count(gymId, 'reception') >= all[gym.plan].reception + gym.xrec) fail(409, 'Límite de recepcionistas.');
      run('UPDATE users SET active=? WHERE id=?', u.active ? 0 : 1, u.id);
    }
    run('DELETE FROM auth WHERE user_id=?', u.id);
  } else if (action === 'exercise') {
    if (role === 'reception') fail(403, 'No permitido.');
    if (body.restore) { if (gymId) run('DELETE FROM exercises WHERE gym=? AND id=?', gymId, body.id); return {}; }
    if (!body.name?.trim()) fail(400, 'Falta el nombre.');
    if (!body.id && !admin && !all[gym.plan].ownExercises && !gym.xown) fail(403, 'Ejercicios propios requieren plan Pro.');
    run('INSERT OR REPLACE INTO exercises VALUES(?,?,?,?,?)', gymId, body.id || 'ex_' + randomUUID(), body.name.trim(), body.muscleGroup || 'Otros', body.hidden ? 1 : 0);
  } else fail(404, 'No existe.');
  run('INSERT INTO audit VALUES(?,?,?,?)', new Date().toISOString(), me.username, action, gym?.name || body.name || body.username || '');
  return {};
}
