import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { api } from '../utils/api';
import { saveKey, userKey } from '../utils/helpers';
import { applyTheme, nextTheme, THEME_LABELS, THEMES } from '../utils/theme';
import { KINDS } from '../utils/plans';
import { MUSCLE_GROUPS } from '../utils/helpers';
import PlanEditor from './PlanEditor';
import { LayoutDashboard, Building2, Layers, Dumbbell, Users, Settings, ArrowLeft, Sun, Moon } from 'lucide-react';
import AdminStats from './AdminStats';
import './panel.css';

const DEFAULT_SETTINGS = { theme: 'oscuro' };
function readSettings(accountId) {
  try {
    const saved = JSON.parse(localStorage.getItem(userKey(accountId, 'settings')) || '{}');
    const oldPanelTheme = localStorage.getItem('sobrecarga:panel_theme');
    return { ...DEFAULT_SETTINGS, ...saved, theme: saved.theme || (oldPanelTheme === 'light' ? 'claro' : 'oscuro') };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const ICONS = { Resumen: LayoutDashboard, Gyms: Building2, Planes: Layers, Ejercicios: Dumbbell, Usuarios: Users, Personas: Users, Ajustes: Settings };
const GROUPS = { Resumen: 'Principal', Gyms: 'Gestión', Planes: 'Gestión', Ejercicios: 'Catálogo', Usuarios: 'Accesos', Personas: 'Gestión', Ajustes: 'Sistema' };

const ROLES = { owner: 'Dueño', reception: 'Recepción', trainer: 'Entrenador', member: 'Socio' };
const date = v => (v ? v.slice(0, 10) : 'Nunca');
const money = v => '$' + v.toLocaleString('es-MX');

// Ventana de edición. Cada campo: [clave, etiqueta, tipo u opciones, valor inicial]
function Dialog({ title, fields, onSave, onClose }) {
  const ref = useRef(null);
  const [v, setV] = useState(() => Object.fromEntries(fields.map(([k, , type, value]) => [k, value ?? (Array.isArray(type) ? type[0][0] : type === 'list' ? [] : '')])));
  const [item, setItem] = useState('');
  useEffect(() => { ref.current.showModal(); }, []);
  const set = (k, x) => setV(old => ({ ...old, [k]: x }));
  const add = k => { if (item.trim()) { set(k, [...v[k], item.trim()]); setItem(''); } };
  return (
    <dialog ref={ref} onClose={onClose}>
      <h3 style={{ marginTop: 0 }}>{title}</h3>
      <form onSubmit={async e => { e.preventDefault(); if (await onSave(v)) onClose(); }}>
        {fields.map(([k, label, type = 'text']) => type === 'list' ? (
          <div key={k}>
            <label>{label}<input value={item} onChange={e => setItem(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add(k); } }} /></label>
            <button type="button" className="btn" onClick={() => add(k)}>Agregar beneficio</button>
            {v[k].map((b, i) => <div key={i}>{b} <button type="button" className="btn danger" onClick={() => set(k, v[k].filter((_, j) => j !== i))}>Quitar</button></div>)}
          </div>
        ) : (
          <label key={k}>{label}{Array.isArray(type)
            ? <select value={v[k]} onChange={e => set(k, e.target.value)}>{type.map(([id, t]) => <option key={id} value={id}>{t}</option>)}</select>
            : type === 'checkbox'
              ? <input type="checkbox" checked={!!v[k]} onChange={e => set(k, e.target.checked)} />
              : <input type={type} min="0" autoComplete={type === 'password' ? 'new-password' : 'off'} value={v[k]} onChange={e => set(k, e.target.value)} />}
          </label>
        ))}
        <button className="btn main">Guardar</button>
        <button type="button" className="btn" onClick={onClose}>Cancelar</button>
      </form>
    </dialog>
  );
}

const Table = ({ head, rows }) => (
  <div className="wrap"><table>
    <thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows.length ? rows.map(([key, ...cells]) => <tr key={key}>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>) : <tr><td colSpan={head.length}>Todavía no hay registros.</td></tr>}</tbody>
  </table></div>
);
const Btn = ({ children, kind = '', ...props }) => <button type="button" className={'btn ' + kind} {...props}>{children}</button>;

