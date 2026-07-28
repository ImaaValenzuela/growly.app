import React from 'react';
import { Sidebar } from './components/layout/Sidebar';
import './index.css';

import { Dashboard } from './pages/Dashboard';
import { Crypto } from './pages/Crypto';
import { Mining } from './pages/Mining';
import { Stocks } from './pages/Stocks';
import { RealEstate } from './pages/RealEstate';
import { Zurich } from './pages/Zurich';
import { Savings } from './pages/Savings';
import { Liabilities } from './pages/Liabilities';
import { Incomes } from './pages/Incomes';
import { Expenses } from './pages/Expenses';
import { Goals } from './pages/Goals';
import { Calendar } from './pages/Calendar';
import { CsvImport } from './pages/CsvImport';
import { Indicators } from './pages/Indicators';
import { Rebalance } from './pages/Rebalance';
import { Settings } from './pages/Settings';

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
