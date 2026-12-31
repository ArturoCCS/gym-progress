import { useState } from 'react';
import { NotebookPen, CirclePlay, Dumbbell } from 'lucide-react';
import { Steps } from './Modals';

// Video de técnica: public/tutorials/<id del ejercicio>.mp4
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
        <button className="gpa-link-btn" onClick={() => setVideo(true)}><CirclePlay size={15} /> Ver técnica</button>
      </div>
      {draft === null ? saved && <div className="gpa-routine-sub">{saved}</div> : (
        <>
          <textarea className="gpa-input" rows={3} maxLength={600} placeholder="Altura del asiento, agarre, objetivo…" value={draft} onChange={e => setDraft(e.target.value)} />
          <button className="gpa-btn gpa-btn-primary" onClick={save}>Guardar nota</button>
        </>
      )}
      {video && <Steps steps={[{ id, Icon: Dumbbell, title: entry.exerciseName, text: 'Video sin audio. Si solo ves el icono, todavía no se ha subido.' }]} onClose={() => setVideo(false)} />}
    </div>
  );
}
