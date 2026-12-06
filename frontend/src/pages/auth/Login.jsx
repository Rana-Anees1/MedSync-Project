import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, Eye, EyeOff, Activity } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    
    // Fake Login Logic (UI Testing ke liye)
    if (!form.email || !form.password) {
      alert('Please enter email and password.');
      return;
    }

    alert('Login Successful!');
    
    
    if (form.email.includes('admin')) {
      navigate('/admin'); 
    } else {
      navigate('/dashboard'); 
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-left-overlay" />
        <div className="auth-logo"><Activity size={20} /> MedSync</div>
        <div className="auth-caption">
          <span className="auth-badge">Hospital surgical care</span>
          <h1>One place for every elective<br/>surgical patient</h1>
          <p>MedSync follows each patient from the decision to operate until recovery at home.</p>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-box">
          <h2 className="auth-title">Sign in</h2>
          <p className="auth-subtitle">Welcome back. Sign in to continue to MedSync.</p>
          
          <div className="auth-tab-container">
            <button type="button" className="auth-tab">Staff Login</button>
          </div>

          <form onSubmit={submit} className="auth-form">
            <div className="input-group">
              <label>E-mail address</label>
              <input 
                type="email" 
                value={form.email} 
                onChange={(e) => setForm({ ...form, email: e.target.value })} 
                placeholder="admin@medsync.demo" 
                required 
              />
            </div>
            
            <div className="input-group password-group">
              <label>Password</label>
              <input 
                type={show ? 'text' : 'password'} 
                value={form.password} 
                onChange={(e) => setForm({ ...form, password: e.target.value })} 
                placeholder="••••••••" 
                required 
              />
              <button type="button" onClick={() => setShow(!show)} className="password-toggle">
                {show ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>

            <button type="submit" className="btn-submit">
              <LogIn size={20} /> Sign in
            </button>
          </form>

          <p className="switch-text">
            New to MedSync? <Link to="/signup">Create an account</Link>
          </p>

          <div className="demo-accounts">
            <p className="demo-title">Demo accounts</p>
            <p className="demo-subtitle">Click to autofill Admin. Password: <b>Demo@1234</b></p>
            <button 
              type="button" 
              onClick={() => setForm({ email: 'admin@medsync.demo', password: 'Demo@1234' })} 
              className="demo-btn"
            >
              Admin <span>admin@medsync.demo</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}