import { TIPS } from '../utils/tips';
import { INJURIES } from '../utils/profile';

const GROUPS = [
  ['Sobre ti', [
    ['daysPerWeek', 'Días por semana', 'Es tu meta y se usa para tu racha.', '3', [['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6']]],
    ['equipment', 'Dónde entrenas', 'El coach con IA propone ejercicios según esto.', 'gym', [['gym', 'Gimnasio'], ['mancuernas', 'Mancuernas'], ['casa', 'Casa sin equipo']]],
  ]],
  ['Tu entrenamiento', [
    ['goal', 'Objetivo', 'Afecta las repeticiones y el descanso que te proponemos.', 'musculo', [
      ['musculo', 'Músculo', '10 reps y 90 s de descanso.'], ['fuerza', 'Fuerza', '5 reps y 3 min de descanso.'], ['resistencia', 'Resistencia', '15 reps y 60 s de descanso.']]],
  ]],
  ['Tus series (puedes cambiarlas en cada ejercicio)', [
    ['defSets', 'Series por ejercicio', 'Para ejercicios sin historial ni plan propio.', '3', [['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']]],
    ['defReps', 'Repeticiones', 'Automático usa las de tu objetivo.', 'auto', [['auto', 'Automático'], ['6', '6'], ['8', '8'], ['10', '10'], ['12', '12'], ['15', '15']]],
    ['rest', 'Descanso', 'Se usa en el modo guiado.', 'auto', [['auto', 'Automático'], ['60', '60 s'], ['90', '90 s'], ['120', '2 min'], ['180', '3 min']]],
    ['step', 'Cuánto subir de peso', 'Lo que suman el botón + y las sugerencias, en tu unidad.', 'auto', [['auto', 'Automático'], ['1.25', '1.25'], ['2.5', '2.5'], ['5', '5']]],
  ]],
  ['Durante la rutina', [
    ['logMode', 'Forma de registrar', 'Cambia la pantalla al entrenar. Tus datos son los mismos.', 'lista', [
      ['guiado', 'Guiado', 'Una serie a la vez, con descanso.'], ['rapido', 'Rápido', 'Marcas todas las series juntas.'], ['lista', 'Lista', 'Tabla completa, con tipo de serie.']]],
    ['effortMethod', 'Esfuerzo por serie', 'Ayuda a decidir si subes o repites peso.', 'none', [
      ['none', 'No preguntar', 'Solo anotas peso y repeticiones.'], ['simple', 'Con palabras', 'Fácil, Bien, Duro o Al límite.'],
      ['rir', 'RIR', 'Cuántas reps más podías hacer (0 a 5).'], ['rpe', 'RPE', 'Qué tan duro fue, de 6 a 10.'], ['both', 'Ambos', 'Marcas uno y calculamos el otro.']]],
  ]],
  ['Calendario', [
    ['weekStart', 'La semana empieza', 'Ordena tu calendario y tus gráficas.', '1', [['1', 'Lunes'], ['0', 'Domingo']]],
  ]],
  ['Medidas', [
    ['weightUnit', 'Unidad de peso', 'Solo cambia cómo se ven los números; no pierdes historial.', 'kg', [
      ['kg', 'Kilos', 'Discos en kilos.'], ['lb', 'Libras', 'Discos en libras.']]],
  ]],
];

export default function Preferences({ settings, onChange }) {
  return (
    <>
      {GROUPS.map(([group, items]) => (
        <details key={group} className="gpa-settings-group">
          <summary>{group}<span aria-hidden="true">⌄</span></summary>
          <div className="gpa-settings-group-content">
          {items.map(([key, title, why, def, options]) => {
            const value = settings[key] || def;
            return (
              <div key={key} className="gpa-routine-card" style={{ display: 'block', marginBottom: 10 }}>
                <div className="gpa-routine-name">{title}</div>
                <div className="gpa-routine-sub">{why}</div>
                <div style={{ display: 'flex', gap: 6, margin: '10px 0 6px', flexWrap: 'wrap' }}>
                  {options.map(([id, label]) => (
                    <button key={id} className={`gpa-chip ${value === id ? 'active' : ''}`} aria-pressed={value === id} onClick={() => onChange({ ...settings, [key]: id })}>{label}</button>
                  ))}
                </div>
                <div style={{ fontSize: 12.5 }}>{options.find(o => o[0] === value)?.[2]}</div>
              </div>
            );
          })}
          </div>
        </details>
      ))}
      <details className="gpa-settings-group">
        <summary>Molestias y ayuda<span aria-hidden="true">⌄</span></summary>
        <div className="gpa-settings-group-content">
          <div className="gpa-routine-card" style={{ display: 'block', marginBottom: 10 }}>
            <div className="gpa-routine-name">Lesiones o molestias</div>
            <div className="gpa-routine-sub">Te avisamos en ejercicios relacionados. No sustituye consejo médico.</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {INJURIES.map(([id, label]) => {
                const on = settings.injuries?.includes(id);
                return <button key={id} className={`gpa-chip ${on ? 'active' : ''}`} aria-pressed={!!on} onClick={() => onChange({ ...settings, injuries: on ? settings.injuries.filter(x => x !== id) : [...(settings.injuries || []), id] })}>{label}</button>;
              })}
            </div>
          </div>
          <div className="gpa-routine-card" style={{ display: 'block', marginBottom: 10 }}>
            <div className="gpa-routine-name">Cuándo ver cada sugerencia</div>
            {TIPS.map(t => (
              <label key={t.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, fontSize: 13 }}>{t.label}
                <select className="gpa-input" style={{ width: 'auto' }} value={settings.tipAt?.[t.id] ?? t.at} onChange={e => onChange({ ...settings, tipAt: { ...settings.tipAt, [t.id]: +e.target.value } })}>
                  {[...new Set([1, 3, 5, 6, 10, 20, t.at])].sort((a, b) => a - b).map(n => <option key={n} value={n}>tras {n} entrenos</option>)}
                  <option value={0}>Nunca</option>
                </select>
              </label>
            ))}
            <button className="gpa-link-btn" onClick={() => onChange({ ...settings, dismissedTips: [] })}>Volver a mostrar las descartadas</button>
          </div>
          <button className="gpa-btn gpa-btn-ghost" style={{ width: '100%', marginBottom: 8 }} onClick={() => onChange({ ...settings, onboarded: false })}>Ver la introducción otra vez</button>
        </div>
      </details>
    </>
  );
}
