'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiRequest, formatDate } from '../api-client';
import { BrandMark } from '../brand-mark';

type WebsiteItem = {
  id: string;
  name: string;
  domain: string;
  status: string;
  templateName: string;
  createdAt: string;
  deployments: Array<{ id: string; status: string; url: string; buildLogs: string; createdAt: string }>;
};

type HostingProject = {
  id: string;
  name: string;
  storageUsedMb: number;
  bandwidthGb: number;
  plan: string;
};

export default function WebHostingPage() {
  const [websites, setWebsites] = useState<WebsiteItem[]>([]);
  const [project, setProject] = useState<HostingProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [newSiteName, setNewSiteName] = useState('');
  const [newDomain, setNewDomain] = useState('');
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState('');

  const loadHosting = () => {
    setLoading(true);
    Promise.all([
      apiRequest<{ websites: WebsiteItem[] }>('/hosting/websites'),
      apiRequest<{ project: HostingProject }>('/hosting/projects'),
    ])
      .then(([ws, pr]) => {
        setWebsites(ws.websites);
        setProject(pr.project);
        setError('');
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load hosting data.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadHosting();
  }, []);

  async function createWebsite(e: React.FormEvent) {
    e.preventDefault();
    if (!newSiteName.trim() || !newDomain.trim()) return;
    setCreating(true);
    setError('');
    setMessage('');
    try {
      await apiRequest('/hosting/websites', {
        method: 'POST',
        body: JSON.stringify({ name: newSiteName.trim(), domain: newDomain.trim() }),
      });
      setNewSiteName('');
      setNewDomain('');
      setMessage('Website deployed successfully!');
      loadHosting();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not deploy website.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="dashboard-page" style={{ padding: '24px max(32px, calc((100vw - 1280px) / 2))', minHeight: '100vh', background: '#0b0d12' }}>
      <header className="enquiry-header" style={{ marginBottom: '30px' }}>
        <Link className="brand" href="/app/dashboard" aria-label="NEXUS dashboard">
          <BrandMark />
          <span>NEXUS · WEB HOSTING CONTROL CENTER</span>
        </Link>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <Link className="app-button app-button-secondary" href="/app/dashboard">
            ← User Workspace
          </Link>
        </div>
      </header>

      {error && (
        <div className="app-alert app-alert-error" role="alert">
          {error}
        </div>
      )}
      {message && (
        <div className="app-alert app-alert-success" role="status">
          {message}
        </div>
      )}

      {project && (
        <section className="stat-grid" aria-label="Hosting resource usage" style={{ marginBottom: '30px' }}>
          <article className="stat-card">
            <span className="stat-label">Hosting Plan</span>
            <strong className="stat-value">{project.plan}</strong>
          </article>
          <article className="stat-card">
            <span className="stat-label">Storage Used</span>
            <strong className="stat-value">{project.storageUsedMb} MB</strong>
          </article>
          <article className="stat-card">
            <span className="stat-label">Bandwidth (Monthly)</span>
            <strong className="stat-value">{project.bandwidthGb} GB</strong>
          </article>
          <article className="stat-card">
            <span className="stat-label">Active Websites</span>
            <strong className="stat-value">{websites.length}</strong>
          </article>
        </section>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '24px' }}>
        <section className="table-card">
          <div className="table-card-heading">
            <div>
              <h2>My Websites & Deployments</h2>
              <p>Managed hosting environments and live preview URLs.</p>
            </div>
          </div>
          {loading ? (
            <p className="table-message">Loading websites…</p>
          ) : websites.length === 0 ? (
            <div className="empty-state">
              <h3>No websites deployed yet</h3>
              <p>Deploy your first site using the form on the right.</p>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="workflow-table">
                <thead>
                  <tr>
                    <th>Site Name</th>
                    <th>Domain</th>
                    <th>Status</th>
                    <th>Latest Deployment</th>
                  </tr>
                </thead>
                <tbody>
                  {websites.map((site) => (
                    <tr key={site.id}>
                      <td><strong>{site.name}</strong></td>
                      <td>
                        <a href={`https://${site.domain}`} target="_blank" rel="noreferrer" className="workflow-name-link">
                          {site.domain} ↗
                        </a>
                      </td>
                      <td><span className="status-pill status-succeeded"><span />{site.status}</span></td>
                      <td>{site.deployments[0] ? formatDate(site.deployments[0].createdAt) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="form-card" style={{ padding: '24px', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: '12px', height: 'fit-content' }}>
          <div className="form-section-heading">
            <div>
              <h2>Deploy New Website</h2>
              <p>Instantly spin up a hosted static or dynamic web project.</p>
            </div>
          </div>
          <form onSubmit={createWebsite} style={{ display: 'grid', gap: '16px', marginTop: '16px' }}>
            <div className="field-group">
              <label htmlFor="site-name">Project Name</label>
              <input
                id="site-name"
                required
                placeholder="Marketing Landing Page"
                value={newSiteName}
                onChange={(e) => setNewSiteName(e.target.value)}
              />
            </div>
            <div className="field-group">
              <label htmlFor="site-domain">Custom Domain</label>
              <input
                id="site-domain"
                required
                placeholder="my-project.nexus.local"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
              />
            </div>
            <button className="app-button app-button-primary" type="submit" disabled={creating}>
              {creating ? 'Deploying…' : 'Deploy Website'}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
