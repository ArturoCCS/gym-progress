import { useState } from 'react';
import { X, ChevronDown, ListChecks, Gauge, Sparkles } from 'lucide-react';
import { RPE_RIR_TABLE } from '../utils/effort';
import { SET_TYPES } from '../utils/setTypes';

const SECTIONS = [
  { id: 'flow', title: 'Cómo entrenar con la app', icon: ListChecks },
  { id: 'effort', title: 'RPE y RIR — qué tan duro fue', icon: Gauge },
  { id: 'types', title: 'Tipos de serie (N, C, F, D…)', icon: ListChecks },
  { id: 'tips', title: 'Para sacarle más provecho', icon: Sparkles },
];

export default function HelpGuide({ onClose }) {
  const [open, setOpen] = useState('flow');

  function toggle(id) { setOpen(o => o === id ? null : id); }

  return (
    <div className="gpa-page gpa-fullscreen">
      <header className="gpa-header">
        <span className="gpa-header-title">Guía rápida</span>
        <button className="gpa-icon-btn" onClick={onClose}><X size={22} /></button>
      </header>

      <div className="gpa-scroll">
        <p style={{ color: 'var(--text-dim)', fontSize: 13.5, lineHeight: 1.5, marginTop: 0, marginBottom: 20 }}>
          Todo aquí es opcional — la app funciona igual de bien si solo anotas peso y
          repeticiones. Pero cuanto más detalle registres, mejores serán tus gráficas
          de progreso y las sugerencias que verás en Inicio.
        </p>

        {SECTIONS.map(sec => (
          <div key={sec.id} style={{ border: '1px solid var(--border)', borderRadius: 14, marginBottom: 10, overflow: 'hidden' }}>
            <button
              onClick={() => toggle(sec.id)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '14px 14px',
                background: 'transparent', border: 'none', color: 'var(--text)', textAlign: 'left', cursor: 'pointer',
              }}
            >
              <sec.icon size={17} style={{ color: 'var(--accent-blue)', flexShrink: 0 }} />
              <span style={{ flex: 1, fontWeight: 700, fontSize: 14 }}>{sec.title}</span>
              <ChevronDown size={16} style={{ color: 'var(--text-dim)', transform: open === sec.id ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s', flexShrink: 0 }} />
            </button>

            {open === sec.id && (
              <div style={{ padding: '0 16px 18px' }}>
                {sec.id === 'flow' && <FlowSection />}
                {sec.id === 'effort' && <EffortSection />}
                {sec.id === 'types' && <TypesSection />}
                {sec.id === 'tips' && <TipsSection />}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function Step({ n, title, children }) {
  return (
    <div style={{ display: 'flex', gap: 12, marginBottom: 14 }}>
      <span style={{
        flexShrink: 0, width: 24, height: 24, borderRadius: '50%', background: 'var(--accent-blue)', color: 'var(--accent-contrast)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700,
      }}>
        {n}
      </span>
      <div>
        <b style={{ fontSize: 13.5 }}>{title}</b>
        <p style={{ color: 'var(--text-dim)', fontSize: 12.5, margin: '3px 0 0', lineHeight: 1.5 }}>{children}</p>
      </div>
    </div>
  );
}

function FlowSection() {
  return (
    <div>
      <Step n={1} title="Elige una rutina o entrena libre">
        Desde Inicio, toca ▶ en una rutina o "Iniciar Entrenamiento Libre" para armar la sesión sobre la marcha.
      </Step>
      <Step n={2} title="Marca cada serie al terminarla">
        Anota peso y repeticiones, luego toca el check. Puedes anotar RPE o RIR justo debajo — no es obligatorio, pero ayuda a las recomendaciones.
      </Step>
      <Step n={3} title='Toca "Ejercicio terminado" cuando acabes todas las series'>
        Ese botón aparece solo cuando ya marcaste todas las series del ejercicio. Es tu forma explícita de decir "aquí terminé" — nada avanza sin que tú lo pidas.
      </Step>
      <Step n={4} title="Anota cómo te sentiste (opcional)">
        Al salir de un ejercicio con series hechas, te preguntamos cómo se sintió. Puedes omitirlo tocando "Omitir" si no quieres anotarlo.
      </Step>
      <Step n={5} title="Termina el entrenamiento">
        Usa "Terminar" cuando quieras cerrar la sesión. Te avisaremos si quedan series sin marcar; solo las series completadas se guardan en el Historial.
      </Step>
    </div>
  );
}

function EffortSection() {
  return (
    <div>
      <p style={{ color: 'var(--text-dim)', fontSize: 13, lineHeight: 1.5, marginTop: 0 }}>
        Son dos formas de anotar qué tan cerca del fallo terminaste una serie — útiles
        para saber si de verdad necesitas subir peso o si ya estás al límite.
      </p>
      <div style={{ marginBottom: 14 }}>
        <b style={{ fontSize: 13.5 }}>RIR (Repeticiones en Reserva)</b>
        <p style={{ color: 'var(--text-dim)', fontSize: 13, margin: '4px 0 0' }}>
          Cuántas repeticiones más sentiste que podías hacer. "RIR 2" = te quedaban 2 repes en el tanque. La forma más intuitiva de empezar.
        </p>
      </div>
      <div style={{ marginBottom: 16 }}>
        <b style={{ fontSize: 13.5 }}>RPE (Percepción del Esfuerzo)</b>
        <p style={{ color: 'var(--text-dim)', fontSize: 13, margin: '4px 0 0' }}>
          Escala de 6 a 10 usada en powerlifting. RPE 10 = fallo total, no podías hacer ni una repetición más.
        </p>
      </div>
      <div style={{ border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '50px 50px 1fr', background: 'rgba(255,255,255,0.03)', padding: '8px 10px', fontSize: 11, color: 'var(--text-dim)', fontWeight: 600 }}>
          <span>RPE</span><span>RIR</span><span>Sensación</span>
        </div>
        {RPE_RIR_TABLE.map(row => (
          <div key={row.rpe} style={{ display: 'grid', gridTemplateColumns: '50px 50px 1fr', padding: '8px 10px', fontSize: 12.5, borderTop: '1px solid var(--border)' }}>
            <span style={{ fontFamily: 'monospace', fontWeight: 700 }}>{row.rpe}</span>
            <span style={{ fontFamily: 'monospace' }}>{row.rir}</span>
            <span style={{ color: 'var(--text-dim)' }}>{row.label}</span>
          </div>
        ))}
      </div>
      <p style={{ color: 'var(--text-dim)', fontSize: 11.5, marginTop: 10 }}>
        Elige tu método preferido (RPE, RIR o ambos) en Perfil → Preferencias.
      </p>
    </div>
  );
}

function TypesSection() {
  return (
    <div>
      <p style={{ color: 'var(--text-dim)', fontSize: 13, lineHeight: 1.5, marginTop: 0 }}>
        Cada serie puede llevar una etiqueta corta para anotar cómo la hiciste. Casi
        siempre usarás "Normal" — el resto son opcionales.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {SET_TYPES.map(t => (
          <div key={t.id} style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
            <span
              style={{
                flexShrink: 0, minWidth: 34, height: 26, padding: '0 6px', borderRadius: 8,
                border: `1px solid var(--plate-${t.color})`, color: `var(--plate-${t.color})`,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11.5, fontWeight: 700,
              }}
            >
              {t.short}
            </span>
            <div>
              <b style={{ fontSize: 13.5 }}>{t.label}</b>
              <p style={{ color: 'var(--text-dim)', fontSize: 12.5, margin: '2px 0 0', lineHeight: 1.45 }}>{t.description}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TipsSection() {
  const tips = [
    'Anota RPE o RIR al menos en tu última serie de cada ejercicio — es la que más dice sobre si te queda margen para subir peso.',
    'Marca cómo te sentiste después de los ejercicios más pesados; con eso las Sugerencias de Inicio detectan mejor cuándo tocaría descansar o hacer un deload.',
    'Revisa Progreso cada semana o dos, no cada entreno — las tendencias se ven mejor con varias sesiones.',
    'Antes de una actualización grande o de cambiar de teléfono, descarga tu backup desde Perfil.',
    'Si un ejercicio no existe en la lista, créalo desde "Añadir ejercicio" dentro del entrenamiento o desde la pestaña Ejercicios.',
  ];
  return (
    <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {tips.map((t, i) => (
        <li key={i} style={{ color: 'var(--text-dim)', fontSize: 13, lineHeight: 1.5 }}>{t}</li>
      ))}
    </ul>
  );
}
