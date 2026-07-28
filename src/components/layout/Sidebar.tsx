import React from 'react';

type SidebarProps = {
  activeSection: string;
  setActiveSection: (section: string) => void;
  theme: string;
  toggleTheme: () => void;
  isOpen: boolean;
};

const navItems = [
  { id: 'dashboard', emoji: '🏠', label: 'Dashboard' },
  { id: 'crypto', emoji: '🪙', label: 'Criptomonedas' },
  { id: 'mining', emoji: '⛏️', label: 'Minería' },
  { id: 'stocks', emoji: '📈', label: 'Acciones/CEDEARs' },
  { id: 'realestate', emoji: '🏡', label: 'Bienes Raíces' },
  { id: 'zurich', emoji: '🛡️', label: 'Zurich' },
  { id: 'savings', emoji: '💰', label: 'Ahorro en USD' },
  { id: 'liabilities', emoji: '💳', label: 'Pasivos' },
  { id: 'incomes', emoji: '💵', label: 'Ingresos' },
  { id: 'expenses', emoji: '🧾', label: 'Gastos' },
  { id: 'goals', emoji: '🎯', label: 'Objetivos' },
  { id: 'calendar', emoji: '📅', label: 'Calendario' },
  { id: 'csvimport', emoji: '📥', label: 'Importar CSV' },
  { id: 'indicators', emoji: '📊', label: 'Indicadores y Riesgo' },
  { id: 'rebalance', emoji: '⚖️', label: 'Rebalanceo' },
  { id: 'settings', emoji: '⚙️', label: 'Configuración' },
];

export const Sidebar: React.FC<SidebarProps> = ({ activeSection, setActiveSection, theme, toggleTheme, isOpen }) => {
  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="brand">
        <div className="brand-mark">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
            <defs>
              <linearGradient id="pw1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#a78bfa"/><stop offset="1" stopColor="#7c3aed"/></linearGradient>
              <linearGradient id="pw2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#2dd4bf"/><stop offset="1" stopColor="#0d9488"/></linearGradient>
              <linearGradient id="pw4" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4553d6"/><stop offset="1" stopColor="#1e2470"/></linearGradient>
              <linearGradient id="wbody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#202a42"/><stop offset="1" stopColor="#131b2e"/></linearGradient>
            </defs>
            <path d="M32,27 L32.0,6.0 A21,21 0 0,1 51.97,20.51 Z" fill="url(#pw1)"/>
            <path d="M32,27 L51.97,20.51 A21,21 0 0,1 38.49,46.97 Z" fill="url(#pw2)"/>
            <path d="M32,27 L38.49,46.97 A21,21 0 0,1 23.06,46.0 Z" fill="#7d9bff"/>
            <path d="M32,27 L23.06,46.0 A21,21 0 0,1 32.0,6.0 Z" fill="url(#pw4)"/>
            <rect x="9" y="35" width="46" height="23" rx="5" fill="url(#wbody)" stroke="#f5f5f7" strokeWidth="2.5"/>
            <rect x="44" y="43" width="12" height="8" rx="3" fill="#131b2e" stroke="#f5f5f7" strokeWidth="2"/>
            <circle cx="50" cy="47" r="1.6" fill="#f5f5f7"/>
          </svg>
        </div>
        <div className="brand-name">Growly</div>
      </div>
      
      <div className="nav-group">
        {navItems.map((item) => (
          <div 
            key={item.id}
            className={`nav-item ${activeSection === item.id ? 'active' : ''}`} 
            onClick={() => setActiveSection(item.id)}
          >
            <span className="nav-emoji">{item.emoji}</span>
            <span>{item.label}</span>
          </div>
        ))}
      </div>
      
      <div className="sidebar-footer">
        <button className="theme-toggle" onClick={toggleTheme}>
          {theme === 'light' ? (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>
              <span>Modo oscuro</span>
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.8A8.5 8.5 0 1 1 11.2 3 7 7 0 0 0 21 12.8Z"/></svg>
              <span>Modo claro</span>
            </>
          )}
        </button>
      </div>
    </aside>
  );
};
