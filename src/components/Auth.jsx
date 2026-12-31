import { useState } from 'react';
import { Dumbbell, Lock, User, KeyRound } from 'lucide-react';
import { registerAccount, loginAccount, INVITE_CODE } from '../utils/auth';
import { SERVER } from '../utils/api';

export default function Auth({ onAuthenticated }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) { setError('Completa usuario y contraseña.'); return; }
    if (mode === 'register' && password !== confirmPassword) { setError('Las contraseñas no coinciden.'); return; }

    setBusy(true);
    const result = mode === 'login'
      ? await loginAccount({ username, password })
      : await registerAccount({ username, password, inviteCode });
    setBusy(false);

    if (!result.ok) { setError(result.error); return; }
    onAuthenticated(result.account);
  }

  function switchMode(next) {
    setMode(next);
    setError('');
    setPassword('');
    setConfirmPassword('');
  }

  return (
    <div className="gpa-page" style={{ justifyContent: 'center', alignItems: 'center', padding: '24px', minHeight: '100vh' }}>
      <div style={{ background: 'var(--card-bg)', padding: '28px 24px', borderRadius: '16px', border: '1px solid var(--border)', width: '100%', maxWidth: '340px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ background: 'rgba(59, 130, 246, 0.1)', width: '52px', height: '52px', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '12px', color: 'var(--accent-blue)' }}>
            <Dumbbell size={26} />
          </div>
          <h2 style={{ margin: '0 0 4px', fontSize: '19px' }}>SOBRECARGA</h2>
          <p style={{ color: 'var(--text-dim)', fontSize: '13px', margin: 0, textAlign: 'center' }}>
            {mode === 'login' ? 'Inicia sesión para ver tus entrenamientos.' : 'Crea tu cuenta de prueba.'}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="gpa-search" style={{ marginBottom: 12 }}>
            <User size={16} />
            <input placeholder="Usuario" value={username} onChange={e => setUsername(e.target.value)} autoCapitalize="none" autoFocus />
          </div>
          <div className="gpa-search" style={{ marginBottom: mode === 'register' ? 12 : 0 }}>
            <Lock size={16} />
            <input type="password" placeholder="Contraseña" value={password} onChange={e => setPassword(e.target.value)} />
          </div>

          {mode === 'register' && (
            <>
              <div className="gpa-search" style={{ marginBottom: 12 }}>
                <Lock size={16} />
                <input type="password" placeholder="Confirmar contraseña" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
              </div>
              {(SERVER || INVITE_CODE) && (
                <div className="gpa-search" style={{ marginBottom: 12 }}>
                  <KeyRound size={16} />
                  <input placeholder={SERVER ? 'Código de invitación (si te dieron uno)' : 'Código de invitación'} value={inviteCode} onChange={e => setInviteCode(e.target.value)} />
                </div>
              )}
            </>
          )}

          {error && <div style={{ color: 'var(--danger)', fontSize: '12px', marginBottom: '12px', marginTop: mode === 'login' ? 12 : 0 }}>{error}</div>}

          <button type="submit" className="gpa-btn gpa-btn-primary" style={{ width: '100%', marginTop: 4 }} disabled={busy}>
            {busy ? 'Un momento…' : mode === 'login' ? 'Entrar' : 'Crear cuenta'}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '16px', fontSize: '13px', color: 'var(--text-dim)' }}>
          {mode === 'login' ? (
            <>¿Aún no tienes cuenta? <button className="gpa-link-btn" style={{ display: 'inline-flex' }} onClick={() => switchMode('register')}>Regístrate</button></>
          ) : (
            <>¿Ya tienes cuenta? <button className="gpa-link-btn" style={{ display: 'inline-flex' }} onClick={() => switchMode('login')}>Inicia sesión</button></>
          )}
        </div>
      </div>
    </div>
  );
}
