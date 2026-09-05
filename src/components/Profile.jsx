import { useRef, useState } from 'react';
import { UserCircle, LogOut, Download, Upload, ShieldAlert, Weight, HelpCircle, ChevronRight } from 'lucide-react';
import { buildBackup, downloadBackup, parseAndValidateBackup, readFileAsText } from '../utils/backup';
import { EFFORT_METHODS } from '../utils/effort';

export default function Profile({ account, exercises, routines, sessions, settings, onUpdateSettings, onImport, onLogout, onOpenHelp }) {
  const fileRef = useRef(null);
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
    const confirmed = window.confirm(
      `Esto reemplazará TODOS tus datos actuales por los del backup ` +
      `(${bx.length} ejercicios, ${br.length} rutinas, ${bs.length} entrenamientos). ` +
      `¿Continuar?`
    );
    if (!confirmed) return;

    onImport({ exercises: bx, routines: br, sessions: bs });
    setStatus({ type: 'ok', message: 'Historial restaurado correctamente.' });
  }

  return (
    <div className="gpa-page">
      <header className="gpa-header">
        <div className="gpa-brand"><UserCircle size={22} /><span>PERFIL</span></div>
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
          style={{ width: '100%', marginBottom: 20, cursor: 'pointer', border: '1px solid var(--accent-blue)', background: 'rgba(59,130,246,0.08)' }}
          onClick={onOpenHelp}
        >
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(59,130,246,0.15)', color: 'var(--accent-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginRight: 12 }}>
            <HelpCircle size={19} />
          </div>
          <div className="gpa-routine-info" style={{ cursor: 'pointer', textAlign: 'left' }}>
            <div className="gpa-routine-name">Guía rápida</div>
            <div className="gpa-routine-sub">RPE/RIR, tipos de serie y cómo sacarle más provecho a la app</div>
          </div>
          <ChevronRight size={18} style={{ color: 'var(--text-dim)', flexShrink: 0 }} />
        </button>

        <div className="gpa-section-head" style={{ padding: '0 0 8px' }}><h2>Preferencias</h2></div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <Weight size={16} style={{ color: 'var(--text-dim)', flexShrink: 0 }} />
          <span style={{ fontSize: 13, flex: 1 }}>Unidad de peso</span>
          <div style={{ display: 'flex', border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
            {['kg', 'lb'].map(u => (
              <button
                key={u}
                onClick={() => onUpdateSettings({ ...settings, weightUnit: u })}
                style={{
                  padding: '7px 16px', fontSize: 13, fontWeight: 700, border: 'none', cursor: 'pointer',
                  background: settings.weightUnit === u ? 'var(--accent-blue)' : 'transparent',
                  color: settings.weightUnit === u ? '#fff' : 'var(--text-dim)',
                }}
              >
                {u.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        <p style={{ color: 'var(--text-dim)', fontSize: 12, marginTop: -8, marginBottom: 18 }}>
          Todo se guarda internamente en kg, así que puedes cambiar de unidad cuando quieras
          (por ejemplo, si cambias de gimnasio) sin perder la comparación con tu historial.
        </p>

        <span style={{ fontSize: 13, display: 'block', marginBottom: 8 }}>Esfuerzo percibido</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 24 }}>
          {EFFORT_METHODS.map(m => (
            <button
              key={m.id}
              onClick={() => onUpdateSettings({ ...settings, effortMethod: m.id })}
              style={{
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                padding: '10px 14px', borderRadius: 12, textAlign: 'left', cursor: 'pointer',
                border: `1px solid ${settings.effortMethod === m.id ? 'var(--accent-blue)' : 'var(--border)'}`,
                background: 'transparent', color: 'var(--text)',
              }}
            >
              <span>
                <b style={{ fontSize: 13.5 }}>{m.label}</b>
                <span style={{ display: 'block', fontSize: 11.5, color: 'var(--text-dim)' }}>{m.hint}</span>
              </span>
              {settings.effortMethod === m.id && <span style={{ color: 'var(--accent-blue)', fontSize: 18 }}>✓</span>}
            </button>
          ))}
        </div>

        <div className="gpa-section-head" style={{ padding: '0 0 8px' }}><h2>Copia de seguridad</h2></div>
        <p style={{ color: 'var(--text-dim)', fontSize: 13, lineHeight: 1.5, marginTop: 0 }}>
          Tus datos viven solo en este navegador. Antes de una actualización grande de la app,
          descarga tu historial — si algo sale mal, podrás recuperarlo importando el mismo archivo.
        </p>

        <button className="gpa-btn gpa-btn-primary" style={{ width: '100%', marginBottom: 10 }} onClick={handleExport}>
          <Download size={18} /> Descargar mi historial (.json)
        </button>

        <button className="gpa-btn gpa-btn-ghost" style={{ width: '100%' }} onClick={() => fileRef.current?.click()}>
          <Upload size={18} /> Importar backup
        </button>
        <input ref={fileRef} type="file" accept="application/json" style={{ display: 'none' }} onChange={handleFileChosen} />

        {status && (
          <div style={{
            marginTop: 12, padding: '10px 12px', borderRadius: 10, fontSize: 13,
            display: 'flex', alignItems: 'flex-start', gap: 8,
            background: status.type === 'error' ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)',
            color: status.type === 'error' ? 'var(--danger)' : 'var(--accent-green)',
          }}>
            {status.type === 'error' && <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: 1 }} />}
            <span>{status.message}</span>
          </div>
        )}

        <div style={{ borderTop: '1px solid var(--border)', marginTop: 28, paddingTop: 20, textAlign: 'center' }}>
          <button className="gpa-link-btn faint" style={{ margin: '0 auto' }} onClick={() => { if (window.confirm('¿Cerrar sesión?')) onLogout(); }}>
            <LogOut size={16} /> Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  );
}
