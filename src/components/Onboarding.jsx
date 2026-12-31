import { useState, useLayoutEffect } from 'react';
import { House, Check, TrendingUp, Settings, ChevronLeft, ChevronRight } from 'lucide-react';
import { Steps } from './Modals';
import RepsVisual from './RepsVisual';
import { applyTheme } from '../utils/theme';
import { goalOf } from '../utils/coach';

const DEFAULTS = { level: 'nuevo', logMode: 'guiado', goal: 'musculo', effortMethod: 'none', daysPerWeek: '3', weightUnit: 'kg', theme: 'oscuro', weekStart: '1', rest: 'auto' };

const QUESTIONS = [
  { name: 'Experiencia', title: '¿Cuánto tiempo llevas entrenando?', why: 'Para mostrarte solo el detalle que necesitas.', options: [
    ['Estoy empezando', 'Te guiamos serie por serie', { level: 'nuevo', logMode: 'guiado' }],
    ['Ya entreno seguido', 'Marcas varias series de una vez', { level: 'medio', logMode: 'rapido' }],
    ['Tengo experiencia', 'Tabla con todo el detalle', { level: 'avanzado', logMode: 'lista' }]] },
  { name: 'Objetivo', title: '¿Qué quieres lograr?', why: 'Define las repeticiones que te proponemos.', options: [
    ['Más músculo', '10 repeticiones', { goal: 'musculo' }], ['Más fuerza', '5 repeticiones', { goal: 'fuerza' }], ['Más resistencia', '15 repeticiones', { goal: 'resistencia' }]] },
  { name: 'Esfuerzo', title: '¿Anotas qué tan dura fue cada serie?', why: 'Sirve para avisarte cuándo subir peso.', visual: true, options: [
    ['No, solo anotar', 'Peso, repeticiones y listo', { effortMethod: 'none' }],
    ['Con palabras', 'Fácil · Bien · Duro · Al límite', { effortMethod: 'simple' }],
    ['Con RIR', 'Cuántas repeticiones más podías hacer', { effortMethod: 'rir' }],
    ['Con RPE', 'Del 6 al 10, qué tan duro fue', { effortMethod: 'rpe' }]] },
  { name: 'Días por semana', title: '¿Cuántos días quieres entrenar?', why: 'Será tu meta semanal.', options: [
    ['2 días', '', { daysPerWeek: '2' }], ['3 días', '', { daysPerWeek: '3' }], ['4 días', '', { daysPerWeek: '4' }], ['5 o más', '', { daysPerWeek: '5' }]] },
  { name: 'Unidad', title: '¿Qué pesas usa tu gimnasio?', why: 'Así ves los números como en los discos.', options: [
    ['Kilos (kg)', '', { weightUnit: 'kg' }], ['Libras (lb)', '', { weightUnit: 'lb' }]] },
  { name: 'Colores', title: '¿Cómo quieres ver la app?', why: 'Cambia al momento; pruébalo.', options: [
    ['Oscuro', '', { theme: 'oscuro' }], ['Claro', 'Mejor con mucha luz', { theme: 'claro' }], ['Negro', 'Ahorra batería en pantallas OLED', { theme: 'negro' }]] },
];
// No se preguntan: aparecen en el resumen con un valor recomendado.
const EXTRAS = [
  { name: 'La semana empieza', title: '¿Qué día empieza tu semana?', why: 'Ordena tu calendario y tus gráficas.', options: [
    ['Lunes', '', { weekStart: '1' }], ['Domingo', '', { weekStart: '0' }]] },
  { name: 'Descanso', title: '¿Cuánto descansas entre series?', why: 'El reloj arranca solo al marcar una serie.', options: [
    ['Según mi objetivo', '', { rest: 'auto' }], ['1 minuto', '', { rest: '60' }], ['2 minutos', '', { rest: '120' }], ['3 minutos', '', { rest: '180' }]] },
];
const ALL = [...QUESTIONS, ...EXTRAS];
const TOUR = [
  { id: 'inicio', Icon: House, title: 'Inicio', text: 'Tu semana y la rutina que toca.' },
  { id: 'registrar', Icon: Check, title: 'Entrenar', text: 'Revisa peso y repeticiones, marca cada serie al terminar y el descanso empezará automáticamente.' },
  { id: 'progreso', Icon: TrendingUp, title: 'Progreso', text: 'Un color por ejercicio te dice cómo vas.' },
  { id: 'ajustes', Icon: Settings, title: 'Perfil', text: 'Ahí cambias todo esto cuando quieras.' },
];

const Screen = ({ children, footer }) => (
  <div className="gpa">
    <div className="gpa-page gpa-fullscreen">
      <div className="gpa-scroll">{children}</div>
      <div className="gpa-bottom-bar">{footer}</div>
    </div>
  </div>
);
const Main = ({ children, onClick }) => <button className="gpa-btn gpa-btn-primary gpa-btn-lg" style={{ width: '100%' }} onClick={onClick}>{children}</button>;

