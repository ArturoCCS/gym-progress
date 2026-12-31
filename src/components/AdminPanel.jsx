import { useEffect, useState } from 'react';
import { api } from '../utils/api';

export default function AdminPanel({ me }) {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const load = () => api('admin').then(r => setUsers(r.users)).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);

  async function act(path, method, body) {
    setError('');
    try { await api(path, method, body); await load(); } catch (e) { setError(e.message); }
  }
  function create() {
    const username = window.prompt('Nombre de usuario');
    const password = username && window.prompt('Contraseña temporal (mín. 8)');
    if (password) act('admin', 'POST', { username, password });
  }
  function reset(u) {
    const password = window.prompt(`Nueva contraseña para ${u.username} (mín. 8)`);
    if (password) act('admin/' + u.id, 'PATCH', { password });
  }

  return (
    <div style={{ marginBottom: 24 }}>
      <div className="gpa-section-head" style={{ padding: '0 0 8px' }}><h2>Administración ({users.length})</h2></div>
      <div className="gpa-search" style={{ marginBottom: 8 }}><input placeholder="Buscar usuario" value={search} onChange={e => setSearch(e.target.value)} /></div>
      <button className="gpa-btn gpa-btn-ghost" style={{ width: '100%', marginBottom: 8 }} onClick={create}>Crear usuario</button>
      {error && <p style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</p>}
      {users.filter(u => u.username.toLowerCase().includes(search.toLowerCase())).map(u => (
        <div key={u.id} style={{ border: '1px solid var(--border)', borderRadius: 12, padding: 12, marginBottom: 8, fontSize: 13 }}>
          <b>{u.username}</b> · {u.role === 'admin' ? 'admin' : 'usuario'}{!u.active && ' · bloqueado'}
          <div style={{ color: 'var(--text-dim)', fontSize: 12 }}>Última actividad: {u.last ? new Date(u.last).toLocaleDateString('es') : 'nunca'}</div>
          {u.id !== me.id && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
              <button className="gpa-link-btn" onClick={() => act('admin/' + u.id, 'PATCH', { active: !u.active })}>{u.active ? 'Bloquear' : 'Activar'}</button>
              <button className="gpa-link-btn" onClick={() => act('admin/' + u.id, 'PATCH', { role: u.role === 'admin' ? 'user' : 'admin' })}>{u.role === 'admin' ? 'Quitar admin' : 'Hacer admin'}</button>
              <button className="gpa-link-btn" onClick={() => reset(u)}>Contraseña</button>
              <button className="gpa-link-btn faint" onClick={() => window.confirm(`¿Borrar a ${u.username} y todos sus datos?`) && act('admin/' + u.id, 'DELETE')}>Borrar</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
