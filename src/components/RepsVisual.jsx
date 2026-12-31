// "Reps que te sobraban", explicado con puntos en vez de texto.
export default function RepsVisual({ done = 8, left = 2 }) {
  return (
    <div style={{ margin: '10px 0' }} aria-label={`Hiciste ${done} repeticiones y podías hacer ${left} más`}>
      {Array.from({ length: done + left }, (_, i) => (
        <span key={i} style={{ display: 'inline-block', width: 14, height: 14, margin: 2, borderRadius: 9, border: '2px solid var(--accent-green)', background: i < done ? 'var(--accent-green)' : 'transparent' }} />
      ))}
      <div style={{ fontSize: 12.5 }}>Hiciste <b>{done}</b>. Podías <b>{left} más</b>: eso es RIR {left}.</div>
    </div>
  );
}
