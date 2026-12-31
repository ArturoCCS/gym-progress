import { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { kgToDisplay, displayToKg } from '../utils/units';
import { buckets, byMuscle } from '../utils/stats';
import Tutorial from './Tutorial';
import AskCoach from './AskCoach';

const Chips = ({ options, value, onPick }) => (
  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
    {options.map(([id, label]) => <button key={id} className={`gpa-chip ${value === id ? 'active' : ''}`} onClick={() => onPick(id)}>{label}</button>)}
  </div>
);
const Card = ({ title, children }) => (
  <div className="gpa-routine-card" style={{ display: 'block', marginBottom: 12 }}>
    {title && <div className="gpa-routine-name" style={{ marginBottom: 8 }}>{title}</div>}{children}
  </div>
);
const Chart = ({ Type, data, children }) => (
  <div style={{ height: 180 }}>
    <ResponsiveContainer>
      <Type data={data}>
        <XAxis dataKey="label" fontSize={11} stroke="var(--text-dim)" />
        <YAxis width={40} fontSize={11} stroke="var(--text-dim)" />
        <Tooltip contentStyle={{ background: 'var(--bg)', border: '1px solid var(--border)' }} />
        {children}
      </Type>
    </ResponsiveContainer>
  </div>
);

export default function ProgressView({ exercises, exerciseById, progressIndex, sessions, settings, onUpdateSettings }) {
  const [tab, setTab] = useState('resumen');
  const [period, setPeriod] = useState('week');
  const [metric, setMetric] = useState('series');
  const [range, setRange] = useState(7);
  const [filter, setFilter] = useState('todos');
  const [open, setOpen] = useState(null);
  const [body, setBody] = useState('');

  const unit = settings.weightUnit;
  const show = kg => Number(kgToDisplay(kg, unit));
  const goal = +settings.daysPerWeek || 3;

  const rows = exercises.filter(e => progressIndex[e.id]).map(ex => {
    const info = progressIndex[ex.id];
    const recent = info.history.slice(-6);
    const pct = recent[0].oneRM ? Math.round((recent.at(-1).oneRM / recent[0].oneRM - 1) * 100) : 0;
    const state = recent.length < 2 ? 'nuevo' : pct > 1 ? 'sube' : pct < -1 ? 'baja' : 'igual';
    const [color, text, advice] = {
      nuevo: ['var(--text-dim)', 'Falta una sesión más', 'Repítelo otra vez para poder comparar.'],
      sube: ['var(--accent-green)', `Fuerza +${pct}%`, 'Vas bien: mantén el plan.'],
      baja: ['var(--danger)', `Fuerza ${pct}%`, 'Revisa sueño y descanso, o baja un 10% el peso una sesión.'],
      igual: ['var(--plate-yellow)', 'Sin cambios', 'Busca una repetición más por serie o añade una serie.'],
    }[state];
    return { ex, info, state, color, text, advice };
  });

  const data = buckets(sessions, period, period === 'week' ? 8 : 6, +(settings.weekStart ?? 1)).map(b => ({ ...b, kg: Math.round(show(b.kg)) }));
  const [before, now] = data.slice(-2);
  const weeks = buckets(sessions, 'week', 26, +(settings.weekStart ?? 1));
  const thisWeek = weeks.at(-1).entrenos;
  let streak = 0;
  for (let i = weeks.length - 2; i >= 0 && weeks[i].entrenos >= goal; i--) streak++;
  if (thisWeek >= goal) streak++;

  const muscles = byMuscle(sessions, exerciseById, range);
  const low = byMuscle(sessions, exerciseById, 28).filter(m => m.sets < 10).sort((a, b) => a.sets - b.sets)[0];
  const falling = rows.find(r => r.state === 'baja');
  const steps = [
    thisWeek < goal && `Te faltan ${goal - thisWeek} entrenamientos para tu meta de la semana.`,
    falling && `${falling.ex.name} va a la baja. ${falling.advice}`,
    low && `${low.group}: ${low.sets} series por semana. Lo habitual para crecer son 10 a 20.`,
  ].filter(Boolean);

  const log = settings.bodyLog || [];
  const saveBody = () => {
    const kg = displayToKg(body, unit);
    if (!(kg > 0)) return;
    const date = new Date().toISOString().slice(0, 10);
    onUpdateSettings({ ...settings, bodyLog: [...log.filter(x => x.date !== date), { date, kg }] });
    setBody('');
  };

  const summary = [
    `Objetivo: ${settings.goal || 'musculo'}. Meta: ${goal} días. Equipo: ${settings.equipment || 'gym'}. Molestias: ${(settings.injuries || []).join(', ') || 'ninguna'}.`,
    `Semana actual: ${thisWeek} entrenos.`,
    ...rows.map(r => `${r.ex.name}: ${r.text}; últimas series ${r.info.lastSets.map(s => `${s.weight}kg x${s.reps}`).join(', ')}`),
  ].join('\n');

  return (
    <div className="gpa-page">
      <header className="gpa-header">
        <div className="gpa-brand"><TrendingUp size={22} /><span>PROGRESO</span></div>
        <Tutorial id="progreso" />
      </header>
      <div style={{ padding: 16 }}>
        <Chips options={[['resumen', 'Resumen'], ['musculos', 'Músculos'], ['ejercicios', 'Ejercicios'], ['cuerpo', 'Cuerpo']]} value={tab} onPick={setTab} />

        {tab === 'resumen' && (
          <>
            <Card title={`Esta semana: ${thisWeek} de ${goal} entrenamientos`}>
              <progress value={Math.min(thisWeek, goal)} max={goal} style={{ width: '100%' }} />
              <div className="gpa-routine-sub">Racha cumpliendo tu meta: {streak} {streak === 1 ? 'semana' : 'semanas'}</div>
            </Card>
            <Chips options={[['week', 'Por semana'], ['month', 'Por mes']]} value={period} onPick={setPeriod} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12, textAlign: 'center' }}>
              {[['entrenos', 'Entrenos'], ['series', 'Series'], ['kg', `${unit} movidos`]].map(([k, label]) => (
                <button key={k} className="gpa-routine-card" aria-pressed={metric === k} onClick={() => setMetric(k)}
                  style={{ display: 'block', color: 'var(--text)', borderColor: metric === k ? 'var(--accent-blue)' : undefined }}>
                  <div className="gpa-routine-sub">{label}</div><b style={{ fontSize: 22 }}>{now[k]}</b>
                  <div className="gpa-routine-sub">antes {before[k]}</div>
                </button>
              ))}
            </div>
            <Card><Chart Type={BarChart} data={data}><Bar dataKey={metric} fill="var(--accent-blue)" /></Chart></Card>
            {steps.length > 0 && <Card title="Tu siguiente paso">{steps.map(s => <p key={s} style={{ margin: '6px 0', fontSize: 13.5 }}>{s}</p>)}</Card>}
            <AskCoach summary={summary} />
          </>
        )}

        {tab === 'musculos' && (
          <>
            <Chips options={[[7, '7 días'], [28, '4 semanas']]} value={range} onPick={setRange} />
            <Card title="Series por semana">
              {muscles.map(m => {
                const [label, color] = m.sets < 10 ? ['poco', 'var(--plate-yellow)'] : m.sets <= 20 ? ['bien', 'var(--accent-green)'] : ['mucho', 'var(--danger)'];
                return (
                  <div key={m.group} style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><b>{m.group}</b><span>{m.sets} · {label}</span></div>
                    <div style={{ height: 8, background: 'var(--border)', borderRadius: 8 }}><div style={{ height: 8, borderRadius: 8, background: color, width: `${Math.min(100, m.sets * 5)}%` }} /></div>
                  </div>
                );
              })}
              <div className="gpa-routine-sub">De 10 a 20 series es una referencia habitual, no una regla.</div>
            </Card>
          </>
        )}

        {tab === 'ejercicios' && (
          <>
            <Chips options={[['todos', 'Todos'], ['sube', 'Subiendo'], ['igual', 'Estancados'], ['baja', 'Bajando']]} value={filter} onPick={setFilter} />
            {rows.filter(r => filter === 'todos' || r.state === filter).map(({ ex, info, color, text, advice }) => (
              <Card key={ex.id}>
                <button onClick={() => setOpen(open === ex.id ? null : ex.id)} style={{ all: 'unset', display: 'flex', justifyContent: 'space-between', width: '100%', cursor: 'pointer', gap: 8 }}>
                  <span className="gpa-routine-name"><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 9, background: color, marginRight: 8 }} />{ex.name}</span>
                  <span className="gpa-routine-sub">{text}</span>
                </button>
                {open === ex.id && (
                  <>
                    <p><b>{advice}</b></p>
                    <div className="gpa-routine-sub">Récord: {show(info.bestWeight)} {unit}. La línea discontinua estima lo máximo que levantarías una vez.</div>
                    <Chart Type={LineChart} data={info.history.map(h => ({ label: h.label, peso: show(h.maxWeight), fuerza: show(h.oneRM) }))}>
                      <Line dataKey="peso" stroke="var(--accent-blue)" strokeWidth={3} />
                      <Line dataKey="fuerza" stroke="var(--accent-green)" strokeDasharray="4 4" />
                    </Chart>
                    {sessions.filter(s => s.exercises.some(e => e.exerciseId === ex.id)).sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 3).map(s => (
                      <div key={s.id} className="gpa-routine-sub">{new Date(s.date).toLocaleDateString('es')}: {s.exercises.find(e => e.exerciseId === ex.id).sets.filter(x => x.completed).map(x => `${show(x.weight)}×${x.reps}`).join(' · ')}</div>
                    ))}
                  </>
                )}
              </Card>
            ))}
          </>
        )}

        {tab === 'cuerpo' && (
          <Card title="Peso corporal (opcional)">
            <div className="gpa-row-gap">
              <input className="gpa-input" type="number" inputMode="decimal" placeholder={unit} value={body} onChange={e => setBody(e.target.value)} />
              <button className="gpa-btn gpa-btn-primary" onClick={saveBody}>Guardar hoy</button>
            </div>
            {log.length > 0 && <Chart Type={LineChart} data={log.map(x => ({ label: x.date.slice(5), peso: show(x.kg) }))}><Line dataKey="peso" stroke="var(--accent-blue)" strokeWidth={3} /></Chart>}
          </Card>
        )}
      </div>
    </div>
  );
}
