import { useAuth } from '../../context/AuthContext';
import ComingSoon from '../common/ComingSoon';

/** Temporary version: dashboards of roles not pushed yet show ComingSoon. */
export default function StaffDashboard() {
  const { user } = useAuth();
  if (user.role === 'surgeon') return <ComingSoon />;
  if (user.role === 'anaesthetist') return <ComingSoon />;
  return <ComingSoon />;
}
