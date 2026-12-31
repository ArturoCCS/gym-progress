import { useState } from 'react';
import { NotebookPen, CirclePlay, Dumbbell } from 'lucide-react';
import { Steps } from './Modals';

export default function ExerciseExtras({ entry, settings, onUpdateSettings }) {
  const id = entry.exerciseId;
  const saved = settings.exerciseNotes?.[id] || '';
  const [draft, setDraft] = useState(null);
  const [video, setVideo] = useState(false);
  const save = () => {
    onUpdateSettings({ ...settings, exerciseNotes: { ...settings.exerciseNotes, [id]: draft.trim() } });
    setDraft(null);
  };
  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: 'flex', gap: 14 }}>
        <button className="gpa-link-btn" onClick={() => setDraft(saved)}><NotebookPen size={15} /> {saved ? 'Editar nota' : 'Nota de ajustes'}</button>
        <button className="gpa-link-btn" onClick={() => setVideo(true)}><CirclePlay size={15} /> Guía del ejercicio</button>
      </div>
      {draft === null ? saved && <div className="gpa-routine-sub">{saved}</div> : (
        <>
          <textarea className="gpa-input" rows={3} maxLength={600} placeholder="Altura del asiento, agarre, objetivo…" value={draft} onChange={e => setDraft(e.target.value)} />
          <button className="gpa-btn gpa-btn-primary" onClick={save}>Guardar nota</button>
        </>
      )}
      {video && <Steps steps={[{ id, Icon: Dumbbell, title: entry.exerciseName, text: 'Todavía no hay una guía visual para este ejercicio. Usa el recorrido y la técnica que te indicó tu entrenador; puedes guardar aquí una nota con tus ajustes.' }]} onClose={() => setVideo(false)} />}
    </div>
  );
}
