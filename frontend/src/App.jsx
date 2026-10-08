import { Navigate, Route, Routes } from 'react-router-dom';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

// Temporary Page for after login
const Dashboard = () => (
  <div style={{ padding: '40px', textAlign: 'center', fontSize: '24px', fontWeight: 'bold' }}>
    Dashboard (Coming Soon)
  </div>
);

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Register />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}