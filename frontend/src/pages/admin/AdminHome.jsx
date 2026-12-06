import { Link } from 'react-router-dom';
import { IMAGES } from '../../assets/images';

export default function AdminHome() {
  return (
    <>
      {/* Hero Banner */}
      <div style={{ position: 'relative', overflow: 'hidden', borderRadius: '16px', background: 'white', padding: '24px', display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '24px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
        
        
        <img src={IMAGES.hospitalBuilding} alt="Hospital" style={{ width: '120px', height: '80px', objectFit: 'cover', borderRadius: '12px' }} />
        
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', margin: 0, color: '#0f172a' }}>Administration</h1>
          <p style={{ color: '#64748b', marginTop: '4px', margin: 0 }}>Users, procedure templates and the rules MedSync uses to remind, escalate and alert.</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
        <Link to="/admin/users" style={{ textDecoration: 'none', background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <span style={{ fontSize: '32px', fontWeight: 'bold', color: '#0f172a' }}>4</span>
          <p style={{ color: '#64748b', margin: 0, fontSize: '14px', marginTop: '4px' }}>Active users</p>
        </Link>
        <Link to="/admin/users" style={{ textDecoration: 'none', background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <span style={{ fontSize: '32px', fontWeight: 'bold', color: '#34c759' }}>0</span>
          <p style={{ color: '#64748b', margin: 0, fontSize: '14px', marginTop: '4px' }}>Awaiting approval</p>
        </Link>
        <Link to="/admin/templates" style={{ textDecoration: 'none', background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <span style={{ fontSize: '32px', fontWeight: 'bold', color: '#0f172a' }}>5</span>
          <p style={{ color: '#64748b', margin: 0, fontSize: '14px', marginTop: '4px' }}>Procedure templates</p>
        </Link>
        <div style={{ background: 'white', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <span style={{ fontSize: '32px', fontWeight: 'bold', color: '#0f172a' }}>0</span>
          <p style={{ color: '#64748b', margin: 0, fontSize: '14px', marginTop: '4px' }}>Open procedures</p>
        </div>
      </div>

      {/* Bottom Panels */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        <div style={{ background: 'white', padding: '24px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', margin: '0 0 16px 0', color: '#0f172a' }}>Active users by role</h2>
          <p style={{ color: '#64748b' }}>Chart will go here...</p>
        </div>
        <div style={{ background: 'white', padding: '24px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}>
          <h2 style={{ fontSize: '18px', fontWeight: 'bold', margin: '0 0 16px 0', color: '#0f172a' }}>Recent activity</h2>
          <p style={{ color: '#64748b' }}>Audit log will go here...</p>
        </div>
      </div>
    </>
  );
}