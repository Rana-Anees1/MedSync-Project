import { Navigate, Route, Routes } from 'react-router-dom';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import AdminHome from './pages/admin/AdminHome';
import AppLayout from './components/layout/AppLayout';

import UsersPage from './pages/admin/UsersPage';
import TemplatesPage from './pages/admin/TemplatesPage';
import RulesPage from './pages/admin/RulesPage';
import AuditPage from './pages/admin/AuditPage';


const DummyPage = ({ title }) => (
  <div style={{ padding: '40px', textAlign: 'center' }}>
    <h1 style={{ fontSize: '24px', fontWeight: 'bold', color: '#0f172a' }}>{title}</h1>
    <p style={{ color: '#64748b' }}>This page will be built in the next step.</p>
  </div>
);

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Register />} />
      
     
      <Route element={<AppLayout />}>
        <Route path="/admin" element={<AdminHome />} />
         <Route path="/admin/users" element={<UsersPage />} />
        <Route path="/admin/templates" element={<TemplatesPage />} />
        <Route path="/admin/rules" element={<RulesPage />} />
        <Route path="/admin/audit" element={<AuditPage />} />
        <Route path="/analytics" element={<DummyPage title="Analytics" />} />
        <Route path="/notifications" element={<DummyPage title="Notifications" />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}