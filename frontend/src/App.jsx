import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { StoreProvider } from './context/StoreContext';
import { homeFor } from './config/navigation';
import AppLayout from './components/layout/AppLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import LoadingState from './components/ui/LoadingState';

import ComingSoon from './pages/common/ComingSoon';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import StaffDashboard from './pages/staff/StaffDashboard';
import Notifications from './pages/common/Notifications';
import NotFound from './pages/common/NotFound';

const STAFF = ['surgeon', 'anaesthetist', 'coordinator'];
const P = (roles, el) => <ProtectedRoute roles={roles}>{el}</ProtectedRoute>;

/** Temporary version: pages of roles not pushed yet show ComingSoon. */
export default function App() {
  const { user, checking } = useAuth();
  if (checking) return <LoadingState fullPage label="Checking your session…" />;

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Register />} />
        <Route path="*" element={<ProtectedRoute><div /></ProtectedRoute>} />
      </Routes>
    );
  }

  return (
    <StoreProvider>
      <Routes>
        <Route path="/login" element={<Navigate to={homeFor(user.role)} replace />} />
        <Route path="/signup" element={<Navigate to={homeFor(user.role)} replace />} />
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to={homeFor(user.role)} replace />} />
          <Route path="dashboard" element={P(STAFF, <StaffDashboard />)} />
          <Route path="board" element={P(STAFF, <ComingSoon />)} />
          <Route path="cases/new" element={P(['surgeon', 'coordinator'], <ComingSoon />)} />
          <Route path="cases/:id" element={P([...STAFF, 'admin'], <ComingSoon />)} />
          <Route path="patients" element={P(STAFF, <ComingSoon />)} />
          <Route path="patients/:id" element={P(STAFF, <ComingSoon />)} />
          <Route path="triage" element={P(['surgeon'], <ComingSoon />)} />
          <Route path="assessments" element={P(['anaesthetist'], <ComingSoon />)} />
          <Route path="tasks" element={P(['coordinator'], <ComingSoon />)} />
          <Route path="my" element={P(['patient'], <ComingSoon />)} />
          <Route path="my/checkin" element={P(['patient'], <ComingSoon />)} />
          <Route path="admin" element={P(['admin'], <ComingSoon />)} />
          <Route path="admin/users" element={P(['admin'], <ComingSoon />)} />
          <Route path="admin/templates" element={P(['admin'], <ComingSoon />)} />
          <Route path="admin/rules" element={P(['admin'], <ComingSoon />)} />
          <Route path="admin/audit" element={P(['admin'], <ComingSoon />)} />
          <Route path="analytics" element={P([...STAFF, 'admin'], <ComingSoon />)} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </StoreProvider>
  );
}
