import { useState } from 'react';
import { Search } from 'lucide-react';

// Fake Data for UI Demo
const AUDIT_LOGS = [
  { id: 1, date: 'Today, 10:45 AM', actor: 'Anbia (Admin)', action: 'Approved user', target: 'Dr. Maham (Anaesthetist)' },
  { id: 2, date: 'Today, 09:30 AM', actor: 'Dr. Usama (Surgeon)', action: 'Listed patient for surgery', target: 'Qamar Jabeen · Laparoscopic cholecystectomy' },
  { id: 3, date: 'Today, 09:15 AM', actor: 'System', action: 'Loaded DEMO DATA', target: 'Fictional patients, staff and procedures' },
  { id: 4, date: 'Yesterday, 04:20 PM', actor: 'Zeeshan (Coordinator)', action: 'Verified task', target: 'CBC report for Qamar Jabeen' },
  { id: 5, date: 'Yesterday, 02:00 PM', actor: 'Dr. Maham (Anaesthetist)', action: 'Recorded anaesthesia assessment', target: 'Qamar Jabeen' },
];

export default function AuditPage() {
  const [search, setSearch] = useState('');

  const filteredLogs = AUDIT_LOGS.filter(log => 
    log.actor.toLowerCase().includes(search.toLowerCase()) || 
    log.action.toLowerCase().includes(search.toLowerCase()) ||
    log.target.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header */}
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold', margin: 0, color: '#0f172a' }}>Audit Log</h1>
        <p style={{ color: '#64748b', marginTop: '4px', margin: 0 }}>Every change to cases, users, templates and rules, newest first.</p>
      </div>

      {/* Table Section */}
      <div style={{ background: 'white', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
        
        {/* Toolbar */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ position: 'relative', width: '350px' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '10px', color: '#94a3b8' }} />
            <input 
              type="text" 
              placeholder="Search by person, action or patient..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ width: '100%', padding: '10px 10px 10px 40px', border: '1px solid #cbd5e1', borderRadius: '8px', outline: 'none', fontSize: '14px' }}
            />
          </div>
        </div>

        {/* Table */}
        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
              <th style={{ padding: '12px 24px', fontSize: '13px', fontWeight: '600', color: '#64748b', width: '20%' }}>Date</th>
              <th style={{ padding: '12px 24px', fontSize: '13px', fontWeight: '600', color: '#64748b', width: '25%' }}>Who</th>
              <th style={{ padding: '12px 24px', fontSize: '13px', fontWeight: '600', color: '#64748b', width: '25%' }}>Action</th>
              <th style={{ padding: '12px 24px', fontSize: '13px', fontWeight: '600', color: '#64748b', width: '30%' }}>Record</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.map((log) => (
              <tr key={log.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '16px 24px', fontSize: '13px', color: '#64748b' }}>{log.date}</td>
                <td style={{ padding: '16px 24px', fontSize: '14px', fontWeight: '600', color: '#0f172a' }}>{log.actor}</td>
                <td style={{ padding: '16px 24px', fontSize: '14px', color: '#0a6cf0' }}>{log.action}</td>
                <td style={{ padding: '16px 24px', fontSize: '14px', color: '#475569' }}>{log.target}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredLogs.length === 0 && (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>No entries match your search.</div>
        )}
      </div>
    </div>
  );
}