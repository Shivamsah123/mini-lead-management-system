import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const Login = () => {
  const { login, register, user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Mode state: 'signin' or 'signup'
  const [mode, setMode] = useState('signin');

  // Input states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Agent');

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate('/');
    if (searchParams.get('expired')) {
      toast.warning('⏰ Session expired. Please sign in again.');
    }
  }, [user, navigate, searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (mode === 'signin') {
      if (!email || !password) {
        toast.error('Please fill in all fields.');
        return;
      }
      setLoading(true);
      const result = await login(email, password);
      setLoading(false);

      if (result.success) {
        toast.success('✅ Welcome back! Redirecting to dashboard...');
        setTimeout(() => navigate('/'), 800);
      } else {
        toast.error(`❌ ${result.error}`);
      }

    } else {
      if (!name || !email || !password || !role) {
        toast.error('Please fill in all fields.');
        return;
      }
      if (password.length < 6) {
        toast.error('Password must be at least 6 characters long.');
        return;
      }
      setLoading(true);
      const result = await register(name, email, password, role);
      setLoading(false);

      if (result.success) {
        toast.success(`🎉 Account created! Welcome, ${name}!`);
        setTimeout(() => navigate('/'), 800);
      } else {
        toast.error(`❌ ${result.error}`);
      }
    }
  };

  const quickLogins = [
    { name: 'John Manager', email: 'manager@leadsys.com', role: 'Manager', color: '#1D4ED8' },
    { name: 'Alice Agent', email: 'alice@leadsys.com', role: 'Agent', color: '#065F46' },
    { name: 'Bob Agent', email: 'bob@leadsys.com', role: 'Agent', color: '#065F46' },
    { name: 'System Admin', email: 'admin@leadsys.com', role: 'Admin', color: '#9D174D' },
  ];

  return (
    <div className="login-page">
      {/* Left Brand Panel */}
      <div className="login-brand-panel">
        <div className="brand-logo">
          <div className="brand-logo-icon">⚡</div>
          <span className="brand-logo-name">LeadFlow CRM</span>
        </div>

        <div className="brand-content">
          <h2 className="brand-headline">
            Manage leads.<br />
            <span>Close deals faster.</span>
          </h2>
          <p className="brand-desc">
            Enterprise-grade lead management with intelligent auto-assignment,
            real-time analytics, and role-based access control.
          </p>
        </div>

        <div className="brand-features">
          {[
            { icon: '🔐', text: 'JWT Authentication & RBAC' },
            { icon: '⚡', text: 'Auto Lead Assignment Engine' },
            { icon: '📊', text: 'Real-time Activity Dashboard' },
            { icon: '🌐', text: 'Third-party API Enrichment' },
          ].map(f => (
            <div className="brand-feature" key={f.text}>
              <div className="brand-feature-icon">{f.icon}</div>
              <span>{f.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right Form Panel */}
      <div className="login-form-panel">
        <div style={{ maxWidth: '400px', width: '100%', margin: '0 auto' }}>
          <div className="login-form-header">
            <h1 className="login-form-title">
              {mode === 'signin' ? 'Welcome back' : 'Create an account'}
            </h1>
            <p className="login-form-subtitle">
              {mode === 'signin'
                ? 'Sign in to your LeadFlow CRM account'
                : 'Sign up to get started as a Manager or Agent'}
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="John Doe"
                  value={name}
                  onChange={e => setName(e.target.value)}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input
                type="email"
                className="form-input"
                placeholder="you@company.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-input"
                placeholder={mode === 'signin' ? 'Enter your password' : 'At least 6 characters'}
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            {mode === 'signup' && (
              <div className="form-group">
                <label className="form-label">System Role Access</label>
                <select
                  className="form-select"
                  value={role}
                  onChange={e => setRole(e.target.value)}
                >
                  <option value="Agent">Agent (Sales Rep)</option>
                  <option value="Manager">Manager (Lead Admin)</option>
                  <option value="Admin">Admin (Full System Control)</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: '8px' }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <div style={{
                    width: '14px', height: '14px',
                    border: '2px solid rgba(255,255,255,0.3)',
                    borderTopColor: '#fff',
                    borderRadius: '50%',
                    animation: 'spin 0.8s linear infinite'
                  }}></div>
                  Processing...
                </>
              ) : mode === 'signin' ? 'Sign In →' : 'Register Account →'}
            </button>
          </form>

          {/* Toggle between Sign In / Sign Up */}
          <div style={{ marginTop: '16px', textAlign: 'center', fontSize: '13.5px', color: 'var(--neutral-600)' }}>
            {mode === 'signin' ? (
              <>
                New to LeadFlow?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('signup'); setEmail(''); setPassword(''); setName(''); }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, color: 'var(--brand-primary)', fontSize: '13.5px', padding: '0 2px' }}
                >
                  Sign Up
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('signin'); setEmail(''); setPassword(''); setName(''); }}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700, color: 'var(--brand-primary)', fontSize: '13.5px', padding: '0 2px' }}
                >
                  Sign In
                </button>
              </>
            )}
          </div>

          {/* Quick Login Cards — only in Sign In mode */}
          {mode === 'signin' && (
            <div className="quick-login-section">
              <div className="quick-login-label">Demo Accounts</div>
              <div className="quick-logins">
                {quickLogins.map(u => (
                  <button
                    key={u.email}
                    className="quick-login-btn"
                    onClick={() => {
                      setEmail(u.email);
                      setPassword('password123');
                      toast.info(`📋 Filled: ${u.name} (${u.role})`);
                    }}
                  >
                    <div className="quick-login-avatar" style={{ background: u.color }}>
                      {u.name.charAt(0)}
                    </div>
                    <div className="quick-login-details">
                      <div className="quick-login-name">{u.name}</div>
                      <div className="quick-login-email">{u.role} · password123</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <p style={{ marginTop: '28px', fontSize: '12px', color: 'var(--neutral-400)', textAlign: 'center' }}>
            Mini Lead Management System · Assessment Project
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
