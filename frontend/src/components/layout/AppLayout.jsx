import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

export default function AppLayout() {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className={`app ${navOpen ? 'app--nav-open' : ''}`}>
      <Sidebar onClose={() => setNavOpen(false)} />
      {navOpen && <div className="scrim" onClick={() => setNavOpen(false)} aria-hidden />}
      <div className="app__main">
        <header className="topbar" style={{ padding: '0 32px', height: '64px', display: 'flex', alignItems: 'center', borderBottom: '1px solid #e2e8f0' }}>
          <span className="topbar__org" style={{ fontWeight: '600', color: '#0f172a' }}>MedSync Hospital · Department of General Surgery</span>
        </header>
        <main className="content" style={{ padding: '24px 32px', maxWidth: '1360px', margin: '0 auto' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}