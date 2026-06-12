import React, { useState, useEffect } from 'react';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { user } = useAuth();
  
  const [stats, setStats] = useState({
    total: 0,
    assigned: 0,
    unassigned: 0,
    byStatus: { New: 0, Contacted: 0, Qualified: 0, Lost: 0, Won: 0 },
    bySource: {}
  });
  
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        // Fetch leads to compute statistics (up to 1000 for local calculation)
        const leadsRes = await api.get('/leads?limit=1000');
        const leads = leadsRes.data.leads;

        // Compute metrics
        let total = leads.length;
        let assigned = 0;
        let unassigned = 0;
        let byStatus = { New: 0, Contacted: 0, Qualified: 0, Lost: 0, Won: 0 };
        let bySource = {};

        leads.forEach(lead => {
          if (lead.assigned_to) assigned++;
          else unassigned++;

          if (byStatus[lead.status] !== undefined) {
            byStatus[lead.status]++;
          }

          if (lead.source) {
            bySource[lead.source] = (bySource[lead.source] || 0) + 1;
          }
        });

        setStats({ total, assigned, unassigned, byStatus, bySource });

        // Fetch activity logs (Managers and Admins only)
        if (user.role === 'Admin' || user.role === 'Manager') {
          const logsRes = await api.get('/logs?limit=6');
          setLogs(logsRes.data.logs || []);
        } else {
          // If Agent, simulate a timeline of status updates on their own leads
          const recentUpdates = leads
            .filter(l => l.assigned_to === user.id)
            .slice(0, 6)
            .map(l => ({
              id: l.id,
              lead_name: l.name,
              action: 'Assignment',
              details: `Lead "${l.name}" is assigned to you. Status: ${l.status}.`,
              created_at: l.updated_at || l.created_at
            }));
          setLogs(recentUpdates);
        }

      } catch (err) {
        console.error('Error fetching dashboard metrics', err);
        setError('Failed to fetch dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [user]);

  if (loading) {
    return (
      <div className="spinner-wrap">
        <div className="spinner"></div>
        <span className="spinner-label">Loading analytics overview...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="alert alert-error">
        <span>⚠</span> {error}
      </div>
    );
  }

  return (
    <div>
      {/* Stats Cards */}
      <div className="stats-grid">
        <div className="stat-card blue">
          <span className="stat-label">Total Leads</span>
          <h3 className="stat-value">{stats.total}</h3>
          <span className="stat-meta">Active and archived pipeline</span>
          <span className="stat-icon">📈</span>
        </div>
        <div className="stat-card green">
          <span className="stat-label">Assigned</span>
          <h3 className="stat-value">{stats.assigned}</h3>
          <span className="stat-meta">Currently in progress</span>
          <span className="stat-icon">👥</span>
        </div>
        <div className="stat-card amber">
          <span className="stat-label">Unassigned</span>
          <h3 className="stat-value">{stats.unassigned}</h3>
          <span className="stat-meta">Awaiting auto-matching</span>
          <span className="stat-icon">⌛</span>
        </div>
        <div className="stat-card purple">
          <span className="stat-label">Won Rate</span>
          <h3 className="stat-value">
            {stats.total > 0 ? Math.round((stats.byStatus.Won / stats.total) * 100) : 0}%
          </h3>
          <span className="stat-meta">{stats.byStatus.Won} won conversions</span>
          <span className="stat-icon">🏆</span>
        </div>
      </div>

      {/* Main Grid for charts and logs */}
      <div className="details-grid">
        
        {/* Statistics and Visuals */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Deal Pipeline Breakdown</h3>
              <p className="card-subtitle">Distribution of leads across sales stages</p>
            </div>
          </div>
          <div className="card-body">
            <div style={{ marginBottom: '30px' }}>
              {Object.entries(stats.byStatus).map(([status, count]) => {
                const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;
                let fillColor = 'var(--brand-primary)';
                
                if (status === 'New') fillColor = 'var(--color-info)';
                else if (status === 'Contacted') fillColor = 'var(--color-warning)';
                else if (status === 'Qualified') fillColor = 'var(--brand-accent)';
                else if (status === 'Won') fillColor = 'var(--color-success)';
                else if (status === 'Lost') fillColor = 'var(--color-danger)';

                return (
                  <div key={status} className="metric-bar-row">
                    <span className="metric-bar-label">{status}</span>
                    <div className="metric-bar-track">
                      <div 
                        className="metric-bar-fill" 
                        style={{ width: `${percentage}%`, backgroundColor: fillColor }}
                      ></div>
                    </div>
                    <span className="metric-bar-count">{count}</span>
                  </div>
                );
              })}
            </div>

            <div className="divider"></div>

            <h3 className="card-title" style={{ marginTop: '12px', marginBottom: '16px' }}>Leads by Referral Source</h3>
            {Object.keys(stats.bySource).length === 0 ? (
              <p style={{ color: 'var(--neutral-400)', fontSize: '13px' }}>No lead source metrics available.</p>
            ) : (
              <div>
                {Object.entries(stats.bySource).map(([source, count]) => {
                  const percentage = stats.total > 0 ? (count / stats.total) * 100 : 0;
                  return (
                    <div key={source} className="metric-bar-row">
                      <span className="metric-bar-label">{source}</span>
                      <div className="metric-bar-track">
                        <div 
                          className="metric-bar-fill" 
                          style={{ width: `${percentage}%`, backgroundColor: 'var(--neutral-500)' }}
                        ></div>
                      </div>
                      <span className="metric-bar-count">{count}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Observable Activity Feed */}
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">
                {user.role === 'Agent' ? 'Recent Assignments' : 'System Audit Feed'}
              </h3>
              <p className="card-subtitle">Real-time observability timeline</p>
            </div>
          </div>
          <div className="card-body">
            <div className="log-feed">
              {logs.length === 0 ? (
                <div className="empty-state">
                  <span className="empty-icon">📭</span>
                  <div className="empty-title">No actions logged</div>
                  <div className="empty-desc">Activities will appear here once updates occur.</div>
                </div>
              ) : (
                logs.map((log, idx) => (
                  <div key={log.id || idx} className="log-item">
                    <div className="log-dot-wrap">
                      <div 
                        className="log-dot" 
                        style={{ 
                          backgroundColor: log.action.toLowerCase().includes('won') || log.details?.toLowerCase().includes('won') 
                            ? 'var(--color-success)' 
                            : log.action.toLowerCase().includes('lost') 
                              ? 'var(--color-danger)' 
                              : 'var(--brand-primary)' 
                        }}
                      ></div>
                      {idx < logs.length - 1 && <div className="log-line"></div>}
                    </div>
                    <div className="log-body">
                      <div className="log-action">
                        {log.action} {log.lead_name && `• ${log.lead_name}`}
                      </div>
                      <div className="log-detail">
                        {log.details}
                      </div>
                      <div className="log-time">
                        {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        {log.user_name && ` by ${log.user_name}`}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Dashboard;
