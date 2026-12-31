import { useState } from 'react';
import { CircleHelp, Check, Dumbbell, TrendingUp, ChartLine } from 'lucide-react';
import { Steps } from './Modals';

const TUTORIALS = {
  registrar: [
    { id: 'registrar', Icon: Dumbbell, title: 'Ajusta peso y repeticiones', text: 'La app propone lo que hiciste la última vez. Puedes cambiarlo antes de empezar la serie.' },
    { id: 'marcar', Icon: Check, title: 'Marca la serie al terminar', text: 'Toca el recuadro de verificación cuando acabes. Solo las series marcadas se guardan en tu historial.' },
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
