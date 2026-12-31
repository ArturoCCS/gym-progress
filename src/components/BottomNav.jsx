import { Home, TrendingUp, History as HistoryIcon, Dumbbell, UserCircle } from 'lucide-react';

export default function BottomNav({ tab, setTab }) {
  const items = [
    { id: 'home', label: 'Inicio', icon: Home },
    { id: 'exercises', label: 'Ejercicios', icon: Dumbbell },
    { id: 'progress', label: 'Progreso', icon: TrendingUp },
    { id: 'history', label: 'Historial', icon: HistoryIcon },
    { id: 'profile', label: 'Perfil', icon: UserCircle },
  ];

  return (
    <nav className="gpa-bottom-nav" aria-label="Navegación principal">
      <div className="gpa-nav-brand"><span><Dumbbell size={19} /></span><b>SOBRECARGA</b></div>
      {items.map(it => {
        const Icon = it.icon;
        const active = tab === it.id;
        return (
          <button key={it.id} className={`gpa-nav-btn ${active ? 'active' : ''}`} aria-current={active ? 'page' : undefined} onClick={() => setTab(it.id)}>
            <Icon size={20} strokeWidth={active ? 2.5 : 2} />
            <span>{it.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
