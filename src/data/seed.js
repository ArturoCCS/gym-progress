export const DEFAULT_EXERCISES = [
  { id: 'ex_bench_flat', name: 'Press de Banca Plano', muscleGroup: 'Pecho', type: 'weight_reps' },
  { id: 'ex_ohp', name: 'Press Militar', muscleGroup: 'Hombro', type: 'weight_reps' },
  { id: 'ex_row', name: 'Remo con Barra', muscleGroup: 'Espalda', type: 'weight_reps' },
  { id: 'ex_lat_pull', name: 'Jalón al Pecho', muscleGroup: 'Espalda', type: 'weight_reps' },
  { id: 'ex_squat', name: 'Sentadilla Trasera', muscleGroup: 'Piernas', type: 'weight_reps' },
  { id: 'ex_leg_press', name: 'Prensa de Piernas', muscleGroup: 'Piernas', type: 'weight_reps' },
  { id: 'ex_curl_bar', name: 'Curl de Bíceps con Barra', muscleGroup: 'Brazos', type: 'weight_reps' },
];

export const DEFAULT_ROUTINES = [
  { id: 'rt_a', name: 'Día A · Torso', exercises: ['ex_bench_flat', 'ex_ohp', 'ex_row', 'ex_lat_pull', 'ex_curl_bar'] },
  { id: 'rt_b', name: 'Día B · Pierna', exercises: ['ex_squat', 'ex_leg_press'] },
];