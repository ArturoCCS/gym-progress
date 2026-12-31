import { useState } from 'react';

// COMPLETA ESTOS DATOS antes de ofrecer el servicio.
const RESPONSABLE = { nombre: '[NOMBRE O RAZÓN SOCIAL]', domicilio: '[DOMICILIO]', correo: '[CORREO DE CONTACTO]' };

const SECTIONS = [
  ['Responsable', `${RESPONSABLE.nombre}, con domicilio en ${RESPONSABLE.domicilio}, es responsable del tratamiento de tus datos. Contacto: ${RESPONSABLE.correo}.`],
  ['Datos que tratamos', 'Usuario, contraseña (guardada cifrada de forma irreversible), ejercicios, rutinas, entrenamientos (fechas, pesos y repeticiones), notas de ejercicios, objetivo, días y lugar de entrenamiento, y preferencias.'],
  ['Datos sensibles', 'Tu peso corporal, las lesiones o molestias que marques, el esfuerzo percibido y las sensaciones que registres son o pueden revelar información sobre tu salud. Todos son opcionales.'],
  ['Para qué los usamos', 'Para darte acceso, guardar y sincronizar tus entrenamientos, mostrarte tu progreso y proteger tu cuenta. No los usamos para publicidad ni los vendemos.'],
  ['Quién puede verlos', 'En la app, el administrador ve tu usuario, rol, estado y fecha de última actividad. Si perteneces a un gym, su personal ve tu usuario, estado y la fecha de tu último entrenamiento. El administrador y tu gym ven además estadísticas agregadas, como totales de entrenamientos, ejercicios más usados y horarios. Quien opera el servidor tiene acceso técnico a la base de datos, igual que el proveedor de alojamiento que la resguarda.'],
  ['Coach con IA (opcional)', 'Solo si pulsas Preguntar y lo confirmas, se envían a Google (Gemini) tu objetivo, días, equipo, molestias, ejercicios, pesos, repeticiones y tu pregunta, sin tu nombre. En el plan gratuito, Google puede usar esos datos para mejorar sus productos.'],
  ['Cookies y almacenamiento', 'Usamos una cookie para mantener tu sesión y una copia local en tu navegador para funcionar sin conexión.'],
  ['Tus derechos', `Puedes acceder, rectificar, cancelar u oponerte al uso de tus datos y retirar tu consentimiento. Desde Perfil puedes descargarlos o eliminar tu cuenta; para lo demás, escribe a ${RESPONSABLE.correo}. Las copias de respaldo pueden conservarlos hasta que se reemplacen.`],
  ['Cambios', 'Si este aviso cambia, la app te lo mostrará de nuevo.'],
];

export default function PrivacyNotice({ onAccept, onClose }) {
  const [notice, setNotice] = useState(false);
  const [sensitive, setSensitive] = useState(false);
  const [error, setError] = useState('');
  const check = (value, set, text) => (
    <label style={{ display: 'flex', gap: 8, marginBottom: 10, fontSize: 13 }}>
      <input type="checkbox" checked={value} onChange={e => set(e.target.checked)} />{text}
    </label>
  );
  return (
    <div style={{ position: 'fixed', inset: 0, overflowY: 'auto', background: 'var(--card-bg)', color: 'var(--text)', zIndex: 100, padding: 20 }}>
      <div style={{ maxWidth: 440, margin: '0 auto' }}>
        <h2>Aviso de privacidad</h2>
        {SECTIONS.map(([title, text]) => (
          <p key={title} style={{ fontSize: 13, lineHeight: 1.5 }}><b>{title}.</b> {text}</p>
        ))}
        {onAccept && (
          <>
            {check(notice, setNotice, 'He leído y acepto el aviso de privacidad.')}
            {check(sensitive, setSensitive, 'Consiento expresamente el tratamiento de mis datos sensibles.')}
            {error && <p style={{ color: 'var(--danger)', fontSize: 13 }}>{error}</p>}
            <button className="gpa-btn gpa-btn-primary" style={{ width: '100%', marginBottom: 8 }} disabled={!notice || !sensitive}
              onClick={() => onAccept().catch(e => setError(e.message))}>Aceptar y continuar</button>
          </>
        )}
        <button className="gpa-btn gpa-btn-ghost" style={{ width: '100%' }} onClick={onClose}>{onAccept ? 'No acepto, salir' : 'Cerrar'}</button>
      </div>
    </div>
  );
}
