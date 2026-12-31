import { useState } from 'react';

const short = name => name.split('·').pop().trim();

export default function WeekStrip({ sessions, routines, settings }) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [picked, setPicked] = useState(today.getDay());
  const start = +(settings.weekStart ?? 1);
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() - ((today.getDay() + 7 - start) % 7) + i);
    return {
      date,
      done: sessions.filter(s => new Date(s.date).toDateString() === date.toDateString()),
      planned: routines.filter(r => r.days?.includes(date.getDay())),
    };
  });
  const day = week.find(d => d.date.getDay() === picked);
  return (
    <div className="gpa-routine-card gpa-week-card" style={{ display: 'block' }}>
      <div className="gpa-routine-sub">Esta semana: {week.reduce((n, d) => n + d.done.length, 0)} de {+settings.daysPerWeek || 3}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, margin: '8px 0' }}>
        {week.map(({ date, done, planned }) => (
          <button key={date.getDay()} aria-pressed={picked === date.getDay()} onClick={() => setPicked(date.getDay())}
            style={{ minWidth: 0, padding: '6px 0', borderRadius: 10, color: 'var(--text)', cursor: 'pointer', background: done.length ? 'color-mix(in srgb, var(--accent-green) 18%, var(--card-bg))' : 'transparent', border: `2px solid ${picked === date.getDay() ? 'var(--accent-blue)' : 'var(--border)'}` }}>
            <div style={{ fontSize: 10 }}>{date.toLocaleDateString('es', { weekday: 'short' })}</div>
            <b>{date.getDate()}</b>
            <div style={{ fontSize: 9, overflow: 'hidden', whiteSpace: 'nowrap' }}>{done[0] ? short(done[0].routineName) : planned[0] ? short(planned[0].name) : '—'}</div>
          </button>
        ))}
      </div>
      <div style={{ fontSize: 12.5 }}>
        {day.done.length ? `Hecho: ${day.done.map(s => s.routineName).join(', ')}` : day.planned.length ? `Programado: ${day.planned.map(r => r.name).join(', ')}` : 'Sin rutina programada.'}
      </div>
    </div>
  );
}
