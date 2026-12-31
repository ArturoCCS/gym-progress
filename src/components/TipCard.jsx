import RepsVisual from './RepsVisual';

export default function TipCard({ tip, onAnswer }) {
  if (!tip) return null;
  return (
    <div className="gpa-routine-card gpa-tip-card" style={{ display: 'block' }}>
      <div className="gpa-routine-sub">NUEVO PARA TI · opcional</div>
      <div className="gpa-routine-name">{tip.title}</div>
      <div style={{ fontSize: 13 }}>{tip.text}</div>
      {tip.visual && <RepsVisual />}
      <div className="gpa-row-gap" style={{ marginTop: 10 }}>
        <button className="gpa-btn gpa-btn-ghost" style={{ flex: 1 }} onClick={() => onAnswer(tip, false)}>No, gracias</button>
        <button className="gpa-btn gpa-btn-primary" style={{ flex: 1 }} onClick={() => onAnswer(tip, true)}>Sí, activar</button>
      </div>
    </div>
  );
}
