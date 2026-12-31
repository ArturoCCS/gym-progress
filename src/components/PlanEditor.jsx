import { useState } from 'react';
import { KINDS, limit, monthly } from '../utils/plans';

const HELP = { paid: 'Paga el precio completo.', founder: 'Paga con descuento de fundador.', tester: 'No paga. Prueba la app y te da comentarios.', courtesy: 'No paga. Es un regalo tuyo.' };
const money = v => '$' + Math.round(v).toLocaleString('es-MX');

export default function PlanEditor({ gym, plans, settings, onSave, onCancel }) {
  const [v, setV] = useState({ name: gym.name, plan: gym.plan, kind: gym.kind, packs: gym.packs || 0, xrec: gym.xrec || 0, xown: !!gym.xown, price: gym.price ?? '', until: gym.until, color: gym.color || '' });
  const set = (k, x) => setV(o => ({ ...o, [k]: x }));
  const p = plans[v.plan];
  const canPack = p.price > 0 && p.members > 0;
  const draft = { ...v, price: v.price === '' ? null : Number(v.price) };
  const base = draft.price ?? p.price + p.perMember * gym.members;
  const extras = canPack ? v.packs * settings.packPrice : 0;
  const total = monthly(draft, gym.members, p, settings);
  const max = limit(draft, p, settings);
  const addDays = n => {
    const d = new Date(Math.max(Date.now(), new Date(v.until + 'T12:00:00')));
    d.setDate(d.getDate() + n);
    set('until', d.toISOString().slice(0, 10));
  };
  const stepper = (k, title, note, disabled) => (
    <div className="line">
      <div><b>{title}</b><small>{note}</small></div>
      <div className="step">
        <button type="button" aria-label={'Quitar: ' + title} disabled={disabled || !v[k]} onClick={() => set(k, v[k] - 1)}>−</button>
        <span>{disabled ? 0 : v[k]}</span>
        <button type="button" aria-label={'Agregar: ' + title} disabled={disabled} onClick={() => set(k, v[k] + 1)}>+</button>
      </div>
    </div>
  );

  return (
    <div className="editor">
      <div>
        <h3>1. Elige el plan</h3>
        <div className="grid">
          {Object.entries(plans).map(([id, x]) => (
            <button type="button" key={id} className="card pick" aria-pressed={id === v.plan} onClick={() => set('plan', id)}>
              <b>{x.name}</b><strong>{money(x.price)}<small> al mes</small></strong>
              <small>{x.members ? `${x.members} socios` : 'Socios sin límite'}, {x.reception || 'sin límite de'} recepción</small>
            </button>
          ))}
        </div>
        <h3>2. Agrega extras</h3>
        <div className="card">
          {stepper('packs', 'Paquetes de socios', canPack ? `+${settings.packSize} socios por ${money(settings.packPrice)} al mes` : 'Este plan no admite paquetes', !canPack)}
          {stepper('xrec', 'Recepcionistas extra', p.reception ? 'Sin costo, de cortesía' : 'El plan ya es sin límite', !p.reception)}
          <label className="line"><div><b>Ejercicios propios</b><small>{p.ownExercises ? 'Ya incluido en el plan' : 'Darlo como extra sin costo'}</small></div>
            <input type="checkbox" disabled={p.ownExercises} checked={p.ownExercises || v.xown} onChange={e => set('xown', e.target.checked)} /></label>
          <label className="line"><div><b>Color de marca</b><small>Se ve en la app de sus socios</small></div>
            <input type="checkbox" checked={!!v.color} onChange={e => set('color', e.target.checked ? '#2563eb' : '')} /></label>
          {v.color && <input type="color" aria-label="Color" value={v.color} onChange={e => set('color', e.target.value)} />}
        </div>
        <h3>3. Define cómo paga</h3>
        <div className="seg">{Object.entries(KINDS).map(([id, t]) => <button type="button" key={id} aria-pressed={id === v.kind} onClick={() => set('kind', id)}>{t}</button>)}</div>
        <p className="muted">{HELP[v.kind]}</p>
        <label>Precio especial del plan (opcional)<input type="number" min="0" value={v.price} placeholder={String(p.price)} onChange={e => set('price', e.target.value)} /></label>
        <h3>4. Vigencia</h3>
        <label>Acceso hasta<input type="date" value={v.until} onChange={e => set('until', e.target.value)} /></label>
        {[7, 30, 365].map(n => <button type="button" key={n} className="btn" onClick={() => addDays(n)}>Sumar {n} días</button>)}
        <label>Nombre del gym<input value={v.name} onChange={e => set('name', e.target.value)} /></label>
      </div>
      <aside className="card">
        <small>Total al mes</small><strong>{money(total)}</strong>
        <div className="line">{p.name}<span>{money(base)}</span></div>
        {extras > 0 && <div className="line">{v.packs} paquete(s)<span>{money(extras)}</span></div>}
        {total < base + extras && <div className="line">{KINDS[v.kind]}<span>−{money(base + extras - total)}</span></div>}
        <div className="line">Socios permitidos<span>{max || 'Sin límite'}</span></div>
        <div className="line">Socios actuales<span>{gym.members}</span></div>
        {max > 0 && gym.members > max && <p role="alert">Tiene más socios de los que permite esta selección.</p>}
        <button type="button" className="btn main" onClick={async () => { if (await onSave({ ...v, packs: canPack ? v.packs : 0 })) onCancel(); }}>Guardar cambios</button>
        <button type="button" className="btn" onClick={onCancel}>Cancelar</button>
      </aside>
    </div>
  );
}
