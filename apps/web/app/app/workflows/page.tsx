'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { apiRequest, formatDate } from '../../api-client';
import { isDemoMode } from '../../demo-mode';

type WorkflowSummary = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  triggerType: string;
  runs: number;
  updatedAt: string;
};

export default function WorkflowsPage() {
  const [workflows, setWorkflows] = useState<WorkflowSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  const load = useCallback(() => {
    setLoading(true);
    apiRequest<{ workflows: WorkflowSummary[] }>('/workflows')
      .then(({ workflows: result }) => {
        setWorkflows(result);
        setError('');
      })
      .catch((cause: unknown) => {
        setError(
          cause instanceof Error ? cause.message : 'Could not load workflows.',
        );
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => load(), [load, refresh]);

  async function archive(workflow: WorkflowSummary) {
    if (
      !window.confirm(
        `Archive "${workflow.name}"? Execution history will be retained.`,
      )
    )
      return;
    try {
      await apiRequest(`/workflows/${workflow.id}`, { method: 'DELETE' });
      setRefresh((value) => value + 1);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : 'Could not archive workflow.',
      );
    }
  }

  return (
    <div className="dashboard-page">
      <section className="page-heading">
        <div>
          <span className="eyebrow app-eyebrow">
            <span /> WORKSPACE
          </span>
          <h1>Workflows</h1>
          <p>
            {isDemoMode
              ? 'Create and edit workflow drafts stored in this browser.'
              : 'Create, configure, and manage your saved automation graphs.'}
          </p>
        </div>
        <Link
          className="app-button app-button-primary"
          href="/app/workflows/new"
        >
          ＋ Create Workflow
        </Link>
      </section>
      {error && (
        <div className="app-alert app-alert-error" role="alert">
          {error}
        </div>
      )}
      <section className="table-card" aria-labelledby="workflows-heading">
        <div className="table-card-heading">
          <div>
            <h2 id="workflows-heading">All workflows</h2>
            <p>
              {isDemoMode
                ? 'Local demo drafts stored in this browser only'
                : 'Stored in your NEXUS workspace'}
            </p>
          </div>
        </div>
        {loading ? (
          <p className="table-message" role="status">
            Loading workflows…
          </p>
        ) : workflows.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon" aria-hidden="true">
              ◇
            </span>
            <h3>{error ? 'Could not load workflows' : 'No workflows yet'}</h3>
            <p>
              {error
                ? 'Check the API connection, then retry.'
                : 'Create a workflow to get started.'}
            </p>
            {error ? (
              <button
                className="app-button app-button-secondary"
                type="button"
                onClick={() => setRefresh((value) => value + 1)}
              >
                Retry
              </button>
            ) : (
              <Link
                className="app-button app-button-secondary"
                href="/app/workflows/new"
              >
                Create workflow
              </Link>
            )}
          </div>
        ) : (
          <div className="table-scroll">
            <table className="workflow-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Trigger</th>
                  <th>Status</th>
                  <th>Executions</th>
                  <th>Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {workflows.map((workflow) => (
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
                    <td className="table-actions">
                      <Link
                        className="table-open-link"
                        href={`/app/workflows/${workflow.id}`}
                      >
                        Edit
                      </Link>
                      <button
                        className="table-text-button"
                        type="button"
                        onClick={() => archive(workflow)}
                      >
                        Archive
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
