import { useEffect, useState } from 'react';
import { FlaskConical, RotateCcw } from 'lucide-react';
import { isDemoMode, onDemoModeChange, tokenStore } from '../../services/api';
import { resetDemo } from '../../services/demo/server';

/** Small badge shown while the app runs on in-browser demo data (no backend). */
export default function DemoBadge() {
  const [demo, setDemo] = useState(isDemoMode());
  useEffect(() => onDemoModeChange(setDemo), []);
  if (!demo) return null;
  const reset = () => {
    if (!window.confirm('Reset all demo data to the original example records? Changes you made in demo mode will be lost.')) return;
    resetDemo();
    tokenStore.clear();
    window.location.href = '/login';
  };
  return (
    <div className="demo-badge" role="status">
      <FlaskConical size={15} aria-hidden />
      <span><strong>Demo mode</strong> – backend not running; fictional data saved in this browser</span>
      <button type="button" onClick={reset} title="Reset demo data"><RotateCcw size={14} aria-hidden /> Reset</button>
    </div>
  );
}
