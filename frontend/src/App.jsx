import { Navigate, Route, Routes } from 'react-router-dom';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import AdminHome from './pages/admin/AdminHome';
import AppLayout from './components/layout/AppLayout';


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
        <Route path="/admin/users" element={<DummyPage title="Users & Roles" />} />
        <Route path="/admin/templates" element={<DummyPage title="Procedure Templates" />} />
        <Route path="/admin/rules" element={<DummyPage title="Reminder & Alert Rules" />} />
        <Route path="/admin/audit" element={<DummyPage title="Audit Log" />} />
        <Route path="/analytics" element={<DummyPage title="Analytics" />} />
        <Route path="/notifications" element={<DummyPage title="Notifications" />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}