function Preview({ values }) {
  const effort = { simple: 'Bien', rir: 'RIR 2', rpe: 'RPE 8' }[values.effortMethod];
  return (
    <div className="gpa-routine-card" style={{ display: 'block', marginBottom: 16 }}>
      <div className="gpa-routine-sub">ASÍ SE VERÁ</div>
      <div className="gpa-routine-name">Press de banca</div>
      {[1, 2].map(n => (
        <div key={n} style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, padding: 10, borderRadius: 8, border: '1px solid var(--border)', fontSize: 13 }}>
          <b>Serie {n}</b><span>{values.weightUnit === 'lb' ? '95 lb' : '40 kg'}</span><span>{goalOf(values).reps} reps</span>{effort && <span>{effort}</span>}
        </div>
      ))}
    </div>
  );
}

export default function Onboarding({ settings, onDone }) {
  const [step, setStep] = useState('welcome');
  const [editing, setEditing] = useState(false);
  const [values, setValues] = useState(() => Object.fromEntries(Object.entries(DEFAULTS).map(([k, v]) => [k, String(settings[k] ?? v)])));
  useLayoutEffect(() => { applyTheme(values.theme); }, [values.theme]);
  const selected = v => Object.entries(v).every(([k, x]) => values[k] === x);

  if (step === 'tour') return <div className="gpa"><Steps steps={TOUR} onClose={() => onDone(values)} /></div>;

  if (step === 'welcome') return (
    <Screen footer={<Main onClick={() => setStep('intro')}>Empezar</Main>}>
      <div className="gpa-brand">SOBRECARGA</div>
      <div className="gpa-routine-card" style={{ display: 'block', margin: '24px 0' }}>
        {[['Semana 1', '40 kg', 60], ['Semana 2', '42.5 kg', 75], ['Semana 3', '45 kg', 92]].map(([week, kg, w]) => (
          <div key={week} style={{ marginBottom: 12, fontSize: 13 }}>
            {week} · <b>{kg}</b>
            <div style={{ height: 10, width: `${w}%`, borderRadius: 8, background: 'var(--accent-blue)', marginTop: 4 }} />
          </div>
        ))}
      </div>
      <h1>Anota tu entreno y sabrás cuándo subir.</h1>
      <p className="gpa-routine-sub">Peso, series y repeticiones en pocos toques.</p>
    </Screen>
  );

  if (step === 'intro') return (
    <Screen footer={<>
      <Main onClick={() => setStep(0)}>Personalizar</Main>
      <button className="gpa-link-btn faint" style={{ margin: '12px auto 0' }} onClick={() => { applyTheme(settings.theme); onDone({}); }}>Saltar y usar lo recomendado</button>
    </>}>
      <h2>Ajústala a tu forma de entrenar</h2>
      <p className="gpa-routine-sub">Son {QUESTIONS.length} preguntas cortas, una a la vez. Todo se puede cambiar después en Perfil.</p>
    </Screen>
  );

  if (step === 'review') return (
    <Screen footer={<Main onClick={() => setStep('tour')}>Guardar y seguir</Main>}>
      <h2>Revisa tu configuración</h2>
      <p className="gpa-routine-sub">Toca cualquiera para cambiarlo.</p>
      {ALL.map((q, i) => (
        <button key={q.name} className="gpa-routine-card" style={{ width: '100%', color: 'var(--text)', marginBottom: 6, cursor: 'pointer' }} onClick={() => { setEditing(true); setStep(i); }}>
          <span className="gpa-routine-name">{q.name}</span>
          <span className="gpa-routine-sub">{q.options.find(o => selected(o[2]))?.[0]} <ChevronRight size={14} style={{ verticalAlign: -2 }} /></span>
        </button>
      ))}
    </Screen>
  );

  const q = ALL[step];
  const next = () => setStep(editing || step + 1 >= QUESTIONS.length ? 'review' : step + 1);
  return (
    <Screen footer={<Main onClick={next}>Continuar</Main>}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button className="gpa-icon-btn" aria-label="Atrás" onClick={() => setStep(editing ? 'review' : step ? step - 1 : 'intro')}><ChevronLeft size={20} /></button>
        <div style={{ flex: 1, textAlign: 'center', fontSize: 12 }}>
          {editing ? 'Editar' : `Paso ${step + 1} de ${QUESTIONS.length}`}
          {!editing && <progress value={step + 1} max={QUESTIONS.length} style={{ width: '100%' }} />}
        </div>
        <span style={{ width: 32 }} />
      </div>
      <Preview values={values} />
      <h2>{q.title}</h2>
      <p className="gpa-routine-sub">{q.why}</p>
      {q.visual && <RepsVisual />}
      {q.options.map(([label, hint, v]) => (
        <button key={label} className="gpa-routine-card" aria-pressed={selected(v)} onClick={() => setValues({ ...values, ...v })}
          style={{ display: 'block', width: '100%', textAlign: 'left', color: 'var(--text)', marginBottom: 8, cursor: 'pointer', borderColor: selected(v) ? 'var(--accent-blue)' : undefined }}>
          <div className="gpa-routine-name">{selected(v) ? '● ' : '○ '}{label}</div>
          {hint && <div className="gpa-routine-sub">{hint}</div>}
        </button>
      ))}
    </Screen>
  );
}
