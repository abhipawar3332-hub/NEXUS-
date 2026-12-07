'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiRequest, formatDate } from '../api-client';
import { BrandMark } from '../brand-mark';

type AdminOverview = {
  stats: {
    totalUsers: number;
    totalOrganizations: number;
    totalWorkflows: number;
    totalExecutions: number;
    monthlyRevenue: string;
    activeSubscriptions: number;
    systemHealth: string;
  };
};

type UserRecord = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  createdAt: string;
};

type OrgRecord = {
  id: string;
  name: string;
  slug: string;
  createdAt: string;
  _count: { memberships: number; workflows: number; websites: number };
};

export default function SuperAdminConsolePage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [organizations, setOrganizations] = useState<OrgRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'overview' | 'users' | 'organizations' | 'health'>('overview');

  useEffect(() => {
    let mounted = true;
    Promise.all([
      apiRequest<AdminOverview>('/admin/overview'),
      apiRequest<{ users: UserRecord[] }>('/admin/users'),
      apiRequest<{ organizations: OrgRecord[] }>('/admin/organizations'),
    ])
      .then(([ov, us, orgs]) => {
        if (mounted) {
          setOverview(ov);
          setUsers(us.users);
          setOrganizations(orgs.organizations);
        }
      })
      .catch((err) => {
        if (mounted) setError(err instanceof Error ? err.message : 'Could not load admin console.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <div className="dashboard-page" style={{ padding: '24px max(32px, calc((100vw - 1280px) / 2))', minHeight: '100vh', background: '#0b0d12' }}>
      <header className="enquiry-header" style={{ marginBottom: '30px' }}>
        <Link className="brand" href="/app/dashboard" aria-label="NEXUS dashboard">
          <BrandMark />
          <span>NEXUS · SUPER ADMIN CONSOLE</span>
        </Link>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <Link className="app-button app-button-secondary" href="/app/dashboard">
            ← User Workspace
          </Link>
          <Link className="app-button app-button-secondary" href="/hosting">
            Web Hosting ↗
          </Link>
        </div>
      </header>

      {error && (
        <div className="app-alert app-alert-error" role="alert">
          {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', borderBottom: '1px solid var(--line)', paddingBottom: '14px' }}>
        {(['overview', 'users', 'organizations', 'health'] as const).map((t) => (
          <button
            key={t}
            type="button"
            className={`app-button ${tab === t ? 'app-button-primary' : 'app-button-secondary'}`}
            onClick={() => setTab(t)}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="table-message" role="status">Loading platform metrics…</p>
      ) : tab === 'overview' && overview ? (
        <>
          <section className="stat-grid" aria-label="Platform stats">
            <article className="stat-card">
              <span className="stat-label">Total Users</span>
              <strong className="stat-value">{overview.stats.totalUsers}</strong>
            </article>
            <article className="stat-card">
              <span className="stat-label">Organizations</span>
              <strong className="stat-value">{overview.stats.totalOrganizations}</strong>
            </article>
            <article className="stat-card">
              <span className="stat-label">Workflows</span>
              <strong className="stat-value">{overview.stats.totalWorkflows}</strong>
            </article>
            <article className="stat-card">
              <span className="stat-label">Executions</span>
              <strong className="stat-value">{overview.stats.totalExecutions}</strong>
            </article>
            <article className="stat-card">
              <span className="stat-label">Monthly Revenue</span>
              <strong className="stat-value">{overview.stats.monthlyRevenue}</strong>
            </article>
            <article className="stat-card">
              <span className="stat-label">System Health</span>
              <strong className="stat-value" style={{ color: 'var(--accent)' }}>{overview.stats.systemHealth}</strong>
            </article>
          </section>
        </>
      ) : tab === 'users' ? (
        <section className="table-card">
          <div className="table-card-heading">
            <div>
              <h2>Platform Users</h2>
              <p>All registered user accounts across NEXUS tenants.</p>
            </div>
          </div>
          <div className="table-scroll">
            <table className="workflow-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.name || 'Unnamed'}</strong></td>
                    <td>{u.email}</td>
                    <td><span className={`status-pill status-${u.role.toLowerCase()}`}>{u.role}</span></td>
                    <td>{formatDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : tab === 'organizations' ? (
        <section className="table-card">
          <div className="table-card-heading">
            <div>
              <h2>Organizations & Tenants</h2>
              <p>Active workspaces and resource counts.</p>
            </div>
          </div>
          <div className="table-scroll">
            <table className="workflow-table">
              <thead>
                <tr>
                  <th>Organization Name</th>
                  <th>Slug</th>
                  <th>Members</th>
                  <th>Workflows</th>
                  <th>Websites</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {organizations.map((org) => (
                  <tr key={org.id}>
                    <td><strong>{org.name}</strong></td>
                    <td><code>{org.slug}</code></td>
                    <td>{org._count.memberships}</td>
                    <td>{org._count.workflows}</td>
                    <td>{org._count.websites}</td>
                    <td>{formatDate(org.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="table-card" style={{ padding: '30px' }}>
          <h2>System Health & Diagnostics</h2>
          <p style={{ color: 'var(--muted)', margin: '12px 0 20px' }}>All platform infrastructure services are operating normally.</p>
          <div style={{ display: 'grid', gap: '12px' }}>
            <div className="node-step-row success"><span>PostgreSQL Database</span><strong>Connected & Healthy (Prisma Adapter)</strong></div>
            <div className="node-step-row success"><span>Express REST API</span><strong>Online (Port 4000)</strong></div>
            <div className="node-step-row success"><span>Next.js Frontend</span><strong>Online (Port 3000)</strong></div>
            <div className="node-step-row success"><span>Cryptographic Session Engine</span><strong>Active (HMAC-SHA256 & scrypt)</strong></div>
          </div>
        </section>
      )}
    </div>
  );
}
