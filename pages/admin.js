// pages/admin.js
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export default function Admin() {
  const [apps, setApps] = useState([]);
  const [editingApp, setEditingApp] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState(null);

  useEffect(() => {
    loadPendingApps();
  }, []);

  const loadPendingApps = async () => {
    try {
      const { data, error } = await supabase
        .from('apps')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      setApps(data || []);
    } catch (error) {
      console.error('Error loading apps:', error);
    }
  };

  const syncRAWGData = async () => {
    setSyncing(true);
    setSyncResult(null);
    
    try {
      const response = await fetch('/api/sync-games', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_API_SECRET}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();
      
      if (response.ok) {
        setSyncResult({ success: true, ...result });
        loadPendingApps(); // Reload apps after sync
      } else {
        setSyncResult({ success: false, error: result.error });
      }
    } catch (error) {
      setSyncResult({ success: false, error: error.message });
    } finally {
      setSyncing(false);
    }
  };

  const approveApp = async (appId) => {
    try {
      const { error } = await supabase
        .from('apps')
        .update({ is_approved: true })
        .eq('id', appId);
      
      if (error) throw error;
      loadPendingApps();
    } catch (error) {
      console.error('Error approving app:', error);
    }
  };

  const deleteApp = async (appId) => {
    if (!confirm('Are you sure you want to delete this app?')) return;
    
    try {
      const { error } = await supabase
        .from('apps')
        .delete()
        .eq('id', appId);
      
      if (error) throw error;
      loadPendingApps();
    } catch (error) {
      console.error('Error deleting app:', error);
    }
  };

  const updateRequirements = async (appId, requirements) => {
    try {
      const { error } = await supabase
        .from('apps')
        .update({ min_requirements: requirements })
        .eq('id', appId);
      
      if (error) throw error;
      setEditingApp(null);
      loadPendingApps();
    } catch (error) {
      console.error('Error updating requirements:', error);
    }
  };

  const pendingApps = apps.filter(app => !app.is_approved);
  const approvedApps = apps.filter(app => app.is_approved);

  return (
    <div className="admin-container">
      <h1>Admin Panel</h1>
      
      <div className="admin-controls">
        <button 
          onClick={syncRAWGData} 
          disabled={syncing}
          className="sync-button"
        >
          {syncing ? 'Syncing...' : 'Sync RAWG Data'}
        </button>
        
        {syncResult && (
          <div className={`sync-result ${syncResult.success ? 'success' : 'error'}`}>
            {syncResult.success ? (
              `Sync successful! Added: ${syncResult.added}, Updated: ${syncResult.updated}`
            ) : (
              `Sync failed: ${syncResult.error}`
            )}
          </div>
        )}
      </div>

      <div className="tabs">
        <div className="tab-content">
          <h2>Pending Approvals ({pendingApps.length})</h2>
          <AppsList 
            apps={pendingApps}
            onApprove={approveApp}
            onEdit={setEditingApp}
            onDelete={deleteApp}
            editingApp={editingApp}
            onSaveRequirements={updateRequirements}
          />
        </div>

        <div className="tab-content">
          <h2>Approved Apps ({approvedApps.length})</h2>
          <AppsList 
            apps={approvedApps}
            onApprove={approveApp}
            onEdit={setEditingApp}
            onDelete={deleteApp}
            editingApp={editingApp}
            onSaveRequirements={updateRequirements}
            showApprove={false}
          />
        </div>
      </div>

      <style jsx>{`
        .admin-container {
          max-width: 1200px;
          margin: 0 auto;
          padding: 2rem;
          min-height: 100vh;
          background: #f5f5f5;
        }
        
        .admin-controls {
          margin-bottom: 2rem;
          padding: 1rem;
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        
        .sync-button {
          padding: 0.75rem 1.5rem;
          background: #4299e1;
          color: white;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 1rem;
        }
        
        .sync-button:disabled {
          background: #a0aec0;
          cursor: not-allowed;
        }
        
        .sync-result {
          margin-top: 1rem;
          padding: 0.75rem;
          border-radius: 4px;
          font-weight: bold;
        }
        
        .sync-result.success {
          background: #c6f6d5;
          color: #22543d;
        }
        
        .sync-result.error {
          background: #fed7d7;
          color: #742a2a;
        }
        
        .tabs {
          display: grid;
          gap: 2rem;
        }
        
        .tab-content {
          background: white;
          padding: 1.5rem;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
      `}</style>
    </div>
  );
}