export default function Panel({ account }) {
  const [info, setInfo] = useState(null);
  const [tab, setTab] = useState('Resumen');
  const [selected, setSelected] = useState('');
  const [detail, setDetail] = useState({ people: [], exercises: [] });
  const [form, setForm] = useState(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [appSettings, setAppSettings] = useState(() => readSettings(account.id));
  const settingsKey = userKey(account.id, 'settings');
  const theme = THEMES.includes(appSettings.theme) ? appSettings.theme : 'oscuro';
  const changeTheme = () => {
    const nextSettings = { ...appSettings, theme: nextTheme(theme) };
    setAppSettings(nextSettings);
    void saveKey(settingsKey, nextSettings);
  };

  useLayoutEffect(() => { applyTheme(theme); }, [theme]);
  useEffect(() => {
    let current = true;
    api('data').then(({ data }) => {
      if (current && data?.settings) setAppSettings(previous => ({ ...previous, ...data.settings }));
    }).catch(e => { if (current) setError(e.message); });
    return () => { current = false; };
  }, [account.id]);
  const fetchWorkspace = useCallback(async () => {
    const next = await api('org');
    const workspace = await api('org/g/' + (next.me.admin ? selected : next.gyms[0]?.id));
    return { info: next, detail: workspace };
  }, [selected]);
  async function load() {
    try {
      const next = await fetchWorkspace();
      setInfo(next.info);
      setDetail(next.detail);
    } catch (e) { setError(e.message); }
  }
  useEffect(() => {
    let current = true;
    fetchWorkspace()
      .then(next => {
        if (!current) return;
        setInfo(next.info);
        setDetail(next.detail);
      })
      .catch(e => { if (current) setError(e.message); });
    return () => { current = false; };
  }, [fetchWorkspace]);
  if (!info) return <div className="pn" data-theme={theme}><main>{error || 'Cargando…'} <a href="/">Volver</a></main></div>;

  const { me, gyms, plans, settings, users } = info;
  const gymId = me.admin ? selected : gyms[0]?.id;
  const gym = gyms.find(g => g.id === gymId);
  async function call(path, method, body) {
    setError('');
    try { await api(path, method, body); await load(); return true; }
    catch (e) { setError(e.message); window.alert(e.message); return false; }
  }
  const send = (action, body) => call('org/' + action, 'POST', { gym: gymId, ...body });
  const open = (title, fields, onSave) => setForm({ title, fields, onSave });
  const planList = Object.entries(plans).map(([id, p]) => [id, p.name]);
  const match = t => t.toLowerCase().includes(search.toLowerCase());
  const searchBox = <input placeholder="Buscar" aria-label="Buscar" style={{ maxWidth: 260 }} value={search} onChange={e => setSearch(e.target.value)} />;

  const planForm = (id, p = { name: '', price: 0, members: 50, reception: 2, annual: 10, perMember: 0, ownExercises: false, benefits: [] }) =>
    open(id ? 'Editar plan' : 'Nuevo plan', [['name', 'Nombre', 'text', p.name], ['price', 'Precio mensual', 'number', p.price], ['perMember', 'Cobro extra por socio', 'number', p.perMember], ['annual', 'Meses que se cobran al año (0 = sin anual)', 'number', p.annual], ['members', 'Socios (0 = sin límite)', 'number', p.members], ['reception', 'Recepcionistas (0 = sin límite)', 'number', p.reception], ['ownExercises', 'Permite ejercicios propios', 'checkbox', p.ownExercises], ['benefits', 'Beneficios', 'list', p.benefits]], v => send('savePlan', { ...v, id }));

  const people = (
    <>
      <header><h3>Personas</h3>{me.role !== 'trainer' && <Btn kind="main" onClick={() => open('Agregar persona', [['username', 'Usuario'], ['password', 'Contraseña (8 o más)', 'password'], ['role', 'Rol', me.role === 'owner' ? [['member', 'Socio'], ['trainer', 'Entrenador'], ['reception', 'Recepción']] : [['member', 'Socio']]]], v => send('newPerson', v))}>Agregar persona</Btn>}</header>
      <Table head={['Usuario', 'Rol', 'Estado', 'Último entreno', 'Acciones']} rows={detail.people.map(p => [p.id, p.username, ROLES[p.role], p.active ? 'Activo' : 'Bloqueado', date(p.last), me.role !== 'trainer' && <>
        <Btn onClick={() => send('person', { id: p.id })}>{p.active ? 'Bloquear' : 'Activar'}</Btn>
        <Btn onClick={() => open('Nueva contraseña', [['password', 'Contraseña (8 o más)', 'password']], v => send('person', { id: p.id, ...v }))}>Contraseña</Btn>
      </>])} />
    </>
  );
  const exerciseForm = e => open(e ? 'Editar ejercicio' : 'Nuevo ejercicio', [['name', 'Nombre', 'text', e?.name], ['muscleGroup', 'Grupo muscular', MUSCLE_GROUPS.map(g => [g, g]), e?.muscleGroup]], v => send('exercise', { ...e, ...v }));
  const exercises = (
    <>
      <header><h3>{gymId ? 'Ejercicios del gym' : 'Catálogo global'}</h3><Btn kind="main" onClick={() => exerciseForm()}>Agregar ejercicio</Btn></header>
      <Table head={['Ejercicio', 'Grupo', 'Visible', 'Acciones']} rows={detail.exercises.filter(e => match(e.name)).map(e => [e.id, e.name, e.muscleGroup, e.hidden ? 'No' : 'Sí', <>
        <Btn onClick={() => exerciseForm(e)}>Editar</Btn>
        <Btn onClick={() => send('exercise', { ...e, hidden: !e.hidden })}>{e.hidden ? 'Mostrar' : 'Quitar'}</Btn>
        {gymId && e.changed && <Btn onClick={() => send('exercise', { id: e.id, restore: true })}>Restaurar</Btn>}
      </>])} />
    </>
  );
  const tabs = me.admin ? ['Resumen', 'Gyms', 'Planes', 'Ejercicios', 'Usuarios', 'Ajustes'] : ['Resumen', 'Personas', ...(me.role === 'reception' ? [] : ['Ejercicios'])];

  return (
    <div className="pn" data-theme={theme}>
      <nav className="pn-sidebar" aria-label="Navegación de administración">
        <a className="pn-brand" href="/">
          <span className="pn-brand-mark"><Dumbbell size={20} /></span>
          <span><b>SOBRECARGA</b><small>Gestión de gimnasios</small></span>
        </a>
        <div className="pn-nav-items">
          {tabs.map((t, i) => {
            const Icon = ICONS[t];
            const group = GROUPS[t];
            const showGroup = group && group !== GROUPS[tabs[i - 1]];
            return (
              <div className="pn-nav-entry" key={t}>
                {showGroup && <small className="pn-nav-group">{group}</small>}
                <button aria-label={t} aria-current={t === tab} onClick={() => { setTab(t); setSearch(''); setSelected(''); setEditing(false); }}>
                  <Icon size={18} /><span>{t}</span>
                </button>
              </div>
            );
          })}
        </div>
        <div className="pn-sidebar-footer">
          <button className="pn-theme-toggle" aria-label={`Cambiar tema. Actual: ${THEME_LABELS[theme]}`} onClick={changeTheme}>
            {theme === 'claro' ? <Moon size={17} /> : <Sun size={17} />}
            <span>Tema: {THEME_LABELS[theme]}</span>
          </button>
          <a className="pn-return-link" href="/" aria-label="Volver a la app"><ArrowLeft size={17} /><span>Volver a la app</span></a>
        </div>
      </nav>
      <main className="pn-main">
        <header className="pn-main-header">
          <div className="pn-title-wrap">
            <small className="pn-eyebrow">ESPACIO DE TRABAJO</small>
            <h2>{gym && me.admin ? gym.name : tab}</h2>
          </div>
          <div className="pn-header-actions">
            {['Gyms', 'Ejercicios', 'Usuarios'].includes(tab) && !selected && searchBox}
            <div className="pn-user-chip">
              <span className="pn-avatar">{(account.username || 'U').slice(0, 1).toUpperCase()}</span>
              <span><b>{account.username}</b><small>{me.admin ? 'Administración' : ROLES[me.role] || 'Equipo'}</small></span>
            </div>
          </div>
        </header>
        {error && <p role="alert" style={{ color: 'var(--danger)' }}>{error}</p>}

        {tab === 'Resumen' && (
          <>
            <AdminStats info={info} />
            {!me.admin && <><h3>Tu plan incluye</h3><ul>{plans[gym.plan].benefits.map(b => <li key={b}>{b}</li>)}</ul></>}
          </>
        )}

        {tab === 'Gyms' && !gym && (
          <>
            <Btn kind="main" onClick={() => open('Nuevo gym', [['name', 'Nombre del gym'], ['username', 'Usuario del dueño'], ['password', 'Contraseña (8 o más)', 'password'], ['plan', 'Plan', planList], ['kind', 'Tipo', Object.entries(KINDS)]], v => send('newGym', v))}>Agregar gym</Btn>
            <Table head={['Gym', 'Plan', 'Socios', 'Mensual', 'Estado', '']} rows={gyms.filter(g => match(g.name)).map(g => [g.id, g.name, `${plans[g.plan].name} (${KINDS[g.kind]})`, g.members, money(g.amount), g.state, <Btn onClick={() => setSelected(g.id)}>Administrar</Btn>])} />
          </>
        )}
        {tab === 'Gyms' && gym && editing && <PlanEditor gym={gym} plans={plans} settings={settings} onSave={v => send('setGym', v)} onCancel={() => setEditing(false)} />}
        {tab === 'Gyms' && gym && !editing && (
          <>
            <div className="grid stats">
              {[['Plan', plans[gym.plan].name], ['Pago mensual', money(gym.amount)], ['Socios', gym.limit ? `${gym.members} / ${gym.limit}` : gym.members], ['Vence', gym.until]].map(([l, x]) => <div className="card" key={l}><small>{l}</small><strong>{x}</strong></div>)}
            </div>
            <p className="muted">{KINDS[gym.kind]}, {gym.state}.</p>
            <Btn kind="main" onClick={() => setEditing(true)}>Cambiar plan y extras</Btn>
            <Btn onClick={() => open('Registrar pago', [['months', 'Periodo', [['1', 'Mensual'], ['12', 'Anual']]], ['amount', 'Monto (vacío = calculado)', 'number']], v => send('pay', v))}>Registrar pago</Btn>
            <Btn onClick={() => setSelected('')}>Volver a la lista</Btn>
            <Btn kind="danger" onClick={async () => { if (window.confirm(`¿Eliminar ${gym.name}? Sus usuarios quedan sin gym.`) && await send('deleteGym')) setSelected(''); }}>Eliminar gym</Btn>
            {people}{exercises}
          </>
        )}

        {tab === 'Planes' && (
          <>
            <Btn kind="main" onClick={() => planForm()}>Agregar plan</Btn>
            <div className="grid" style={{ marginTop: 12 }}>
              {Object.entries(plans).map(([id, p]) => (
                <div className="card" key={id}>
                  <b>{p.name}</b><h2>{money(p.price)}</h2>
                  <small>al mes{p.perMember ? ` más ${money(p.perMember)} por socio` : ''}</small>
                  <p>{p.members || 'Sin límite de'} socios<br />{p.reception || 'Sin límite de'} recepcionistas<br />{p.ownExercises ? 'Con' : 'Sin'} ejercicios propios</p>
                  <ul>{p.benefits.map(b => <li key={b}>{b}</li>)}</ul>
                  <Btn onClick={() => planForm(id, p)}>Editar</Btn>
                  <Btn kind="danger" onClick={() => window.confirm(`¿Eliminar el plan ${p.name}?`) && send('deletePlan', { id })}>Eliminar</Btn>
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'Personas' && people}
        {tab === 'Ejercicios' && exercises}

        {tab === 'Usuarios' && (
          <>
            <Btn kind="main" onClick={() => open('Nuevo usuario', [['username', 'Usuario'], ['password', 'Contraseña (8 o más)', 'password']], v => call('admin', 'POST', v))}>Agregar usuario</Btn>
            <Table head={['Usuario', 'Rol', 'Gym', 'Regalo', 'Actividad', 'Acciones']} rows={users.filter(u => match(u.username)).map(u => [u.id, u.username + (u.active ? '' : ' (bloqueado)'), u.role === 'admin' ? 'Admin' : 'Usuario', u.gym || 'Individual', u.tag ? `${u.tag} hasta ${u.tag_until}` : '', date(u.last), <>
              <Btn onClick={() => open('Tester o cortesía', [['kind', 'Tipo', [['tester', 'Tester'], ['courtesy', 'Cortesía'], ['none', 'Ninguno']]], ['until', 'Vence', 'date']], v => send('tag', { ...v, username: u.username }))}>Regalo</Btn>
              {u.id !== account.id && <>
                <Btn onClick={() => call('admin/' + u.id, 'PATCH', { active: !u.active })}>{u.active ? 'Bloquear' : 'Activar'}</Btn>
                <Btn onClick={() => call('admin/' + u.id, 'PATCH', { role: u.role === 'admin' ? 'user' : 'admin' })}>{u.role === 'admin' ? 'Quitar admin' : 'Hacer admin'}</Btn>
                <Btn onClick={() => open('Nueva contraseña', [['password', 'Contraseña (8 o más)', 'password']], v => call('admin/' + u.id, 'PATCH', v))}>Contraseña</Btn>
                <Btn kind="danger" onClick={() => window.confirm(`¿Borrar a ${u.username} y sus datos?`) && call('admin/' + u.id, 'DELETE')}>Borrar</Btn>
              </>}
            </>])} />
          </>
        )}

        {tab === 'Ajustes' && (
          <>
            <Table head={['Ajuste', 'Valor']} rows={[['founder', 'Descuento de fundador (%)'], ['trialDays', 'Días de prueba'], ['grace', 'Días de gracia'], ['readonly', 'Atraso máximo en solo lectura (días)'], ['packSize', 'Socios por paquete extra'], ['packPrice', 'Precio del paquete extra']].map(([k, label]) => [k, label, settings[k]])} />
            <Btn kind="main" onClick={() => open('Cambiar ajustes', Object.entries(settings).map(([k, v]) => [k, { founder: 'Descuento de fundador (%)', trialDays: 'Días de prueba', grace: 'Días de gracia', readonly: 'Atraso máximo en solo lectura (días)', packSize: 'Socios por paquete', packPrice: 'Precio del paquete' }[k], 'number', v]), v => send('settings', v))}>Cambiar ajustes</Btn>
          </>
        )}
        {form && <Dialog {...form} onClose={() => setForm(null)} />}
      </main>
    </div>
  );
}
