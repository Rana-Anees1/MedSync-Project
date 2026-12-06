import { useState } from 'react';
import { UserPlus, Search } from 'lucide-react';

// Fake Data (Demo Users)
const INITIAL_USERS = [
  { id: '1', name: 'Anbia (Admin)', email: 'admin@medsync.demo', role: 'Admin', status: 'Active' },
  { id: '2', name: 'Dr. Usama (Surgeon)', email: 'surgeon@medsync.demo', role: 'Surgeon', status: 'Active' },
  { id: '3', name: 'Dr. Maham (Anaesthetist)', email: 'anaesthetist@medsync.demo', role: 'Anaesthetist', status: 'Active' },
  { id: '4', name: 'Zeeshan (Coordinator)', email: 'nurse@medsync.demo', role: 'Nurse / Coordinator', status: 'Active' },
  { id: '5', name: 'Dr. Ahmed Raza', email: 'pending@medsync.demo', role: 'Surgeon', status: 'Pending Approval' },
];

export default function UsersPage() {
  const [users] = useState(INITIAL_USERS);
  const [search, setSearch] = useState('');

  // Search filter logic
  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(search.toLowerCase()) || 
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Header Section */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', margin: 0, color: '#0f172a' }}>Users & Roles</h1>
          <p style={{ color: '#64748b', marginTop: '4px', margin: 0 }}>Each role sees only its own screens; the API enforces the same permissions.</p>
        </div>
        <button style={{ background: '#0a6cf0', color: 'white', border: 'none', padding: '10px 16px', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <UserPlus size={18} /> Add user
        </button>
      </div>

      {/* Table Section */}
      <div style={{ background: 'white', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)', overflow: 'hidden' }}>
        
        {/* Toolbar (Search) */}
        <div style={{ padding: '16px 24px', borderBottom: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ position: 'relative', width: '300px' }}>
            <Search size={18} style={{ position: 'absolute', left: '12px', top: '10px', color: '#94a3b8' }} />
            <input 
              type="text" 
              placeholder="Search users by name or email..." 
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
              <th style={{ padding: '12px 24px', fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Name</th>
              <th style={{ padding: '12px 24px', fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Role</th>
              <th style={{ padding: '12px 24px', fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Email</th>
              <th style={{ padding: '12px 24px', fontSize: '13px', fontWeight: '600', color: '#64748b' }}>Status</th>
              <th style={{ padding: '12px 24px', fontSize: '13px', fontWeight: '600', color: '#64748b', textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.map((u) => (
              <tr key={u.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                <td style={{ padding: '16px 24px', fontSize: '14px', fontWeight: '600', color: '#0f172a' }}>{u.name}</td>
                <td style={{ padding: '16px 24px', fontSize: '14px', color: '#475569' }}>{u.role}</td>
                <td style={{ padding: '16px 24px', fontSize: '14px', color: '#475569' }}>{u.email}</td>
                <td style={{ padding: '16px 24px' }}>
                  <span style={{ 
                    padding: '4px 10px', borderRadius: '99px', fontSize: '12px', fontWeight: '600',
                    background: u.status === 'Active' ? '#dcfce7' : '#fef3c7',
                    color: u.status === 'Active' ? '#16a34a' : '#d97706'
                  }}>
                    {u.status}
                  </span>
                </td>
                <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                  <button style={{ background: 'transparent', border: 'none', color: '#0a6cf0', fontWeight: '600', cursor: 'pointer' }}>
                    {u.status === 'Pending Approval' ? 'Approve' : 'Edit'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredUsers.length === 0 && (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>No users found.</div>
        )}
      </div>
    </div>
  );
}