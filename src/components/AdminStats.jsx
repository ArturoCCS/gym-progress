import { useEffect, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api } from '../utils/api';

const money = v => '$' + Math.round(v).toLocaleString('es-MX');
const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const KEY = 'sobrecarga:dashboard';

function csv(name, rows) {
  if (!rows.length) return window.alert('No hay datos para exportar.');
  const cols = Object.keys(rows[0]);
  const cell = x => `"${String(x ?? '').replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
  const text = [cols, ...rows.map(r => cols.map(c => r[c]))].map(r => r.map(cell).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv' }));
  a.download = name + '.csv';
  a.click();
}
const Chart = ({ data, x, y }) => (
  <ResponsiveContainer width="100%" height={200}>
    <BarChart data={data}>
      <CartesianGrid vertical={false} stroke="currentColor" strokeOpacity={0.1} />
      <XAxis dataKey={x} tick={{ fill: 'currentColor', fontSize: 11 }} />
      <YAxis allowDecimals={false} width={44} tick={{ fill: 'currentColor', fontSize: 11 }} />
      <Tooltip cursor={{ fillOpacity: 0.08 }} contentStyle={{ background: 'var(--card)', border: '1px solid var(--border)' }} />
      <Bar dataKey={y} fill="currentColor" radius={[4, 4, 0, 0]} />
    </BarChart>
  </ResponsiveContainer>
);
const Bars = ({ rows, unit = '' }) => {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return rows.length ? rows.map(([label, value]) => (
    <div className="hbar" key={label}><span>{label}</span><div><i style={{ width: `${(value / max) * 100}%` }} /></div><b>{value}{unit}</b></div>
  )) : <p className="muted">Sin datos todavía.</p>;
};
const List = ({ head, rows }) => (rows.length ? (
  <div style={{ maxHeight: 280, overflow: 'auto' }}><table>
    <thead><tr>{head.map(h => <th key={h}>{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
  </table></div>
) : <p className="muted">Sin registros.</p>);
const tally = list => Object.entries(list.reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {}));

export default function AdminStats({ info }) {
  const { me, gyms, plans } = info;
  const [gym, setGym] = useState(me.admin ? 'all' : gyms[0].id);
  const [months, setMonths] = useState(6);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [prefs, setPrefs] = useState(() => ({ order: [], hidden: [], compact: false, ...JSON.parse(localStorage.getItem(KEY) || '{}') }));
  useEffect(() => {
    api(`org/stats/${gym}/${months}/${new Date().getTimezoneOffset()}`).then(setData).catch(e => setError(e.message));
  }, [gym, months]);
  const save = change => { const next = { ...prefs, ...change }; localStorage.setItem(KEY, JSON.stringify(next)); setPrefs(next); };
  if (!data) return <p>{error || 'Cargando estadísticas…'}</p>;

  const scope = gym === 'all' ? gyms : gyms.filter(g => g.id === gym);
  const paying = scope.filter(g => g.state === 'activa' && g.amount);
  const mrr = paying.reduce((s, g) => s + g.amount, 0);
  const share = v => (data.users ? `${Math.round((v / data.users) * 100)}% del total` : '');
  const kpis = [
    ...(me.admin ? [['Ingreso mensual', money(mrr)], ['Cobrado en el periodo', money(data.collected)], ['Ticket promedio', money(paying.length ? mrr / paying.length : 0)], ['Gyms', scope.length]] : []),
    [gym === 'all' ? 'Usuarios' : 'Socios', data.users], ['Activos 7 días', data.active7, share(data.active7)], ['Activos 30 días', data.active30, share(data.active30)],
    ['Entrenos', data.workouts], ['Series efectivas', data.sets], ['Volumen (toneladas)', (data.volume / 1000).toFixed(1)], ['Duración media', `${data.minutes} min`],
  ];
  const soon = scope.filter(g => new Date(g.until) - Date.now() < 30 * 864e5).sort((a, b) => a.until.localeCompare(b.until));
  const widgets = [
    me.admin && ['income', 'Ingresos por mes', <Chart data={data.series} x="month" y="ingresos" />],
    ['workouts', 'Entrenos por mes', <Chart data={data.series} x="month" y="entrenos" />],
    ['signups', 'Altas por mes', <Chart data={data.series} x="month" y="altas" />],
    ['weekday', 'Actividad por día', <Chart data={data.weekday.map((entrenos, i) => ({ dia: DAYS[i], entrenos }))} x="dia" y="entrenos" />],
    ['hours', 'Horas pico', <Chart data={data.hours.map((entrenos, i) => ({ hora: i + 'h', entrenos }))} x="hora" y="entrenos" />],
    ['top', 'Ejercicios más usados (series)', <Bars rows={data.top} />],
    ['capacity', 'Ocupación del plan', <Bars unit="%" rows={scope.filter(g => g.limit).map(g => [g.name, Math.round((g.members / g.limit) * 100)])} />],
    me.admin && ['plans', 'Gyms por plan', <Bars rows={tally(scope.map(g => plans[g.plan].name))} />],
    me.admin && ['states', 'Estado de suscripciones', <Bars rows={tally(scope.map(g => g.state))} />],
    me.admin && ['soon', 'Vencen en 30 días o ya vencieron', <List head={['Gym', 'Vence', 'Estado']} rows={soon.map(g => [g.name, g.until, g.state])} />],
    me.admin && ['payments', 'Pagos registrados', <List head={['Fecha', 'Gym', 'Meses', 'Monto']} rows={data.payments.map(p => [p.date, p.gym || 'Eliminado', p.months, money(p.amount)])} />],
    me.admin && ['log', 'Bitácora de cambios', <List head={['Fecha', 'Quién', 'Acción', 'Sobre']} rows={data.log.map(l => [new Date(l.date).toLocaleString('es-MX'), l.user, l.action, l.detail])} />],
  ].filter(Boolean);
  const ids = widgets.map(w => w[0]);
  const order = [...prefs.order.filter(i => ids.includes(i)), ...ids.filter(i => !prefs.order.includes(i))];
  const up = i => { const next = [...order]; [next[i - 1], next[i]] = [next[i], next[i - 1]]; save({ order: next }); };

  return (
    <div className={prefs.compact ? 'compact' : ''}>
      <div className="toolbar">
        {me.admin && <select aria-label="Gym" value={gym} onChange={e => setGym(e.target.value)}><option value="all">Todos</option>{gyms.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select>}
        <select aria-label="Periodo" value={months} onChange={e => setMonths(+e.target.value)}>{[1, 3, 6, 12, 24].map(m => <option key={m} value={m}>Últimos {m} meses</option>)}</select>
        <button className="btn" onClick={() => setEditing(!editing)}>{editing ? 'Listo' : 'Personalizar'}</button>
        <button className="btn" onClick={() => csv('resumen-mensual', data.series)}>Exportar mensual</button>
        {me.admin && <button className="btn" onClick={() => csv('gyms', scope.map(g => ({ gym: g.name, plan: plans[g.plan].name, estado: g.state, socios: g.members, mensual: g.amount, vence: g.until })))}>Exportar gyms</button>}
        {me.admin && <button className="btn" onClick={() => csv('pagos', data.payments)}>Exportar pagos</button>}
      </div>
      {editing && <label><input type="checkbox" checked={prefs.compact} onChange={e => save({ compact: e.target.checked })} /> Vista compacta</label>}
      <div className="grid stats">{kpis.map(([label, value, note]) => <div className="card" key={label}><small>{label}</small><strong>{value}</strong><small>{note}</small></div>)}</div>
      <div className="widgets">
        {order.map((id, i) => {
          const [, title, content] = widgets.find(w => w[0] === id);
          const hidden = prefs.hidden.includes(id);
          if (hidden && !editing) return null;
          return (
            <section className="card" key={id} style={{ opacity: hidden ? 0.45 : 1 }}>
              <header><b>{title}</b>{editing && <span>
                <button className="btn" disabled={!i} onClick={() => up(i)}>Subir</button>
                <button className="btn" onClick={() => save({ hidden: hidden ? prefs.hidden.filter(x => x !== id) : [...prefs.hidden, id] })}>{hidden ? 'Mostrar' : 'Ocultar'}</button>
              </span>}</header>
              {content}
            </section>
          );
        })}
      </div>
    </div>
  );
}
