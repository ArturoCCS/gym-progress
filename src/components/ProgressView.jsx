import React, { useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function ProgressView({ exercises, progressIndex }) {
  const activeExercises = exercises.filter(e => progressIndex[e.id] && progressIndex[e.id].history.length > 0);
  const [selectedEx, setSelectedEx] = useState(activeExercises.length > 0 ? activeExercises[0].id : '');

  const data = selectedEx && progressIndex[selectedEx] ? progressIndex[selectedEx].history : [];

  return (
    <div className="gpa-page">
      <header className="gpa-header">
        <div className="gpa-brand"><TrendingUp size={22} /><span>PROGRESO</span></div>
      </header>

      <div style={{ padding: '16px' }}>
        {activeExercises.length === 0 ? (
          <div className="gpa-empty">Completa entrenamientos para ver tu curva de progreso aquí.</div>
        ) : (
          <>
            <select className="gpa-input" value={selectedEx} onChange={e => setSelectedEx(e.target.value)}>
              {activeExercises.map(ex => (
                <option key={ex.id} value={ex.id}>{ex.name}</option>
              ))}
            </select>

            {data.length > 0 && (
              <div style={{ marginTop: '20px', height: '300px', backgroundColor: 'var(--card-bg)', padding: '16px', borderRadius: '12px', border: '1px solid var(--border)' }}>
                <h3 style={{ marginTop: 0, marginBottom: '16px', fontSize: '14px', color: 'var(--text-dim)', fontWeight: 600 }}>Evolución del Peso (kg)</h3>
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" stroke="var(--text-dim)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--text-dim)" fontSize={12} tickLine={false} axisLine={false} width={30} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'var(--bg)', border: '1px solid var(--border)', borderRadius: '8px', color: 'var(--text)' }}
                      itemStyle={{ color: 'var(--text)' }}
                    />
                    <Line type="monotone" dataKey="maxWeight" name="Peso Máx" stroke="var(--accent-blue)" strokeWidth={3} dot={{ r: 4, fill: 'var(--accent-blue)' }} activeDot={{ r: 6 }} />
                    <Line type="monotone" dataKey="oneRM" name="1RM Est." stroke="var(--accent-green)" strokeWidth={2} strokeDasharray="4 4" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
            
            {data.length > 0 && progressIndex[selectedEx] && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '20px' }}>
                <div style={{ backgroundColor: 'var(--card-bg)', padding: '16px', borderRadius: '12px', textAlign: 'center', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '13px', color: 'var(--text-dim)', marginBottom: '4px' }}>Récord Peso Máx.</div>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--accent-blue)' }}>{progressIndex[selectedEx].bestWeight} kg</div>
                </div>
                <div style={{ backgroundColor: 'var(--card-bg)', padding: '16px', borderRadius: '12px', textAlign: 'center', border: '1px solid var(--border)' }}>
                  <div style={{ fontSize: '13px', color: 'var(--text-dim)', marginBottom: '4px' }}>Mejor 1RM Est.</div>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', color: 'var(--accent-green)' }}>{progressIndex[selectedEx].best1RM} kg</div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}