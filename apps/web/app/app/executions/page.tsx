'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { apiRequest, formatDate } from '../../api-client';
import { isDemoMode } from '../../demo-mode';

type Execution = {
  id: string;
  workflowId: string;
  workflowName: string;
  status: string;
  isTest: boolean;
  isDemo?: boolean;
  error: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  durationMs: number | null;
  stepCount: number;
};

type Workflow = { id: string; name: string };

export default function ExecutionsPage() {
  const [executions, setExecutions] = useState<Execution[]>([]);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [workflowId, setWorkflowId] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ workflows: Workflow[] }>('/workflows')
      .then(({ workflows: result }) => setWorkflows(result))
      .catch((cause: unknown) =>
        setError(
          cause instanceof Error ? cause.message : 'Could not load workflows.',
        ),
      );
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    const filters = new URLSearchParams();
    if (workflowId) filters.set('workflowId', workflowId);
    if (status) filters.set('status', status);
    apiRequest<{ executions: Execution[] }>(
      `/executions${filters.size ? `?${filters}` : ''}`,
    )
      .then(({ executions: result }) => {
        if (mounted) {
          setExecutions(result);
          setError('');
        }
      })
      .catch((cause: unknown) => {
        if (mounted)
          setError(
            cause instanceof Error
              ? cause.message
              : 'Could not load execution history.',
          );
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [workflowId, status]);

  return (
    <div className="dashboard-page">
      <section className="page-heading">
        <div>
          <span className="eyebrow app-eyebrow">
            <span /> RUN HISTORY
          </span>
          <h1>Executions</h1>
          <p>
            {isDemoMode
              ? 'Inspect simulated test runs and their evaluated steps.'
              : 'Inspect saved tests, live runs, and step results.'}
          </p>
        </div>
      </section>
      {error && (
        <div className="app-alert app-alert-error" role="alert">
          {error}
        </div>
      )}
      <section
        className="table-card"
        aria-labelledby="execution-history-heading"
      >
        <div className="table-card-heading">
          <div>
            <h2 id="execution-history-heading">Execution history</h2>
            <p>
              {isDemoMode
                ? 'Simulated runs saved in this browser'
                : 'Most recent 100 runs for your workspace'}
            </p>
          </div>
          <div className="execution-filters">
            <label htmlFor="workflow-filter">Workflow</label>
            <select
              id="workflow-filter"
              value={workflowId}
              onChange={(event) => setWorkflowId(event.target.value)}
            >
              <option value="">All workflows</option>
              {workflows.map((workflow) => (
                <option key={workflow.id} value={workflow.id}>
                  {workflow.name}
                </option>
              ))}
            </select>
            <label htmlFor="status-filter">Status</label>
            <select
              id="status-filter"
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="">All statuses</option>
              <option value="SUCCEEDED">Succeeded</option>
              <option value="FAILED">Failed</option>
              <option value="RUNNING">Running</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        </div>
        {loading ? (
          <p className="table-message" role="status">
            Loading execution history…
          </p>
        ) : executions.length === 0 ? (
          <div className="empty-state">
            <span className="empty-state-icon" aria-hidden="true">
              ↗
            </span>
            <h3>{error ? 'History unavailable' : 'No executions match'}</h3>
            <p>
              {error
                ? 'Check the API connection and retry.'
                : 'Run a test workflow or clear the filters.'}
            </p>
            <button
              className="app-button app-button-secondary"
              type="button"
              onClick={() => {
                setWorkflowId('');
                setStatus('');
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="workflow-table">
              <thead>
                <tr>
                  <th>Workflow</th>
                  <th>Mode</th>
                  <th>Status</th>
                  <th>Steps</th>
                  <th>Started</th>
                  <th>Duration</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {executions.map((execution) => (
                  <tr key={execution.id}>
                    <td>
                      <Link
                        className="workflow-name-link"
                        href={`/app/workflows/${execution.workflowId}`}
                      >
                        {execution.workflowName}
                      </Link>
                      {execution.error && (
                        <span className="workflow-description">
                          {execution.error}
                        </span>
                      )}
                    </td>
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
                    <td>
                      {formatDate(execution.startedAt ?? execution.createdAt)}
                    </td>
                    <td>
                      {execution.durationMs === null
                        ? '—'
                        : `${execution.durationMs} ms`}
                    </td>
                    <td>
                      <Link
                        className="table-open-link"
                        href={`/app/executions/${execution.id}`}
                      >
                        Details →
                      </Link>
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
