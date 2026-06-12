import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Navbar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import LeadList from './pages/LeadList';
import LeadForm from './pages/LeadForm';
import LeadDetails from './pages/LeadDetails';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './App.css';

const pageTitles = {
  '/': { breadcrumb: 'Home', title: 'Dashboard Overview' },
  '/leads': { breadcrumb: 'Leads', title: 'Lead Management' },
  '/leads/new': { breadcrumb: 'Leads / New', title: 'Create New Lead' },
};

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="spinner-wrap" style={{ minHeight: '100vh' }}>
      <div className="spinner"></div>
      <span className="spinner-label">Loading...</span>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/leads" replace />;
  return children;
};

const Topbar = ({ title, breadcrumb }) => {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <span className="topbar-breadcrumb">{breadcrumb}</span>
        <h1 className="topbar-title">{title}</h1>
      </div>
      <div className="topbar-right">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: 'var(--neutral-500)' }}>
          <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981', display: 'inline-block' }}></span>
          System Online
        </div>
      </div>
    </header>
  );
};

function AppContent() {
  const { user } = useAuth();
  const location = useLocation();

  const getPageMeta = () => {
    const path = location.pathname;
    if (path === '/') return pageTitles['/'];
    if (path === '/leads') return pageTitles['/leads'];
    if (path === '/leads/new') return pageTitles['/leads/new'];
    if (path.includes('/edit')) return { breadcrumb: 'Leads / Edit', title: 'Edit Lead' };
    if (path.startsWith('/leads/')) return { breadcrumb: 'Leads / Details', title: 'Lead Details' };
    return { breadcrumb: '', title: '' };
  };

  const meta = getPageMeta();

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <div className="app-container">
      <Sidebar />
      <div className="main-wrapper">
        <Topbar title={meta.title} breadcrumb={meta.breadcrumb} />
        <div className="page-content">
          <Routes>
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/leads" element={<ProtectedRoute><LeadList /></ProtectedRoute>} />
            <Route path="/leads/new" element={<ProtectedRoute allowedRoles={['Admin', 'Manager']}><LeadForm /></ProtectedRoute>} />
            <Route path="/leads/:id" element={<ProtectedRoute><LeadDetails /></ProtectedRoute>} />
            <Route path="/leads/:id/edit" element={<ProtectedRoute allowedRoles={['Admin', 'Manager']}><LeadForm /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppContent />
        <ToastContainer
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop
          closeOnClick
          pauseOnHover
          draggable
          theme="light"
        />
      </Router>
    </AuthProvider>
  );
}

export default App;