function AppsList({ apps, onApprove, onEdit, onDelete, editingApp, onSaveRequirements, showApprove = true }) {
  if (apps.length === 0) {
    return <p>No apps found.</p>;
  }

  return (
    <div className="apps-list">
      {apps.map(app => (
        <div key={app.id} className="app-item">
          <div className="app-header">
            <h3>{app.name}</h3>
            <span className="metacritic-score">
              {app.metacritic || 'N/A'}
            </span>
          </div>
          
          <img 
            src={app.background_image} 
            alt={app.name}
            className="app-image"
          />
          
          <p className="app-description">
            {app.description?.substring(0, 150)}...
          </p>
          
          <div className="app-details">
            <div><strong>Released:</strong> {app.released || 'Unknown'}</div>
            <div><strong>Platforms:</strong> {app.platforms?.join(', ') || 'Unknown'}</div>
            <div><strong>Genres:</strong> {app.genres?.join(', ') || 'Unknown'}</div>
          </div>
          
          {app.min_requirements && Object.keys(app.min_requirements).length > 0 && (
            <div className="requirements">
              <strong>Minimum Requirements:</strong>
              <ul>
                {Object.entries(app.min_requirements).map(([key, value]) => (
                  <li key={key}><strong>{key}:</strong> {value}</li>
                ))}
              </ul>
            </div>
          )}
          
          <div className="app-actions">
            {showApprove && (
              <button 
                onClick={() => onApprove(app.id)}
                className="approve-btn"
              >
                Approve
              </button>
            )}
            <button 
              onClick={() => onEdit(app)}
              className="edit-btn"
            >
              Edit Requirements
            </button>
            <button 
              onClick={() => onDelete(app.id)}
              className="delete-btn"
            >
              Delete
            </button>
          </div>
          
          {editingApp?.id === app.id && (
            <RequirementsEditor 
              app={app}
              onSave={onSaveRequirements}
              onCancel={() => onEdit(null)}
            />
          )}
        </div>
      ))}

      <style jsx>{`
        .apps-list {
          display: grid;
          gap: 1.5rem;
        }
        
        .app-item {
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 1.5rem;
        }
        
        .app-header {
          display: flex;
          justify-content: between;
          align-items: center;
          margin-bottom: 1rem;
        }
        
        .app-header h3 {
          margin: 0;
          flex: 1;
        }
        
        .metacritic-score {
          background: #${app.metacritic >= 75 ? '66cc33' : app.metacritic >= 50 ? 'ffcc33' : 'ff0000'};
          color: white;
          padding: 0.25rem 0.5rem;
          border-radius: 4px;
          font-weight: bold;
        }
        
        .app-image {
          width: 100%;
          height: 200px;
          object-fit: cover;
          border-radius: 4px;
          margin-bottom: 1rem;
        }
        
        .app-description {
          color: #718096;
          margin-bottom: 1rem;
          line-height: 1.5;
        }
        
        .app-details {
          margin-bottom: 1rem;
          font-size: 0.9rem;
        }
        
        .app-details div {
          margin-bottom: 0.25rem;
        }
        
        .requirements {
          margin-bottom: 1rem;
          font-size: 0.9rem;
        }
        
        .requirements ul {
          margin: 0.5rem 0;
          padding-left: 1.5rem;
        }
        
        .requirements li {
          margin-bottom: 0.25rem;
        }
        
        .app-actions {
          display: flex;
          gap: 0.5rem;
          flex-wrap: wrap;
        }
        
        .approve-btn {
          background: #48bb78;
          color: white;
        }
        
        .edit-btn {
          background: #4299e1;
          color: white;
        }
        
        .delete-btn {
          background: #f56565;
          color: white;
        }
        
        .app-actions button {
          padding: 0.5rem 1rem;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 0.9rem;
        }
      `}</style>
    </div>
  );
}

function RequirementsEditor({ app, onSave, onCancel }) {
  const [requirements, setRequirements] = useState(app.min_requirements || {});

  const requirementFields = [
    { key: 'os', label: 'Operating System', placeholder: 'Windows 10, macOS 11.0, etc.' },
    { key: 'processor', label: 'Processor', placeholder: 'Intel Core i5-7500, AMD Ryzen 5 1600, etc.' },
    { key: 'memory', label: 'Memory', placeholder: '8 GB RAM' },
    { key: 'graphics', label: 'Graphics', placeholder: 'NVIDIA GeForce GTX 1060, AMD Radeon RX 580, etc.' },
    { key: 'storage', label: 'Storage', placeholder: '50 GB available space' },
    { key: 'directx', label: 'DirectX', placeholder: 'Version 11' },
    { key: 'network', label: 'Network', placeholder: 'Broadband Internet connection' },
    { key: 'sound', label: 'Sound Card', placeholder: 'DirectX compatible' }
  ];

  return (
    <div className="requirements-editor">
      <h4>Edit Requirements for {app.name}</h4>
      
      <div className="requirements-form">
        {requirementFields.map(field => (
          <div key={field.key} className="form-field">
            <label>{field.label}:</label>
            <input
              placeholder={field.placeholder}
              value={requirements[field.key] || ''}
              onChange={e => setRequirements({
                ...requirements,
                [field.key]: e.target.value
              })}
            />
          </div>
        ))}
      </div>
      
      <div className="editor-actions">
        <button onClick={() => onSave(app.id, requirements)}>Save Requirements</button>
        <button onClick={onCancel}>Cancel</button>
      </div>

      <style jsx>{`
        .requirements-editor {
          margin-top: 1rem;
          padding: 1rem;
          background: #f7fafc;
          border-radius: 4px;
          border: 1px solid #e2e8f0;
        }
        
        .requirements-editor h4 {
          margin-bottom: 1rem;
          color: #2d3748;
        }
        
        .requirements-form {
          display: grid;
          gap: 0.75rem;
        }
        
        .form-field {
          display: grid;
          grid-template-columns: 150px 1fr;
          align-items: center;
          gap: 1rem;
        }
        
        .form-field label {
          font-weight: 600;
          color: #4a5568;
        }
        
        .form-field input {
          padding: 0.5rem;
          border: 1px solid #cbd5e0;
          border-radius: 4px;
          font-size: 0.9rem;
        }
        
        .editor-actions {
          display: flex;
          gap: 0.5rem;
          margin-top: 1rem;
        }
        
        .editor-actions button {
          padding: 0.5rem 1rem;
          border: none;
          border-radius: 4px;
          cursor: pointer;
          font-size: 0.9rem;
        }
        
        .editor-actions button:first-child {
          background: #48bb78;
          color: white;
        }
        
        .editor-actions button:last-child {
          background: #a0aec0;
          color: white;
        }
      `}</style>
    </div>
  );
}