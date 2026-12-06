import { useState } from 'react';
import { Save } from 'lucide-react';

export default function RulesPage() {
  // Fake data for UI demo
  const [rules, setRules] = useState({
    reminderDays: '3, 1',
    escalateAfter: 1,
    confirmWithin: 2,
    highRisk: 55,
    watchRisk: 30,
    recoveryHigh: { threshold: 3, everyDays: 1, days: 14 },
    recoveryMedium: { threshold: 4, everyDays: 1, days: 10 },
    recoveryLow: { threshold: 5, everyDays: 2, days: 7 },
  });

  const handleSave = () => {
    alert('Rules saved successfully! (UI Demo)');
  };

  const updateRecovery = (tier, field, value) => {
    setRules(prev => ({
      ...prev,
      [tier]: { ...prev[tier], [field]: Number(value) }
    }));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', margin: 0, color: '#0f172a' }}>Reminder & Alert Rules</h1>
          <p style={{ color: '#64748b', marginTop: '4px', margin: 0 }}>The hospital decides when patients are reminded, when overdue work escalates and when a recovery check-in raises an alert.</p>
        </div>
        <button onClick={handleSave} style={{ background: '#0a6cf0', color: 'white', border: 'none', padding: '10px 16px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Save size={18} /> Save rules
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        
        {/* Before Surgery Panel */}
        <div style={{ background: 'white', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', padding: '24px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', margin: '0 0 20px 0', color: '#0f172a' }}>Before surgery</h2>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Remind patients (days before each deadline)</label>
              <input type="text" value={rules.reminderDays} onChange={(e) => setRules({...rules, reminderDays: e.target.value})} style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none' }} placeholder="e.g. 3, 1" />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Escalate to surgeon after (days overdue)</label>
              <input type="number" value={rules.escalateAfter} onChange={(e) => setRules({...rules, escalateAfter: Number(e.target.value)})} style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Confirm for OT list within (days)</label>
              <input type="number" value={rules.confirmWithin} onChange={(e) => setRules({...rules, confirmWithin: Number(e.target.value)})} style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none' }} />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>High risk from (%)</label>
                <input type="number" value={rules.highRisk} onChange={(e) => setRules({...rules, highRisk: Number(e.target.value)})} style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '14px', fontWeight: '600', marginBottom: '6px', color: '#334155' }}>Watch from (%)</label>
                <input type="number" value={rules.watchRisk} onChange={(e) => setRules({...rules, watchRisk: Number(e.target.value)})} style={{ width: '100%', padding: '10px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none' }} />
              </div>
            </div>
          </div>
        </div>

        {/* After Discharge Panel */}
        <div style={{ background: 'white', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', padding: '24px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', margin: '0 0 20px 0', color: '#0f172a' }}>After discharge</h2>
          <p style={{ fontSize: '14px', color: '#64748b', marginTop: '-10px', marginBottom: '20px' }}>Monitoring intensity per complication-risk tier</p>
          
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: '#f8fafc' }}>
                <th style={{ padding: '10px', fontSize: '13px', color: '#64748b' }}>Risk tier</th>
                <th style={{ padding: '10px', fontSize: '13px', color: '#64748b' }}>Alert at score</th>
                <th style={{ padding: '10px', fontSize: '13px', color: '#64748b' }}>Check-in every</th>
                <th style={{ padding: '10px', fontSize: '13px', color: '#64748b' }}>Watch for</th>
              </tr>
            </thead>
            <tbody>
              {['recoveryHigh', 'recoveryMedium', 'recoveryLow'].map(tier => (
                <tr key={tier} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '10px', fontSize: '14px', fontWeight: '600', textTransform: 'capitalize' }}>{tier.replace('recovery', '')}</td>
                  <td style={{ padding: '10px' }}><input type="number" value={rules[tier].threshold} onChange={(e) => updateRecovery(tier, 'threshold', e.target.value)} style={{ width: '60px', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px' }} /></td>
                  <td style={{ padding: '10px' }}><input type="number" value={rules[tier].everyDays} onChange={(e) => updateRecovery(tier, 'everyDays', e.target.value)} style={{ width: '60px', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px' }} /></td>
                  <td style={{ padding: '10px' }}><input type="number" value={rules[tier].days} onChange={(e) => updateRecovery(tier, 'days', e.target.value)} style={{ width: '60px', padding: '8px', border: '1px solid #cbd5e1', borderRadius: '6px' }} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ fontSize: '13px', color: '#64748b', marginTop: '20px', background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <strong>Note:</strong> Red flags (temperature 39°C or more, bleeding, opened wound, chest pain or breathlessness) always send the patient to Emergency, whatever the score.
          </p>
        </div>

      </div>
    </div>
  );
}