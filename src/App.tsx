import React from 'react';
import { Sidebar } from './components/layout/Sidebar';
import './index.css';

import { Dashboard } from './pages/Dashboard';
import { Crypto } from './pages/Crypto';

// For now, these are placeholder components representing the sections
const Mining = () => <section className="section active"><div className="topbar"><div><h1 className="page-title">⛏️ Minería</h1></div></div></section>;
const Stocks = () => <section className="section active"><div className="topbar"><div><h1 className="page-title">📈 Acciones / CEDEARs</h1></div></div></section>;
const RealEstate = () => <section className="section active"><div className="topbar"><div><h1 className="page-title">🏡 Bienes Raíces</h1></div></div></section>;
const Zurich = () => <section className="section active"><div className="topbar"><div><h1 className="page-title">🛡️ Zurich</h1></div></div></section>;
const Savings = () => <section className="section active"><div className="topbar"><div><h1 className="page-title">💰 Ahorro en USD y Efectivo</h1></div></div></section>;
const Liabilities = () => <section className="section active"><div className="topbar"><div><h1 className="page-title">💳 Pasivos</h1></div></div></section>;
const Incomes = () => <section className="section active"><div className="topbar"><div><h1 className="page-title">💵 Ingresos</h1></div></div></section>;
const Expenses = () => <section className="section active"><div className="topbar"><div><h1 className="page-title">🧾 Gastos</h1></div></div></section>;
const Goals = () => <section className="section active"><div className="topbar"><div><h1 className="page-title">🎯 Objetivos Financieros</h1></div></div></section>;
const Calendar = () => <section className="section active"><div className="topbar"><div><h1 className="page-title">📅 Calendario Financiero</h1></div></div></section>;
const CsvImport = () => <section className="section active"><div className="topbar"><div><h1 className="page-title">📥 Importar Movimientos (CSV)</h1></div></div></section>;
const Indicators = () => <section className="section active"><div className="topbar"><div><h1 className="page-title">📊 Indicadores y Riesgo</h1></div></div></section>;
const Rebalance = () => <section className="section active"><div className="topbar"><div><h1 className="page-title">⚖️ Rebalanceo de Cartera</h1></div></div></section>;
const Settings = () => <section className="section active"><div className="topbar"><div><h1 className="page-title">⚙️ Configuración</h1></div></div></section>;

function App() {
  const [activeSection, setActiveSection] = React.useState('dashboard');
  const [theme, setTheme] = React.useState('light');
  const [isSidebarOpen, setIsSidebarOpen] = React.useState(false);

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('wealthDashboard_theme', newTheme);
  };

  React.useEffect(() => {
    const savedTheme = localStorage.getItem('wealthDashboard_theme');
    if (savedTheme === 'dark') {
      setTheme('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }, []);

  const renderSection = () => {
    switch (activeSection) {
      case 'dashboard': return <Dashboard />;
      case 'crypto': return <Crypto />;
      case 'mining': return <Mining />;
      case 'stocks': return <Stocks />;
      case 'realestate': return <RealEstate />;
      case 'zurich': return <Zurich />;
      case 'savings': return <Savings />;
      case 'liabilities': return <Liabilities />;
      case 'incomes': return <Incomes />;
      case 'expenses': return <Expenses />;
      case 'goals': return <Goals />;
      case 'calendar': return <Calendar />;
      case 'csvimport': return <CsvImport />;
      case 'indicators': return <Indicators />;
      case 'rebalance': return <Rebalance />;
      case 'settings': return <Settings />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="app">
      <div 
        className={`app-overlay ${isSidebarOpen ? 'open' : ''}`} 
        onClick={() => setIsSidebarOpen(false)}
      />
      <Sidebar 
        activeSection={activeSection} 
        setActiveSection={(s) => { setActiveSection(s); setIsSidebarOpen(false); }} 
        theme={theme} 
        toggleTheme={toggleTheme}
        isOpen={isSidebarOpen}
      />
      <main className="main">
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: '16px' }}>
          <button className="menu-toggle" onClick={() => setIsSidebarOpen(true)}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="6" x2="21" y2="6"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>
          </button>
        </div>
        {renderSection()}
      </main>
    </div>
  );
}

export default App;
