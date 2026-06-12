import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) navigate('/');
    if (searchParams.get('expired')) setError('Your session expired. Please sign in again.');
  }, [user, navigate, searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email || !password) { setError('Please fill in all fields.'); return; }
    setLoading(true);
    const result = await login(email, password);
    setLoading(false);
    if (result.success) navigate('/');
    else setError(result.error);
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
            <h1 className="login-form-title">Welcome back</h1>
            <p className="login-form-subtitle">Sign in to your LeadFlow CRM account</p>
          </div>

          {error && (
            <div className="alert alert-error">
              <span>⚠</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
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
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: '8px' }}
              disabled={loading}
            >
              {loading ? (
                <>
                  <div style={{ width: '14px', height: '14px', border: '2px solid rgba(255,255,255,0.3)', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }}></div>
                  Signing in...
                </>
              ) : 'Sign In →'}
            </button>
          </form>

          {/* Quick Login */}
          <div className="quick-login-section">
            <div className="quick-login-label">Demo Accounts</div>
            <div className="quick-logins">
              {quickLogins.map(u => (
                <button
                  key={u.email}
                  className="quick-login-btn"
                  onClick={() => { setEmail(u.email); setPassword('password123'); }}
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

          <p style={{ marginTop: '28px', fontSize: '12px', color: 'var(--neutral-400)', textAlign: 'center' }}>
            Mini Lead Management System · Assessment Project
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
