import { SET_TYPES } from '../utils/setTypes';

export default function TypeSelect({ value, onChange }) {
  return (
    <select className="gpa-input" aria-label="Tipo de serie" style={{ margin: 0, padding: 6, width: 'auto' }} value={value || 'normal'} onChange={e => onChange(e.target.value)}>
      {SET_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
    </select>
  );
}
