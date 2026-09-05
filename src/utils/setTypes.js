// Subtipos de serie. "normal" es el valor por defecto y no cambia nada en la
// UI habitual — el resto son etiquetas opcionales para quien quiera ese
// nivel de detalle (calentamiento, técnicas de intensidad, series agrupadas).

export const SET_TYPES = [
  {
    id: 'normal', label: 'Normal', short: 'N', color: 'blue', countsForProgress: true,
    description: 'Una serie de trabajo estándar, a tu peso y reps planeados. La opción por defecto — no necesitas tocar nada aquí.',
  },
  {
    id: 'warmup', label: 'Calentamiento', short: 'C', color: 'cyan', countsForProgress: false,
    description: 'Series ligeras antes de las de trabajo, para preparar la articulación. No cuentan para tus PRs, volumen ni las gráficas de progreso.',
  },
  {
    id: 'failure', label: 'Al fallo', short: 'F', color: 'red', countsForProgress: true,
    description: 'Llegaste al fallo muscular: no podías completar una repetición más con buena técnica.',
  },
  {
    id: 'dropset', label: 'Dropset', short: 'D', color: 'purple', countsForProgress: true,
    description: 'Al llegar al fallo, bajaste el peso de inmediato y seguiste repitiendo sin descanso.',
  },
  {
    id: 'restpause', label: 'Rest-pause', short: 'RP', color: 'yellow', countsForProgress: true,
    description: 'Casi al fallo, descansaste unos segundos (10-20s) y exprimiste unas repeticiones más con el mismo peso.',
  },
  {
    id: 'biserie', label: 'Biserie', short: 'B2', color: 'green', countsForProgress: true,
    description: 'Dos ejercicios distintos enlazados sin descanso entre ellos.',
  },
  {
    id: 'triserie', label: 'Triserie', short: 'B3', color: 'green', countsForProgress: true,
    description: 'Tres ejercicios distintos enlazados sin descanso entre ellos.',
  },
  {
    id: 'multiserie', label: 'Multiserie', short: 'B+', color: 'green', countsForProgress: true,
    description: 'Circuito de cuatro o más ejercicios enlazados sin descanso entre ellos.',
  },
];

export function setTypeInfo(id) {
  return SET_TYPES.find(t => t.id === id) || SET_TYPES[0];
}
