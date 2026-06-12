import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';

const LeadForm = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams(); // URL lead ID for edit mode
  
  const isEditMode = !!id;

  // Form Field State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [source, setSource] = useState('Website');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('New');
  const [assignedTo, setAssignedTo] = useState('');

  // UI state
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const sources = ['Website', 'LinkedIn', 'Cold Call', 'Referral', 'Other'];
  const statuses = ['New', 'Contacted', 'Qualified', 'Lost', 'Won'];

  useEffect(() => {
    // Restrict access: Only Managers and Admins can create/edit leads from the form page
    if (user.role === 'Agent') {
      navigate('/leads');
      return;
    }

    // Fetch agents list for assignment dropdown
    const fetchAgents = async () => {
      try {
        const response = await api.get('/auth/agents');
        setAgents(response.data.agents || []);
      } catch (err) {
        console.error('Error fetching agents:', err);
      }
    };

    fetchAgents();

    // If edit mode, load existing lead details
    if (isEditMode) {
      const loadLeadDetails = async () => {
        try {
          setFetching(true);
          const response = await api.get(`/leads/${id}`);
          const lead = response.data.lead;
          
          setName(lead.name);
          setEmail(lead.email);
          setPhone(lead.phone);
          setSource(lead.source);
          setNotes(lead.notes || '');
          setStatus(lead.status);
          setAssignedTo(lead.assigned_to || '');
        } catch (err) {
          console.error('Error loading lead:', err);
          setError('Failed to load lead details for editing.');
        } finally {
          setFetching(false);
        }
      };
      loadLeadDetails();
    }
  }, [id, isEditMode, user, navigate]);

  // Client side validation
  const validateForm = () => {
    const errors = {};
    
    if (!name.trim()) errors.name = 'Full name is required.';
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      errors.email = 'Email address is required.';
    } else if (!emailRegex.test(email)) {
      errors.email = 'Invalid email address format.';
    }
    
    if (!phone.trim()) {
      errors.phone = 'Phone number is required.';
    } else if (phone.length < 7) {
      errors.phone = 'Phone number must be at least 7 digits.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!validateForm()) return;

    setLoading(true);

    const payload = {
      name,
      email,
      phone,
      source,
      notes,
    };

    // Include status & assignment updates in edit mode
    if (isEditMode) {
      payload.status = status;
      payload.assigned_to = assignedTo ? parseInt(assignedTo, 10) : null;
    }

    try {
      if (isEditMode) {
        await api.put(`/leads/${id}`, payload);
        toast.success('✅ Lead updated successfully!');
      } else {
        await api.post('/leads', payload);
        toast.success('🎉 New lead created and auto-assigned!');
      }
      navigate('/leads');
    } catch (err) {
      console.error('Error saving lead:', err);
      toast.error(`❌ ${err.response?.data?.error || 'Server error occurred while saving the lead.'}`);
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <div className="spinner-wrap">
        <div className="spinner"></div>
        <span className="spinner-label">Loading record details...</span>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '640px', margin: '0 auto' }}>
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">{isEditMode ? 'Modify Lead Record' : 'Register New Lead'}</h3>
            <p className="card-subtitle">
              {isEditMode ? 'Edit basic details, status alignment, and agent assignment' : 'Enter profile metrics. Least-loaded agent assignment will trigger automatically.'}
            </p>
          </div>
        </div>
        <div className="card-body">
          {error && (
            <div className="alert alert-error" style={{ marginBottom: '20px' }}>
              <span>⚠</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Full Name / Lead Organization</label>
              <input
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Acme Corporation or Jane Smith"
              />
              {fieldErrors.name && (
                <div className="form-error">
                  <span>⚠</span> {fieldErrors.name}
                </div>
              )}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contact@acme.com"
                />
                {fieldErrors.email && (
                  <div className="form-error">
                    <span>⚠</span> {fieldErrors.email}
                  </div>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Phone Connection</label>
                <input
                  type="text"
                  className="form-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+1-555-0102"
                />
                {fieldErrors.phone && (
                  <div className="form-error">
                    <span>⚠</span> {fieldErrors.phone}
                  </div>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Referral Source</label>
              <select
                className="form-select"
                value={source}
                onChange={(e) => setSource(e.target.value)}
              >
                {sources.map(src => <option key={src} value={src}>{src}</option>)}
              </select>
            </div>

            {/* Edit Mode Specific fields: Status & Assigned Agent (Managers & Admins only) */}
            {isEditMode && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', borderTop: '1px solid var(--neutral-200)', paddingTop: '20px', marginTop: '20px' }}>
                <div className="form-group">
                  <label className="form-label">Lead pipeline Status</label>
                  <select
                    className="form-select"
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                  >
                    {statuses.map(st => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Account Representative</label>
                  <select
                    className="form-select"
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                  >
                    <option value="">Unassigned (Queue Auto-match)</option>
                    {agents.map(ag => <option key={ag.id} value={ag.id}>{ag.name} ({ag.role})</option>)}
                  </select>
                </div>
              </div>
            )}

            <div className="form-group" style={{ marginTop: '10px' }}>
              <label className="form-label">Additional Deal Info / Notes</label>
              <textarea
                className="form-textarea"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Include initial discussions, constraints, or custom requirement tags..."
                rows={5}
                style={{ resize: 'vertical' }}
              />
            </div>

            <div className="divider" style={{ margin: '24px 0' }}></div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => navigate('/leads')}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
                style={{ minWidth: '140px' }}
              >
                {loading ? 'Registering...' : isEditMode ? 'Save changes' : 'Register lead'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default LeadForm;
