import { useRef, useState } from 'react';
import { ask } from '../utils/ask';
import Preferences from './Preferences';
import { UserCircle, LogOut, Download, Upload, ShieldAlert, HelpCircle, ChevronRight, Sun, Moon } from 'lucide-react';
import { buildBackup, downloadBackup, parseAndValidateBackup, readFileAsText } from '../utils/backup';
import { SERVER } from '../utils/api';
import PrivacyNotice from './PrivacyNotice';
import { deleteOwnAccount } from '../utils/auth';
import { nextTheme, THEME_LABELS, THEMES } from '../utils/theme';

export default function Profile({ account, exercises, routines, sessions, settings, onUpdateSettings, onImport, onLogout, onOpenHelp }) {
  const fileRef = useRef(null);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [status, setStatus] = useState(null); // { type: 'ok'|'error', message }

  function handleExport() {
    const backup = buildBackup({ username: account.username, exercises, routines, sessions });
    downloadBackup(backup);
    setStatus({ type: 'ok', message: 'Backup descargado. Guárdalo en un lugar seguro.' });
  }

  async function handleFileChosen(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    const text = await readFileAsText(file);
    const result = parseAndValidateBackup(text);
    if (!result.ok) { setStatus({ type: 'error', message: result.error }); return; }

    const { exercises: bx, routines: br, sessions: bs } = result.backup;
    const confirmed = await ask({ title: 'Importar respaldo', text: `Reemplazará todos tus datos actuales por ${bx.length} ejercicios, ${br.length} rutinas y ${bs.length} entrenamientos.`, no: 'No, cancelar', yes: 'Sí, reemplazar' });
    if (!confirmed) return;

    onImport({ exercises: bx, routines: br, sessions: bs });
    setStatus({ type: 'ok', message: 'Historial restaurado correctamente.' });
  }

  return (
    <div className="gpa-page">
      <header className="gpa-header">
        <div className="gpa-brand"><UserCircle size={22} /><span>PERFIL</span></div>
        <button className="gpa-btn gpa-btn-ghost gpa-theme-button" aria-label={`Cambiar tema. Actual: ${THEME_LABELS[settings.theme] || 'Oscuro'}`} onClick={() => onUpdateSettings({ ...settings, theme: nextTheme(THEMES.includes(settings.theme) ? settings.theme : 'oscuro') })}>
          {settings.theme === 'claro' ? <Moon size={17} /> : <Sun size={17} />}
          <span>Tema: {THEME_LABELS[settings.theme] || 'Oscuro'}</span>
        </button>
      </header>

      <div style={{ padding: '16px' }}>
        <div className="gpa-routine-card" style={{ marginBottom: 20 }}>
          <div className="gpa-routine-info" style={{ cursor: 'default' }}>
            <div className="gpa-routine-name">{account.username}</div>
            <div className="gpa-routine-sub">
              {exercises.length} ejercicios · {routines.length} rutinas · {sessions.length} entrenos
            </div>
          </div>
        </div>

        <button
          className="gpa-routine-card"
          style={{ width: '100%', marginBottom: 20, cursor: 'pointer', border: '1px solid color-mix(in srgb, var(--accent-blue) 45%, var(--border))', color: 'var(--text)', background: 'color-mix(in srgb, var(--accent-blue) 9%, var(--card-bg))' }}
          onClick={onOpenHelp}
        >
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'color-mix(in srgb, var(--accent-blue) 16%, var(--card-bg))', color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginRight: 12 }}>
            <HelpCircle size={19} />
          </div>
          <div className="gpa-routine-info" style={{ cursor: 'pointer', textAlign: 'left' }}>
            <div className="gpa-routine-name">Guía rápida</div>
            <div className="gpa-routine-sub">Pasos breves para registrar series y entender tu progreso</div>
          </div>
          <ChevronRight size={18} style={{ color: 'var(--text-dim)', flexShrink: 0 }} />
        </button>

        {SERVER && (account.role === 'admin' || ['owner', 'reception', 'trainer'].includes(account.gym_role)) && (
          <a className="gpa-btn gpa-btn-primary" style={{ display: 'flex', justifyContent: 'center', marginBottom: 20, textDecoration: 'none' }} href={account.role === 'admin' ? '/admin' : '/gym'}>Abrir panel de administración</a>
        )}

        <details className="gpa-settings-group gpa-profile-preferences">
          <summary>Preferencias de entrenamiento<span aria-hidden="true">⌄</span></summary>
          <div className="gpa-settings-group-content">
            <Preferences settings={settings} onChange={onUpdateSettings} />
          </div>
        </details>

        <details className="gpa-settings-group gpa-profile-preferences">
          <summary>Copia de seguridad<span aria-hidden="true">⌄</span></summary>
          <div className="gpa-settings-group-content">
            <p style={{ color: 'var(--text-dim)', fontSize: 13, lineHeight: 1.5, marginTop: 0 }}>
              {SERVER ? 'Tus datos se sincronizan con el servidor.' : 'Tus datos viven solo en este navegador.'} Puedes descargar el historial y restaurarlo desde un archivo.
            </p>
            <button className="gpa-btn gpa-btn-primary" style={{ width: '100%', marginBottom: 10 }} onClick={handleExport}>
              <Download size={18} /> Descargar mi historial (.json)
            </button>
            <button className="gpa-btn gpa-btn-ghost" style={{ width: '100%' }} onClick={() => fileRef.current?.click()}>
              <Upload size={18} /> Importar backup
            </button>
            <input ref={fileRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={handleFileChosen} />
          </div>
        </details>

        {status && (
          <div style={{
            marginTop: 12, padding: '10px 12px', borderRadius: 10, fontSize: 13,
            display: 'flex', alignItems: 'flex-start', gap: 8,
            background: status.type === 'error' ? 'color-mix(in srgb, var(--danger) 10%, var(--card-bg))' : 'color-mix(in srgb, var(--accent-green) 10%, var(--card-bg))',
            color: status.type === 'error' ? 'var(--danger)' : 'var(--accent-green)',
          }}>
            {status.type === 'error' && <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 1 }} />}
            <span>{status.message}</span>
          </div>
        )}

        {SERVER && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 20, marginTop: 24 }}>
            <button className="gpa-link-btn" onClick={() => setShowPrivacy(true)}>Aviso de privacidad</button>
            {account.role !== 'admin' && (
              <button className="gpa-link-btn faint" onClick={async () => await ask({ title: 'Eliminar tu cuenta', text: 'Se borran todos tus datos y no se puede deshacer.', no: 'No, conservarla', yes: 'Sí, eliminar' }) && deleteOwnAccount(account.id).catch(e => setStatus({ type: 'error', message: e.message }))}>Eliminar mi cuenta</button>
            )}
          </div>
        )}
        {showPrivacy && <PrivacyNotice onClose={() => setShowPrivacy(false)} />}

        <div style={{ borderTop: '1px solid var(--border)', marginTop: 28, paddingTop: 20, textAlign: 'center' }}>
          <button className="gpa-link-btn faint" style={{ margin: '0 auto' }} onClick={async () => { if (await ask({ title: 'Cerrar sesión', text: 'Tendrás que entrar de nuevo.', no: 'No, quedarme', yes: 'Sí, salir' })) onLogout(); }}>
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
