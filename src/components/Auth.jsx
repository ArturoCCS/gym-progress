import { useState } from 'react';
import { Dumbbell, Lock, User, KeyRound, TrendingUp, BarChart3 } from 'lucide-react';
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
    <div className="gpa-auth-shell">
      <aside className="gpa-auth-story">
        <div className="gpa-auth-brand"><span><Dumbbell size={20} /></span><b>SOBRECARGA</b></div>
        <div className="gpa-auth-message">
          <span className="gpa-eyebrow">TU ESFUERZO, CON DIRECCIÓN</span>
          <h1>Entrena con intención. Mide lo que importa.</h1>
          <p>Registra tus series, reconoce tus avances y construye una rutina que puedas sostener.</p>
        </div>
        <div className="gpa-auth-highlights">
          <div><TrendingUp size={17} /><span>Progresión clara, sesión a sesión</span></div>
          <div><BarChart3 size={17} /><span>Tu historial siempre a mano</span></div>
        </div>
      </aside>
      <section className="gpa-auth-card">
        <div className="gpa-auth-mobile-brand"><Dumbbell size={20} /><span>SOBRECARGA</span></div>
        <div className="gpa-auth-heading">
          <span className="gpa-eyebrow">{mode === 'login' ? 'QUÉ BUENO VERTE DE NUEVO' : 'EMPIEZA A SEGUIR TU PROGRESO'}</span>
          <h2>{mode === 'login' ? 'Inicia sesión' : 'Crea tu cuenta'}</h2>
          <p>
            {mode === 'login' ? 'Inicia sesión para ver tus entrenamientos.' : 'Crea tu cuenta de prueba.'}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <label className="gpa-auth-field">
            <span>Usuario</span>
            <div className="gpa-search" style={{ marginBottom: 12 }}>
            <User size={16} />
            <input autoComplete="username" placeholder="Tu usuario" value={username} onChange={e => setUsername(e.target.value)} autoCapitalize="none" autoFocus />
            </div>
          </label>
          <label className="gpa-auth-field">
            <span>Contraseña</span>
            <div className="gpa-search" style={{ marginBottom: mode === 'register' ? 12 : 0 }}>
            <Lock size={16} />
            <input type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="Tu contraseña" value={password} onChange={e => setPassword(e.target.value)} />
            </div>
          </label>

          {mode === 'register' && (
            <>
              <label className="gpa-auth-field">
                <span>Confirmar contraseña</span>
                <div className="gpa-search" style={{ marginBottom: 12 }}>
                <Lock size={16} />
                <input type="password" autoComplete="new-password" placeholder="Repite tu contraseña" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
                </div>
              </label>
              {(SERVER || INVITE_CODE) && (
                <label className="gpa-auth-field">
                  <span>Código de invitación</span>
                  <div className="gpa-search" style={{ marginBottom: 12 }}>
                  <KeyRound size={16} />
                  <input placeholder={SERVER ? 'Código de invitación (si te dieron uno)' : 'Código de invitación'} value={inviteCode} onChange={e => setInviteCode(e.target.value)} />
                  </div>
                </label>
              )}
            </>
          )}

          {error && <div className="gpa-auth-error" role="alert">{error}</div>}

          <button type="submit" className="gpa-btn gpa-btn-primary gpa-auth-submit" disabled={busy}>
            {busy ? 'Un momento…' : mode === 'login' ? 'Entrar a mi cuenta' : 'Crear cuenta'}
          </button>
        </form>

        <div className="gpa-auth-switch">
          {mode === 'login' ? (
            <>¿Aún no tienes cuenta? <button className="gpa-link-btn" onClick={() => switchMode('register')}>Regístrate</button></>
          ) : (
            <>¿Ya tienes cuenta? <button className="gpa-link-btn" onClick={() => switchMode('login')}>Inicia sesión</button></>
          )}
        </div>
      </section>
    </div>
  );
}
