import { useAuth } from '../../context/AuthContext';
import ComingSoon from '../common/ComingSoon';
import SurgeonOverview from './overviews/SurgeonOverview';
import AnaesthetistOverview from './overviews/AnaesthetistOverview';

/** Temporary version: dashboards of roles not pushed yet show ComingSoon. */
export default function StaffDashboard() {
  const { user } = useAuth();
  if (user.role === 'surgeon') return <SurgeonOverview />;
  if (user.role === 'anaesthetist') return <AnaesthetistOverview />;
  return <ComingSoon />;
}
