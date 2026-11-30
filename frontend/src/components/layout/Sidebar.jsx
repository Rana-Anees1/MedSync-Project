import { NavLink } from 'react-router-dom';
import { LogOut, X, LayoutDashboard, Users, FileStack, SlidersHorizontal, ScrollText, BarChart3, Bell } from 'lucide-react';
import Logo from './Logo';
import { HOSPITAL } from '../../config/constants';

const NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard },
  { to: '/admin/users', label: 'Users & roles', icon: Users },
  { to: '/admin/templates', label: 'Procedure templates', icon: FileStack },
  { to: '/admin/rules', label: 'Reminder & alert rules', icon: SlidersHorizontal },
  { to: '/admin/audit', label: 'Audit log', icon: ScrollText },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/notifications', label: 'Notifications', icon: Bell },
];

export default function Sidebar({ onClose }) {
  return (
    <aside className="sidebar" aria-label="Main navigation">
      <div className="sidebar__brand">
        <Logo />
        <button className="icon-btn sidebar__close" onClick={onClose} aria-label="Close menu">
          <X size={18} />
        </button>
      </div>
      <p className="sidebar__org">{HOSPITAL.department}</p>
      <nav className="sidebar__nav">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/admin'} className={({ isActive }) => `navlink ${isActive ? 'navlink--active' : ''}`}>
            <Icon size={18} aria-hidden />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
      
      <div style={{ marginTop: 'auto', padding: '16px', background: '#f8fafc', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#0a6cf0', color: 'white', display: 'grid', placeItems: 'center', fontWeight: 'bold' }}>A</div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <strong style={{ fontSize: '14px', color: '#0f172a' }}>Anbia</strong>
          <span style={{ fontSize: '12px', color: '#64748b' }}>System Administrator</span>
        </div>
        <button className="icon-btn" onClick={() => window.location.href = '/login'} aria-label="Sign out" style={{ marginLeft: 'auto', color: '#ef4444' }}>
          <LogOut size={18} />
        </button>
      </div>
    </aside>
  );
}