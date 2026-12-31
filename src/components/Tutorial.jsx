import { useState } from 'react';
import { CircleHelp, Check, Dumbbell, TrendingUp, ChartLine } from 'lucide-react';
import { Steps } from './Modals';

const TUTORIALS = {
  registrar: [
    { id: 'registrar', Icon: Dumbbell, title: 'Ajusta peso y reps', text: 'Vienen con lo de tu última vez.' },
    { id: 'marcar', Icon: Check, title: 'Marca lo que hiciste', text: 'Solo se guarda lo marcado.' },
  ],
  progreso: [
    { id: 'progreso', Icon: TrendingUp, title: 'El color lo resume', text: 'Verde subes, amarillo sigues igual, rojo bajas.' },
    { id: 'detalle', Icon: ChartLine, title: 'Toca un ejercicio', text: 'Verás un consejo y su gráfica.' },
  ],
};

export default function Tutorial({ id }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="gpa-link-btn" onClick={() => setOpen(true)}><CircleHelp size={16} /> Cómo funciona</button>
      {open && <Steps steps={TUTORIALS[id]} onClose={() => setOpen(false)} />}
    </>
  );
}
