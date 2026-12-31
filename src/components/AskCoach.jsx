import { useState } from 'react';
import { api, SERVER } from '../utils/api';
import { ask } from '../utils/ask';

export default function AskCoach({ summary }) {
  const [question, setQuestion] = useState('');
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);
  const text = `${summary}\nPregunta: ${question || '¿Qué mejoro esta semana?'}`;

  async function send() {
    if (!await ask({ title: 'Enviar a la IA', text: 'Se enviará a Google Gemini: objetivo, días, equipo, molestias, ejercicios, pesos, repeticiones y tu pregunta. No se envía tu nombre.', no: 'No enviar', yes: 'Sí, enviar', safe: true })) return;
    setBusy(true);
    try { setReply((await api('coach', 'POST', { summary: text })).text); }
    catch (e) { setReply(e.message); }
    setBusy(false);
  }

  return (
    <div className="gpa-routine-card" style={{ display: 'block' }}>
      <div className="gpa-routine-name">Pregunta a un coach con IA</div>
      <input className="gpa-input" placeholder="Ej. ¿Cómo avanzo en press de banca?" maxLength={300} value={question} onChange={e => setQuestion(e.target.value)} />
      <div className="gpa-row-gap">
        {SERVER && <button className="gpa-btn gpa-btn-primary" style={{ flex: 1 }} disabled={busy} onClick={send}>{busy ? 'Pensando…' : 'Preguntar'}</button>}
        <button className="gpa-btn gpa-btn-ghost" style={{ flex: 1 }} onClick={() => navigator.clipboard?.writeText(text).then(() => setReply('Copiado. Pégalo en tu chat de IA preferido.'), () => setReply('No se pudo copiar.'))}>Copiar resumen</button>
      </div>
      {reply && <p style={{ whiteSpace: 'pre-wrap', fontSize: 13.5 }}>{reply}</p>}
      <div className="gpa-routine-sub">La IA puede equivocarse. Si hay dolor, consulta a un profesional.</div>
    </div>
  );
}
