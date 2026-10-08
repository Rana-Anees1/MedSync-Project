import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Activity } from 'lucide-react';

export default function Register() {
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'Anaesthetist' });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));

  const submit = (ev) => {
    ev.preventDefault();
    alert('Account Created! (UI Demo)');
    navigate('/login');
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-left-overlay" />
        <div className="auth-logo"><Activity size={20} /> MedSync</div>
        <div className="auth-caption">
          <h1>Join the MedSync team</h1>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-box">
          <h2 className="auth-title">Create account</h2>
          <p className="auth-subtitle">Staff accounts are activated by admin.</p>
          
          <form onSubmit={submit} className="auth-form">
            <div className="input-group">
              <label>Full Name</label>
              <input type="text" value={f.name} onChange={set('name')} placeholder="Usama Bin Ahmed" required />
            </div>
            <div className="input-group">
              <label>Email</label>
              <input type="email" value={f.email} onChange={set('email')} placeholder="doctor@medsync.demo" required />
            </div>
            <div className="input-group">
              <label>Role</label>
              <select value={f.role} onChange={set('role')}>
                <option value="Surgeon">Surgeon</option>
                <option value="Anaesthetist">Anaesthetist</option>
                <option value="Coordinator">Nurse / Coordinator</option>
              </select>
            </div>
            <div className="input-group">
              <label>Password</label>
              <input type="password" value={f.password} onChange={set('password')} placeholder="••••••••" required />
            </div>

            <button type="submit" className="btn-submit">
              <UserPlus size={20} /> Create account
            </button>
          </form>

          <p className="switch-text">
            Already registered? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}