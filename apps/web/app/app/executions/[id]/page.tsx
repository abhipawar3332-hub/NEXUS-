'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { apiRequest, formatDate } from '../../../api-client';
import { isDemoMode } from '../../../demo-mode';

type ExecutionDetail = {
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
  steps: Array<{
    id: string;
    sequence: number;
    label: string;
    type: string;
    status: string;
    input: unknown;
    output: unknown;
    error: string | null;
    startedAt: string | null;
    finishedAt: string | null;
  }>;
};

export default function ExecutionDetailPage() {
  const params = useParams<{ id: string }>();
  const [execution, setExecution] = useState<ExecutionDetail | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    apiRequest<{ execution: ExecutionDetail }>(
      `/executions/${encodeURIComponent(params.id)}`,
    )
      .then(({ execution: result }) => {
        if (mounted) setExecution(result);
      })
      .catch((cause: unknown) => {
        if (mounted)
          setError(
            cause instanceof Error
              ? cause.message
              : 'Could not load execution details.',
          );
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [params.id]);

  if (loading)
    return (
      <p className="table-message" role="status">
        Loading execution…
      </p>
    );
  if (!execution)
    return (
      <div className="not-found-card">
        <h1>Execution unavailable</h1>
        <p>{error || 'This execution could not be found.'}</p>
        <Link className="app-button app-button-primary" href="/app/executions">
          Back to history
        </Link>
      </div>
    );

  return (
    <div className="dashboard-page">
      <div className="breadcrumbs">
        <Link href="/app/executions">Executions</Link>
        <span>/</span>
        <span>{execution.id}</span>
      </div>
      <section className="page-heading">
        <div>
          <span className="eyebrow app-eyebrow">
            <span />{' '}
            {execution.isDemo
              ? 'SIMULATED RUN'
              : execution.isTest
                ? 'TEST RUN'
                : 'LIVE RUN'}
          </span>
          <h1>{execution.workflowName}</h1>
          <p>Execution {execution.id}</p>
        </div>
        <Link
          className="app-button app-button-secondary"
          href={`/app/workflows/${execution.workflowId}`}
        >
          Open workflow
        </Link>
      </section>
      <section className="execution-overview">
        <article>
          <span>Status</span>
          <strong
            className={`status-pill status-${execution.status.toLowerCase()}`}
          >
            <span />
            {execution.status.toLowerCase()}
          </strong>
        </article>
        <article>
          <span>Started</span>
          <strong>
            {formatDate(execution.startedAt ?? execution.createdAt)}
          </strong>
        </article>
        <article>
          <span>Finished</span>
          <strong>{formatDate(execution.finishedAt)}</strong>
        </article>
        <article>
          <span>Duration</span>
          <strong>
            {execution.durationMs === null ? '—' : `${execution.durationMs} ms`}
          </strong>
        </article>
      </section>
      {execution.isTest && (
        <div className="editor-demo-note">
          <span aria-hidden="true">◉</span> Test execution — lead and follow-up
          side effects were simulated; notification delivery is always mocked.
        </div>
      )}
      {isDemoMode && (
        <div className="editor-demo-note">
          <span aria-hidden="true">◉</span> Browser demo record — workflow
          results are simulated locally and are not PostgreSQL or production
          executions.
        </div>
      )}
      {execution.error && (
        <div className="app-alert app-alert-error" role="alert">
          {execution.error}
        </div>
      )}
      <section
        className="table-card execution-detail-card"
        aria-labelledby="timeline-heading"
      >
        <div className="table-card-heading">
          <div>
            <h2 id="timeline-heading">Step timeline</h2>
            <p>{execution.steps.length} recorded workflow steps</p>
          </div>
        </div>
        {execution.steps.length ? (
          <ol className="execution-timeline">
            {execution.steps.map((step) => (
              <li
                key={step.id}
                className={`execution-step execution-step-${step.status.toLowerCase()}`}
              >
                <span className="execution-step-marker">
                  {step.status === 'SUCCEEDED'
                    ? '✓'
                    : step.status === 'FAILED'
                      ? '!'
                      : '·'}
                </span>
                <div>
                  <strong>
                    {step.sequence}. {step.label}
                  </strong>
                  <span>
                    {step.type.replaceAll('.', ' ')} ·{' '}
                    {step.status.toLowerCase()} · {formatDate(step.startedAt)}
                  </span>
                  <h3>Result</h3>
                  <pre>{JSON.stringify(step.output, null, 2)}</pre>
                  {step.error && <p className="field-error">{step.error}</p>}
                  <details>
                    <summary>Redacted step input</summary>
                    <pre>{JSON.stringify(step.input, null, 2)}</pre>
                  </details>
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="table-message">
            This execution did not reach a workflow step.
          </p>
        )}
      </section>
    </div>
  );
}
