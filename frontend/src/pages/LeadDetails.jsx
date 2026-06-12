import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const LeadDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [lead, setLead] = useState(null);
  const [logs, setLogs] = useState([]);
  
  // Agent inline edit states
  const [status, setStatus] = useState('');
  const [notes, setNotes] = useState('');
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const statuses = ['New', 'Contacted', 'Qualified', 'Lost', 'Won'];

  const fetchLeadDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await api.get(`/leads/${id}`);
      const data = response.data.lead;
      
      setLead(data);
      setStatus(data.status);
      setNotes(data.notes || '');

      // Load activities specific to this lead
      if (response.data.logs) {
        setLogs(response.data.logs);
      } else {
        // Fallback: If no logs in endpoint, fetch from global logs and filter (if manager/admin)
        if (user.role === 'Admin' || user.role === 'Manager') {
          const logsRes = await api.get('/logs?limit=100');
          const filtered = logsRes.data.logs.filter(l => l.lead_id === parseInt(id, 10));
          setLogs(filtered);
        }
      }
    } catch (err) {
      console.error('Error fetching lead details:', err);
      setError(err.response?.data?.error || 'Failed to load lead details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeadDetails();
  }, [id]);

  const handleAgentUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');

    try {
      const response = await api.put(`/leads/${id}`, { status, notes });
      setSuccess('Lead status and notes updated successfully.');
      setLead(response.data.lead);
      
      // Reload details and activity feed
      fetchLeadDetails();
    } catch (err) {
      console.error('Error updating lead status:', err);
      setError(err.response?.data?.error || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (window.confirm(`Are you sure you want to delete lead "${lead.name}"?`)) {
      try {
        await api.delete(`/leads/${id}`);
        navigate('/leads');
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to delete lead.');
      }
    }
  };

  if (loading) {
    return (
      <div className="spinner-wrap">
        <div className="spinner"></div>
        <span className="spinner-label">Loading profile data...</span>
      </div>
    );
  }

  if (error && !lead) {
    return (
      <div style={{ maxWidth: '600px', margin: '40px auto' }}>
        <div className="alert alert-error">
          <span>⚠</span> {error}
        </div>
        <Link to="/leads" className="btn btn-secondary" style={{ marginTop: '14px' }}>
          Back to list
        </Link>
      </div>
    );
  }

  if (!lead) return <div className="alert alert-error">Lead not found.</div>;

  const enrichment = typeof lead.enrichment_data === 'string' 
    ? JSON.parse(lead.enrichment_data) 
    : lead.enrichment_data || {};

  const getBadgeClass = (status) => {
    switch (status) {
      case 'New': return 'badge badge-new';
      case 'Contacted': return 'badge badge-contacted';
      case 'Qualified': return 'badge badge-qualified';
      case 'Lost': return 'badge badge-lost';
      case 'Won': return 'badge badge-won';
      default: return 'badge';
    }
  };

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <Link to="/leads" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0 }}>
          ← Back to directory
        </Link>
      </div>

      <div className="details-grid">
        
        {/* Left Side: Lead Bio & Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Header Card */}
          <div className="card">
            <div className="card-body" style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
              {enrichment.avatar_url ? (
                <img src={enrichment.avatar_url} alt={lead.name} className="avatar-lg" />
              ) : (
                <div className="avatar-initial-lg">
                  {lead.name.charAt(0).toUpperCase()}
                </div>
              )}
              
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <h2 style={{ fontSize: '22px' }}>{lead.name}</h2>
                  <span className={getBadgeClass(lead.status)}>{lead.status}</span>
                </div>
                <p style={{ color: 'var(--neutral-500)', fontSize: '13px', marginTop: '4px' }}>
                  Source: <strong>{lead.source}</strong> · Capture Date: {new Date(lead.created_at).toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })}
                </p>
              </div>
            </div>
          </div>

          {/* Contact Details Card */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Contact & Assignment details</h3>
            </div>
            <div className="card-body" style={{ padding: '8px 24px' }}>
              <div className="detail-row">
                <span className="detail-label">Primary Email</span>
                <span className="detail-value">{lead.email}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Primary Phone</span>
                <span className="detail-value">{lead.phone || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Secondary Contact (API Enriched)</span>
                <span className="detail-value">{enrichment.secondary_phone || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Assigned Account Representative</span>
                <span className="detail-value" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {lead.assignee_name ? (
                    <>
                      <span className="role-badge role-agent" style={{ padding: '1px 6px', fontSize: '9.5px' }}>{lead.assignee_name}</span>
                      <span style={{ fontSize: '12px', color: 'var(--neutral-500)' }}>({lead.assignee_email})</span>
                    </>
                  ) : (
                    <span style={{ color: 'var(--neutral-400)', fontStyle: 'italic' }}>Unassigned</span>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Notes Card */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Notes / Deal Outline</h3>
            </div>
            <div className="card-body">
              <p style={{ whiteSpace: 'pre-wrap', color: 'var(--neutral-700)', fontSize: '14px', lineHeight: '1.6' }}>
                {lead.notes || 'No notes attached to this deal yet.'}
              </p>
            </div>
          </div>

          {/* Action Editors: Inline status change for Agents, full edit links for managers */}
          {user.role === 'Agent' ? (
            <div className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Update Lead Progression</h3>
                  <p className="card-subtitle">Maintain recent discussion logs and update pipeline stage</p>
                </div>
              </div>
              <div className="card-body">
                {success && <div className="alert alert-success" style={{ marginBottom: '16px' }}>{success}</div>}
                {error && <div className="alert alert-error" style={{ marginBottom: '16px' }}>{error}</div>}

                <form onSubmit={handleAgentUpdate}>
                  <div className="form-group">
                    <label className="form-label">Deal Pipeline Stage</label>
                    <select 
                      className="form-select"
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                    >
                      {statuses.map(st => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Update Activity Details</label>
                    <textarea 
                      className="form-textarea"
                      rows={4}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Add summary notes regarding customer contact, interest level, next actions..."
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={saving} style={{ minWidth: '120px' }}>
                    {saving ? 'Saving...' : 'Update Lead'}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: '12px' }}>
              <Link to={`/leads/${lead.id}/edit`} className="btn btn-primary" style={{ flex: 1 }}>
                ✏️ Edit Details
              </Link>
              <button onClick={handleDelete} className="btn btn-danger" style={{ flex: 1 }}>
                🗑️ Delete Lead
              </button>
            </div>
          )}

        </div>

        {/* Right Side: Enrichment & Audit Timeline */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Enrichment Card */}
          <div className="card">
            <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 className="card-title">Profile Enrichment</h3>
                <p className="card-subtitle">Real-time public data match</p>
              </div>
              <span className="role-badge role-manager" style={{ textTransform: 'none', letterSpacing: '0' }}>
                {enrichment.provider || 'Active'}
              </span>
            </div>
            
            <div className="card-body" style={{ padding: '8px 24px' }}>
              <div className="detail-row">
                <span className="detail-label">Predicted Location</span>
                <span className="detail-value">
                  {enrichment.location 
                    ? `${enrichment.location.city || ''}, ${enrichment.location.state || ''}, ${enrichment.location.country || ''}` 
                    : 'N/A'}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Predicted Organization</span>
                <span className="detail-value">{enrichment.company_prediction?.name || 'N/A'}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">Associated Domain</span>
                <span className="detail-value" style={{ fontFamily: 'monospace', fontSize: '13px' }}>
                  {enrichment.company_prediction?.domain || 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Audit Logs Card */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Activity Trail</h3>
                <p className="card-subtitle">Events log details for audit integrity</p>
              </div>
            </div>
            <div className="card-body">
              <div className="log-feed">
                {logs.length === 0 ? (
                  <span style={{ color: 'var(--neutral-400)', fontSize: '13px', fontStyle: 'italic' }}>
                    No audit records found for this lead.
                  </span>
                ) : (
                  logs.map((log, idx) => (
                    <div key={log.id || idx} className="log-item">
                      <div className="log-dot-wrap">
                        <div className="log-dot" style={{ backgroundColor: 'var(--brand-primary)' }}></div>
                        {idx < logs.length - 1 && <div className="log-line"></div>}
                      </div>
                      <div className="log-body">
                        <div className="log-action" style={{ fontSize: '12.5px' }}>{log.action}</div>
                        <div className="log-detail" style={{ fontSize: '12px' }}>{log.details}</div>
                        <div className="log-time" style={{ fontSize: '11px' }}>
                          {new Date(log.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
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
    </div>
  );
};

export default LeadDetails;
