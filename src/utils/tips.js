// Sugerencias que aparecen poco a poco según los entrenamientos guardados.
export const TIPS = [
  { id: 'effort', at: 3, label: 'Anotar el esfuerzo', title: '¿Te aviso cuándo subir peso?', text: 'Toca una palabra al terminar cada serie: Fácil, Bien, Duro o Al límite.', change: { effortMethod: 'simple' },
    when: s => s.effortMethod === 'none' },
  { id: 'warmup', at: 5, label: 'Calentar', title: 'Calienta antes del primer ejercicio', text: 'Añadimos una serie suave, con la mitad del peso, al inicio de tus rutinas.', warmup: true,
    when: (s, routines) => !routines.some(r => Object.values(r.targets || {}).some(t => t.warmup || t.plan?.some(p => p.type === 'warmup'))) },
  { id: 'rapido', at: 6, label: 'Registro rápido', title: '¿Anotas más rápido?', text: 'Marca todas las series de un ejercicio con un solo toque.', change: { logMode: 'rapido' },
    when: s => s.logMode === 'guiado' },
  { id: 'rir', at: 10, label: 'Usar RIR', title: 'Más precisión: prueba RIR', text: 'En vez de una palabra, marcas cuántas repeticiones más podías hacer.', visual: true, change: { effortMethod: 'rir' },
    when: s => s.effortMethod === 'simple' },
];
export const nextTip = (settings, count, routines) => TIPS.find(t => {
  const at = +(settings.tipAt?.[t.id] ?? t.at);
  return at > 0 && count >= at && !(settings.dismissedTips || []).includes(t.id) && t.when(settings, routines);
});
