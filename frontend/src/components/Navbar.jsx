import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const avatarColors = {
    Admin: '#9D174D',
    Manager: '#1D4ED8',
    Agent: '#065F46',
  };

  const roleClass = {
    Admin: 'role-admin',
    Manager: 'role-manager',
    Agent: 'role-agent',
  };

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">⚡</div>
        <div className="logo-text">
          <span className="logo-name">LeadFlow CRM</span>
          <span className="logo-tagline">Enterprise Edition</span>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="sidebar-section">
        <div className="sidebar-section-label">Main Menu</div>

        <NavLink
          to="/"
          end
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          <span className="sidebar-link-icon">📊</span>
          Dashboard
        </NavLink>

        <NavLink
          to="/leads"
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
        >
          <span className="sidebar-link-icon">👥</span>
          All Leads
        </NavLink>

        {(user.role === 'Admin' || user.role === 'Manager') && (
          <NavLink
            to="/leads/new"
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          >
            <span className="sidebar-link-icon">➕</span>
            Create Lead
          </NavLink>
        )}
      </div>

      {/* Settings Section */}
      <div className="sidebar-section">
        <div className="sidebar-section-label">System</div>

        <a
          href="http://localhost:5000/api-docs"
          target="_blank"
          rel="noreferrer"
          className="sidebar-link"
        >
          <span className="sidebar-link-icon">📖</span>
          API Docs
        </a>
      </div>

      {/* User Footer */}
      <div className="sidebar-footer">
        <div className="user-profile-card" onClick={handleLogout} title="Click to logout">
          <div
            className="user-avatar"
            style={{ background: `linear-gradient(135deg, ${avatarColors[user.role]}, #1a1a3e)` }}
          >
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div className="user-info">
            <div className="user-name">{user.name}</div>
            <span className={`role-badge ${roleClass[user.role]}`}>{user.role}</span>
          </div>
          <span style={{ color: 'var(--neutral-500)', fontSize: '12px', marginLeft: 'auto' }}>
            ⏻
          </span>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
