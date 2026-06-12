import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../context/AuthContext';

const LeadList = () => {
  const { user } = useAuth();
  
  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState({
    totalItems: 0,
    totalPages: 1,
    currentPage: 1,
    limit: 10
  });

  // Query state filters
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [source, setSource] = useState('');
  const [sortBy, setSortBy] = useState('created_at');
  const [order, setOrder] = useState('desc');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Dropdown list sources
  const statuses = ['New', 'Contacted', 'Qualified', 'Lost', 'Won'];
  const sources = ['Website', 'LinkedIn', 'Cold Call', 'Referral', 'Other'];

  const fetchLeads = async () => {
    try {
      setLoading(true);
      setError('');
      
      const queryParams = new URLSearchParams({
        page,
        limit: pagination.limit,
        search,
        status,
        source,
        sortBy,
        order
      });

      const response = await api.get(`/leads?${queryParams.toString()}`);
      setLeads(response.data.leads || []);
      setPagination(response.data.pagination || { totalItems: 0, totalPages: 1, currentPage: 1, limit: 10 });
    } catch (err) {
      console.error('Error fetching leads:', err);
      setError('Failed to load leads database.');
    } finally {
      setLoading(false);
    }
  };

  // Trigger search/filter execution
  useEffect(() => {
    fetchLeads();
  }, [page, status, source, sortBy, order]);

  // Handle manual input search submission
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(1); // Reset page on new search
    fetchLeads();
  };

  // Trigger header sorting
  const handleSort = (field) => {
    if (sortBy === field) {
      setOrder(order === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setOrder('asc');
    }
    setPage(1);
  };

  // Delete lead handler
  const handleDelete = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete lead "${name}"?`)) {
      try {
        await api.delete(`/leads/${id}`);
        fetchLeads(); // Re-list
      } catch (err) {
        alert(err.response?.data?.error || 'Failed to delete lead.');
      }
    }
  };

  const getSortIcon = (field) => {
    if (sortBy !== field) return ' ↕';
    return order === 'asc' ? ' ▲' : ' ▼';
  };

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
    <div className="card">
      <div className="card-header" style={{ paddingBottom: '0' }}>
        <div>
          <h3 className="card-title">Leads Directory</h3>
          <p className="card-subtitle">Detailed records, auto-assignment status, and assignee details</p>
        </div>
      </div>

      {error && (
        <div style={{ padding: '20px 24px 0' }}>
          <div className="alert alert-error">{error}</div>
        </div>
      )}

      {/* Toolbar Row */}
      <div className="toolbar">
        <form onSubmit={handleSearchSubmit} className="search-input-wrap">
          <span className="search-icon">🔍</span>
          <input
            type="text"
            className="search-input"
            placeholder="Search by name, email, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </form>

        <select 
          className="filter-select"
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
        >
          <option value="">All Statuses</option>
          {statuses.map(st => <option key={st} value={st}>{st}</option>)}
        </select>

        <select 
          className="filter-select"
          value={source}
          onChange={(e) => { setSource(e.target.value); setPage(1); }}
        >
          <option value="">All Sources</option>
          {sources.map(src => <option key={src} value={src}>{src}</option>)}
        </select>
      </div>

      {/* Table grid */}
      {loading ? (
        <div className="spinner-wrap">
          <div className="spinner"></div>
          <span className="spinner-label">Fetching records...</span>
        </div>
      ) : leads.length === 0 ? (
        <div className="empty-state">
          <span className="empty-icon">📂</span>
          <div className="empty-title">No matching records found</div>
          <div className="empty-desc">Try modifying your query or reset filters.</div>
        </div>
      ) : (
        <>
          <div style={{ padding: '0 24px' }}>
            <div className="table-wrapper" style={{ border: 'none', borderRadius: '0' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th onClick={() => handleSort('name')}>Lead details{getSortIcon('name')}</th>
                    <th>Contact details</th>
                    <th onClick={() => handleSort('source')}>Source{getSortIcon('source')}</th>
                    <th onClick={() => handleSort('status')}>Status{getSortIcon('status')}</th>
                    <th>Assigned Agent</th>
                    <th onClick={() => handleSort('created_at')}>Created At{getSortIcon('created_at')}</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => (
                    <tr key={lead.id}>
                      <td>
                        <div className="cell-primary">{lead.name}</div>
                        <div className="cell-secondary">{lead.phone || 'No phone'}</div>
                      </td>
                      <td>
                        <div style={{ fontWeight: 500 }}>{lead.email}</div>
                      </td>
                      <td>
                        <span style={{ fontWeight: 500 }}>{lead.source}</span>
                      </td>
                      <td>
                        <span className={getBadgeClass(lead.status)}>{lead.status}</span>
                      </td>
                      <td>
                        {lead.assignee_name ? (
                          <div>
                            <div className="cell-primary">{lead.assignee_name}</div>
                            <div className="cell-secondary">{lead.assignee_email}</div>
                          </div>
                        ) : (
                          <span style={{ color: 'var(--neutral-400)', fontStyle: 'italic', fontSize: '12.5px' }}>Unassigned</span>
                        )}
                      </td>
                      <td>
                        <div className="cell-primary">{new Date(lead.created_at).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}</div>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end' }}>
                          <Link to={`/leads/${lead.id}`} className="btn btn-secondary btn-sm">
                            Details
                          </Link>
                          {(user.role === 'Admin' || user.role === 'Manager') && (
                            <>
                              <Link to={`/leads/${lead.id}/edit`} className="btn btn-secondary btn-sm" style={{ borderColor: 'var(--brand-primary-light)', color: 'var(--brand-primary)' }}>
                                Edit
                              </Link>
                              <button 
                                onClick={() => handleDelete(lead.id, lead.name)} 
                                className="btn btn-danger btn-sm"
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination Controls */}
          <div className="pagination-row">
            <span className="pagination-info">
              Showing {leads.length} of {pagination.totalItems} entries (Page {pagination.currentPage} of {pagination.totalPages})
            </span>
            <div className="pagination-controls">
              <button
                className="page-btn"
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                title="Previous Page"
              >
                ◀
              </button>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(pageNum => (
                <button
                  key={pageNum}
                  className={`page-btn ${page === pageNum ? 'active' : ''}`}
                  onClick={() => setPage(pageNum)}
                >
                  {pageNum}
                </button>
              ))}
              <button
                className="page-btn"
                onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
                disabled={page === pagination.totalPages}
                title="Next Page"
              >
                ▶
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default LeadList;
