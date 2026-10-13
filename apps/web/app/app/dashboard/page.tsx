'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiRequest, formatDate } from '../../api-client';
import { isDemoMode } from '../../demo-mode';

type DashboardData = {
  stats: {
    totalWorkflows: number;
    activeWorkflows: number;
    succeededExecutions: number;
    failedExecutions: number;
  };
  workflows: Array<{
    id: string;
    name: string;
    description: string | null;
    status: string;
    triggerType: string;
    runs: number;
    updatedAt: string;
  }>;
  executions: Array<{
    id: string;
    workflowId: string;
    workflowName: string;
    status: string;
    isTest: boolean;
    isDemo?: boolean;
    createdAt: string;
    stepCount: number;
  }>;
};

type RecentEnquiry = {
  id: string;
  name: string;
  message: string;
  status: string;
  createdAt: string;
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [recentEnquiries, setRecentEnquiries] = useState<RecentEnquiry[]>([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [enquiryError, setEnquiryError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    apiRequest<DashboardData>('/dashboard')
      .then((result) => {
        if (mounted) setData(result);
      })
      .catch((cause: unknown) => {
        if (mounted)
          setError(
            cause instanceof Error
              ? cause.message
              : 'Dashboard could not be loaded.',
          );
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    apiRequest<{ user: { role: 'USER' | 'ADMIN' } }>('/auth/me')
      .then(async ({ user }) => {
        if (!mounted || user.role !== 'ADMIN') return;
        setIsAdmin(true);
        const result = await apiRequest<{ enquiries: RecentEnquiry[] }>(
          '/admin/enquiries',
        );
        if (mounted) setRecentEnquiries(result.enquiries.slice(0, 5));
      })
      .catch((cause: unknown) => {
        if (mounted) {
          setEnquiryError(
            cause instanceof Error
              ? cause.message
              : 'Could not load recent enquiries.',
          );
        }
      });
    return () => {
      mounted = false;
    };
  }, []);

  const stats = [
    {
      label: 'Total workflows',
      value: data?.stats.totalWorkflows,
      icon: '◇',
    },
    {
      label: 'Active workflows',
      value: data?.stats.activeWorkflows,
      icon: '◉',
    },
    {
      label: 'Successful test runs',
      value: data?.stats.succeededExecutions,
      icon: '✓',
    },
    {
      label: 'Failed test runs',
      value: data?.stats.failedExecutions,
      icon: '!',
    },
  ];

  return (
    <div className="dashboard-page">
      <section className="page-heading">
        <div>
          <span className="eyebrow app-eyebrow">
            <span /> YOUR WORKSPACE
          </span>
          <h1>Good to see you.</h1>
          <p>Build, test, and keep an eye on your workflows.</p>
        </div>
        <Link
          className="app-button app-button-primary"
          href="/app/workflows/new"
        >
          <span aria-hidden="true">＋</span> Create Workflow
        </Link>
      </section>

      {error && (
        <div className="app-alert app-alert-error" role="alert">
          {error}
        </div>
      )}

      <section className="stat-grid" aria-label="Workflow overview">
        {stats.map((stat, index) => (
          <article className="stat-card" key={stat.label}>
            <div className={`stat-icon stat-icon-${index}`} aria-hidden="true">
              {stat.icon}
            </div>
            <span className="stat-label">{stat.label}</span>
            <strong className="stat-value">
              {' '}
              {loading || !data ? '—' : stat.value}
            </strong>
            <span className="stat-note">
              {isDemoMode
                ? 'Simulated runs in this browser'
                : 'From saved executions'}
            </span>
          </article>
        ))}
      </section>

      <section
        className="table-card"
        aria-labelledby="recent-workflows-heading"
      >
        <div className="table-card-heading">
          <div>
            <h2 id="recent-workflows-heading">Recent workflows</h2>
            <p>
              {isDemoMode
                ? 'Drafts stored in this browser'
                : 'Workflow definitions in your workspace'}
            </p>
          </div>
          <Link className="table-open-link" href="/app/workflows">
            View all →
          </Link>
        </div>
        {loading ? (
          <p className="table-message" role="status">
            Loading workflows…
          </p>
        ) : data?.workflows.length ? (
          <div className="table-scroll">
            <table className="workflow-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Trigger</th>
                  <th>Status</th>
                  <th>Runs</th>
                  <th>Updated</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.workflows.map((workflow) => (
                  <tr key={workflow.id}>
                    <td>
                      <Link
                        className="workflow-name-link"
                        href={`/app/workflows/${workflow.id}`}
                      >
                        {workflow.name}
                      </Link>
                      <span className="workflow-description">
                        {workflow.description || 'No description'}
                      </span>
                    </td>
                    <td>{workflow.triggerType}</td>
                    <td>
                      <span
                        className={`status-pill status-${workflow.status.toLowerCase()}`}
                      >
                        <span />
                        {workflow.status.toLowerCase()}
                      </span>
                    </td>
                    <td>{workflow.runs}</td>
                    <td>{formatDate(workflow.updatedAt)}</td>
                    <td>
                      <Link
                        className="table-open-link"
                        href={`/app/workflows/${workflow.id}`}
                        aria-label={`Edit ${workflow.name}`}
                      >
                        →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-state-icon" aria-hidden="true">
              ◇
            </span>
            <h3>
              {error
                ? 'Workflows are unavailable'
                : 'Your first workflow starts here'}
            </h3>
            <p>
              {error
                ? 'Resolve the API connection and reload this page.'
                : 'Create and save a workflow to get started.'}
            </p>
            {!error && (
              <Link
                className="app-button app-button-secondary"
                href="/app/workflows/new"
              >
                Create your first workflow
              </Link>
            )}
          </div>
        )}
      </section>

      <section
        className="table-card recent-executions"
        aria-labelledby="recent-executions-heading"
      >
        <div className="table-card-heading">
          <div>
            <h2 id="recent-executions-heading">Recent executions</h2>
            <p>
              {isDemoMode
                ? 'Simulated results stored in this browser'
                : 'Tests and triggered runs saved in the database'}
            </p>
          </div>
          <Link className="table-open-link" href="/app/executions">
            Execution history →
          </Link>
        </div>
        {loading ? (
          <p className="table-message">Loading executions…</p>
        ) : data?.executions.length ? (
          <div className="table-scroll">
            <table className="workflow-table">
              <thead>
                <tr>
                  <th>Workflow</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Steps</th>
                  <th>Started</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.executions.map((execution) => (
                  <tr key={execution.id}>
                    <td>{execution.workflowName}</td>
                    <td>
                      {execution.isDemo
                        ? 'SIMULATED'
                        : execution.isTest
                          ? 'Test'
                          : 'Live'}
                    </td>
                    <td>
                      <span
                        className={`status-pill status-${execution.status.toLowerCase()}`}
                      >
                        <span />
                        {execution.status.toLowerCase()}
                      </span>
                    </td>
                    <td>{execution.stepCount}</td>
                    <td>{formatDate(execution.createdAt)}</td>
                    <td>
                      <Link
                        className="table-open-link"
                        href={`/app/executions/${execution.id}`}
                        aria-label="View execution"
                      >
                        →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="table-message">
            {error
              ? 'Execution history is unavailable.'
              : 'No executions yet. Test a workflow to see its saved results here.'}
          </p>
        )}
      </section>

      {isAdmin && (
        <section
          className="table-card recent-enquiries"
          aria-labelledby="recent-enquiries-heading"
        >
          <div className="table-card-heading">
            <div>
              <h2 id="recent-enquiries-heading">Recent enquiries</h2>
              <p>New customer requests visible to administrators.</p>
            </div>
            <Link className="table-open-link" href="/app/admin/enquiries">
              View inbox →
            </Link>
          </div>
          {enquiryError ? (
            <p className="table-message" role="alert">
              {enquiryError}
            </p>
          ) : recentEnquiries.length ? (
            <div className="table-scroll">
              <table className="workflow-table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Enquiry</th>
                    <th>Status</th>
                    <th>Submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {recentEnquiries.map((enquiry) => (
                    <tr key={enquiry.id}>
                      <td>{enquiry.name}</td>
                      <td className="enquiry-message-cell">
                        {enquiry.message}
                      </td>
                      <td>
                        <span
                          className={`status-pill status-${enquiry.status.toLowerCase()}`}
                        >
                          <span />
                          {enquiry.status.charAt(0) +
                            enquiry.status.slice(1).toLowerCase()}
                        </span>
                      </td>
                      <td>{formatDate(enquiry.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="table-message">No customer enquiries yet.</p>
          )}
        </section>
      )}
    </div>
  );
}
