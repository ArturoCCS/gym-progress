import React from 'react';
import { Home, TrendingUp, History as HistoryIcon } from 'lucide-react';

export default function BottomNav({ tab, setTab }) {
  const items = [
    { id: 'home', label: 'Inicio', icon: Home },
    { id: 'progress', label: 'Progreso', icon: TrendingUp },
    { id: 'history', label: 'Historial', icon: HistoryIcon }
  ];

  return (
    <nav className="gpa-bottom-nav">
      {items.map(it => {
        const Icon = it.icon;
        const active = tab === it.id;
        return (
          <button key={it.id} className={`gpa-nav-btn ${active ? 'active' : ''}`} onClick={() => setTab(it.id)}>
            <Icon size={22} strokeWidth={active ? 2.5 : 2} />
            <span>{it.label}</span>
          </button>
        );
      })}
    </nav>
  );
}