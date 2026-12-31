// Solo devuelve totales: nunca entrenamientos individuales.
export function stats(q, gym, months, tz, admin) {
  const where = gym ? "u.gym_id=? AND u.gym_role='member'" : "u.role<>'admin'";
  const args = gym ? [gym] : [];
  const n = Math.min(24, Math.max(1, +months || 6));
  const series = {};
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - i);
    const month = d.toISOString().slice(0, 7);
    series[month] = { month, ingresos: 0, entrenos: 0, altas: 0 };
  }
  const users = q(`SELECT u.created_at FROM users u WHERE ${where}`, ...args);
  for (const u of users) if (series[u.created_at.slice(0, 7)]) series[u.created_at.slice(0, 7)].altas++;
  const week = new Set(), month = new Set(), top = {};
  const weekday = Array(7).fill(0), hours = Array(24).fill(0);
  let workouts = 0, sets = 0, volume = 0, seconds = 0;
  for (const row of q(`SELECT u.id,d.value FROM data d JOIN users u ON u.id=d.user_id WHERE ${where} AND d.name='sessions'`, ...args)) {
    for (const s of JSON.parse(row.value) || []) {
      const time = Date.parse(s.date);
      if (!time) continue;
      const age = Date.now() - time;
      if (age < 7 * 864e5) week.add(row.id);
      if (age < 30 * 864e5) month.add(row.id);
      const local = new Date(time - (+tz || 0) * 60000);
      const bucket = series[local.toISOString().slice(0, 7)];
      if (!bucket) continue;
      bucket.entrenos++; workouts++; seconds += s.durationSeconds || 0;
      weekday[local.getUTCDay()]++; hours[local.getUTCHours()]++;
      for (const ex of s.exercises || []) {
        const done = (ex.sets || []).filter(x => x.completed && x.weight && x.reps && x.type !== 'warmup');
        if (!done.length) continue;
        sets += done.length;
        top[ex.exerciseName] = (top[ex.exerciseName] || 0) + done.length;
        for (const x of done) volume += Number(x.weight) * Number(x.reps) || 0;
      }
    }
  }
  const payments = admin ? q("SELECT p.amount,p.months,p.date,g.name AS gym FROM payments p LEFT JOIN gyms g ON g.id=p.gym WHERE ?='' OR p.gym=? ORDER BY p.date DESC", gym, gym) : [];
  let collected = 0;
  for (const p of payments) if (series[p.date.slice(0, 7)]) { series[p.date.slice(0, 7)].ingresos += p.amount; collected += p.amount; }
  return {
    series: Object.values(series), users: users.length, active7: week.size, active30: month.size,
    workouts, sets, volume, minutes: workouts ? Math.round(seconds / workouts / 60) : 0, weekday, hours,
    top: Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 8), payments, collected,
    log: admin ? q('SELECT * FROM audit ORDER BY date DESC LIMIT 100') : [],
  };
}
