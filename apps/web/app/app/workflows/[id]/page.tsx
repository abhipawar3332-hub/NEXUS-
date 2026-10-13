'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { apiRequest, ApiError, formatDate } from '../../../api-client';
import {
  validateWorkflowConnections,
  type WorkflowGraph,
  type WorkflowNodeDefinition,
} from '@nexus/shared';
import { isDemoMode } from '../../../demo-mode';

type SavedWorkflow = WorkflowGraph & {
  id: string;
  status: 'DRAFT' | 'ACTIVE';
  createdAt?: string;
  updatedAt?: string;
};

type ExecutionResult = {
  id: string;
  status: string;
  isTest: boolean;
  error: string | null;
  startedAt: string | null;
  finishedAt: string | null;
  steps: Array<{
    sequence: number;
    nodeKey: string;
    label: string;
    nodeType: string;
    status: string;
    input: Record<string, unknown>;
    output: unknown;
    error?: string;
  }>;
};

const actionTypes = [
  'action.save-lead',
  'action.update-data',
  'action.create-followup',
  'action.mock-notification',
] as const;
const conditionOperators = [
  'equals',
  'not-equals',
  'greater-than',
  'less-than',
  'contains',
  'exists',
] as const;

function displayType(type: string): string {
  return type.replaceAll('.', ' ').replaceAll('-', ' ');
}

function describeNode(type: string): string {
  const descriptions: Record<string, string> = {
    'trigger.manual': 'Starts when you manually run this workflow.',
    'trigger.form': 'Starts with submitted customer form data.',
    condition: 'Routes data according to the configured condition.',
    'action.save-lead': 'Stores validated customer details as a lead.',
    'action.update-data': 'Adds or updates a value in workflow data.',
    'action.create-followup': 'Creates a follow-up record for the workflow.',
    'action.mock-notification': 'Records a simulated notification outcome.',
  };
  return descriptions[type] ?? 'Configured workflow step.';
}

function nodeDefaults(
  type: WorkflowNodeDefinition['type'],
  key: string,
  position: number,
): WorkflowNodeDefinition {
  const label =
    type === 'condition'
      ? 'New condition'
      : type === 'action.save-lead'
        ? 'Save lead'
        : type === 'action.create-followup'
          ? 'Create follow-up'
          : type === 'action.mock-notification'
            ? 'Mock notification'
            : type === 'action.update-data'
              ? 'Update workflow data'
              : type === 'trigger.form'
                ? 'Customer form'
                : 'Manual start';
  const config =
    type === 'condition'
      ? { field: 'passengers', operator: 'greater-than', value: 0 }
      : type === 'action.update-data'
        ? { key: 'reviewed', value: true }
        : type === 'action.create-followup'
          ? { note: 'Follow up with this customer' }
          : {};
  return {
    key,
    type,
    label,
    config,
    positionX: 80,
    positionY: position * 140,
  };
}

export default function WorkflowEditorPage() {
  const params = useParams<{ id: string }>();
  const workflowId = decodeURIComponent(params.id);
  const [workflow, setWorkflow] = useState<SavedWorkflow | null>(null);
  const [savedGraph, setSavedGraph] = useState<WorkflowGraph | null>(null);
  const [selectedKey, setSelectedKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [execution, setExecution] = useState<ExecutionResult | null>(null);
  const [sample, setSample] = useState({
    name: 'Alex Morgan',
    phone: '+1 555 010 0010',
    origin: 'New York',
    destination: 'Lisbon',
    tripType: 'Leisure',
    passengers: '5',
    travelDate: '2027-06-15',
  });
  const [extraJson, setExtraJson] = useState('{}');
  const [edgeDraft, setEdgeDraft] = useState({
    sourceKey: '',
    targetKey: '',
    label: '',
  });

  const dirty = useMemo(
    () =>
      Boolean(workflow && savedGraph) &&
      JSON.stringify({
        name: workflow?.name,
        description: workflow?.description,
        nodes: workflow?.nodes,
        edges: workflow?.edges,
      }) !== JSON.stringify(savedGraph),
    [workflow, savedGraph],
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await apiRequest<{ workflow: SavedWorkflow }>(
        `/workflows/${encodeURIComponent(workflowId)}`,
      );
      setWorkflow(result.workflow);
      setSavedGraph({
        name: result.workflow.name,
        description: result.workflow.description,
        nodes: result.workflow.nodes,
        edges: result.workflow.edges,
      });
      setSelectedKey(result.workflow.nodes[0]?.key ?? '');
      setEdgeDraft({
        sourceKey: result.workflow.nodes[0]?.key ?? '',
        targetKey: result.workflow.nodes[1]?.key ?? '',
        label: '',
      });
      const trigger = result.workflow.nodes.find((node) =>
        node.type.startsWith('trigger.'),
      );
      const sampleInput = trigger?.config.sampleInput;
      if (typeof sampleInput === 'object' && sampleInput !== null) {
        const input = sampleInput as Record<string, unknown>;
        setSample((current) => ({
          ...current,
          ...Object.fromEntries(
            Object.entries(input).map(([key, value]) => [key, String(value)]),
          ),
        }));
      }
      setError('');
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not load this workflow.',
      );
    } finally {
      setLoading(false);
    }
  }, [workflowId]);

  useEffect(() => {
    void load();
  }, [load]);

  const selectedNode = workflow?.nodes.find((node) => node.key === selectedKey);
  const savedConnectionIssues = workflow
    ? validateWorkflowConnections(workflow)
    : [];

  function updateGraph(changes: Partial<WorkflowGraph>) {
    setWorkflow((current) => (current ? { ...current, ...changes } : current));
    setMessage('');
  }

  function updateNode(key: string, changes: Partial<WorkflowNodeDefinition>) {
    if (!workflow) return;
    updateGraph({
      nodes: workflow.nodes.map((node) =>
        node.key === key ? { ...node, ...changes } : node,
      ),
    });
  }

  function updateConfig(key: string, changes: Record<string, unknown>) {
    if (!selectedNode || selectedNode.key !== key) return;
    updateNode(key, {
      config: { ...selectedNode.config, ...changes },
    });
  }

  function addNode(type: WorkflowNodeDefinition['type']) {
    if (!workflow) return;
    const key = `node-${crypto.randomUUID().replaceAll('-', '').slice(0, 12)}`;
    const node = nodeDefaults(type, key, workflow.nodes.length);
    updateGraph({ nodes: [...workflow.nodes, node] });
    setSelectedKey(key);
    if (workflow.nodes.length > 0) {
      setEdgeDraft((current) => ({
        ...current,
        sourceKey: workflow.nodes[workflow.nodes.length - 1]?.key ?? '',
        targetKey: key,
      }));
    }
  }

  function removeNode(key: string) {
    if (!workflow) return;
    const nodes = workflow.nodes.filter((node) => node.key !== key);
    updateGraph({
      nodes,
      edges: workflow.edges.filter(
        (edge) => edge.sourceKey !== key && edge.targetKey !== key,
      ),
    });
    setSelectedKey(nodes[0]?.key ?? '');
  }

  function addEdge() {
    if (!workflow) return;
    const sourceKey = edgeDraft.sourceKey || workflow.nodes[0]?.key;
    const targetKey = edgeDraft.targetKey || workflow.nodes[1]?.key;
    if (!sourceKey || !targetKey) return;
    const edge = {
      sourceKey,
      targetKey,
      ...(edgeDraft.label.trim() ? { label: edgeDraft.label.trim() } : {}),
    };
    const connectionIssues = validateWorkflowConnections({
      nodes: workflow.nodes,
      edges: [...workflow.edges, edge],
    });
    if (connectionIssues.length > 0) {
      setError(connectionIssues.join(' '));
      return;
    }
    setError('');
    updateGraph({
      edges: [...workflow.edges, edge],
    });
  }

  async function save() {
    if (!workflow) return;
    setSaving(true);
    setError('');
    try {
      const { workflow: saved } = await apiRequest<{ workflow: SavedWorkflow }>(
        `/workflows/${encodeURIComponent(workflow.id)}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            name: workflow.name,
            description: workflow.description,
            nodes: workflow.nodes,
            edges: workflow.edges,
          }),
        },
      );
      setWorkflow(saved);
      setSavedGraph({
        name: saved.name,
        description: saved.description,
        nodes: saved.nodes,
        edges: saved.edges,
      });
      setMessage(
        isDemoMode
          ? 'Draft saved in this browser’s local demo storage.'
          : 'Workflow saved to PostgreSQL.',
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not save this workflow.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function activate(active: boolean) {
    if (!workflow) return;
    setError('');
    try {
      const result = await apiRequest<{
        workflow: { status: SavedWorkflow['status'] };
      }>(`/workflows/${encodeURIComponent(workflow.id)}/activate`, {
        method: 'POST',
        body: JSON.stringify({ active }),
      });
      setWorkflow({ ...workflow, status: result.workflow.status });
      setMessage(
        active
          ? isDemoMode
            ? 'Demo workflow activated locally. No external trigger was configured.'
            : 'Workflow activated. Form and manual triggers can now run it.'
          : isDemoMode
            ? 'Demo workflow deactivated locally.'
            : 'Workflow deactivated.',
      );
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : 'Could not update workflow status.',
      );
    }
  }

  async function run(mode: 'test' | 'trigger') {
    if (!workflow) return;
    let extraData: unknown;
    try {
      extraData = JSON.parse(extraJson);
    } catch {
      setError('Additional sample input must be valid JSON.');
      return;
    }
    if (
      typeof extraData !== 'object' ||
      extraData === null ||
      Array.isArray(extraData)
    ) {
      setError('Additional sample input must be a JSON object.');
      return;
    }
    const passengers = Number(sample.passengers);
    const phoneDigits = sample.phone.replace(/\D/g, '').length;
    const travelDate = sample.travelDate
      ? new Date(`${sample.travelDate}T00:00:00.000Z`)
      : null;
    const nextError = !sample.name.trim()
      ? 'Enter a customer name.'
      : !/^[+()\d\s.-]{7,30}$/.test(sample.phone.trim()) ||
          phoneDigits < 7 ||
          phoneDigits > 20
        ? 'Enter a valid phone number.'
        : !Number.isInteger(passengers) || passengers < 1 || passengers > 50
          ? 'Passenger count must be between 1 and 50.'
          : !sample.origin.trim() || !sample.destination.trim()
            ? 'Enter both a trip origin and destination.'
            : sample.travelDate &&
                (!/^\d{4}-\d{2}-\d{2}$/.test(sample.travelDate) ||
                  !travelDate ||
                  !Number.isFinite(travelDate.getTime()) ||
                  travelDate.toISOString().slice(0, 10) !== sample.travelDate)
              ? 'Enter a valid travel date.'
              : '';
    if (nextError) {
      setError(nextError);
      return;
    }
    setRunning(true);
    setError('');
    setMessage('');
    const triggerType =
      workflow.nodes.find((node) => node.type.startsWith('trigger.'))?.type ===
      'trigger.form'
        ? 'form'
        : 'manual';
    const input = {
      ...Object.fromEntries(Object.entries(extraData)),
      name: sample.name.trim(),
      phone: sample.phone.trim(),
      origin: sample.origin.trim(),
      destination: sample.destination.trim(),
      tripType: sample.tripType,
      passengers,
      ...(sample.travelDate ? { travelDate: sample.travelDate } : {}),
    };
    try {
      const result = await apiRequest<{ execution: ExecutionResult }>(
        mode === 'test'
          ? `/workflows/${encodeURIComponent(workflow.id)}/executions`
          : `/workflows/${encodeURIComponent(workflow.id)}/trigger`,
        {
          method: 'POST',
          body: JSON.stringify(
            mode === 'test'
              ? { mode: 'test', triggerType, input }
              : { triggerType, input },
          ),
        },
      );
      setExecution(result.execution);
      setMessage(
        result.execution.isTest
          ? isDemoMode
            ? 'Simulated test completed. No database writes or external notifications occurred.'
            : 'Test completed. Lead and follow-up actions were simulated; notification delivery remains mocked.'
          : isDemoMode
            ? 'Demo workflow triggered. All actions were simulated locally.'
            : 'Workflow triggered. Its validated customer record and execution steps were saved.',
      );
    } catch (cause) {
      if (cause instanceof ApiError) {
        const payload = cause.payload.execution as ExecutionResult | undefined;
        if (payload) setExecution(payload);
      }
      setError(
        cause instanceof Error ? cause.message : 'Workflow execution failed.',
      );
    } finally {
      setRunning(false);
    }
  }

  if (loading)
    return (
      <p className="table-message" role="status">
        Loading workflow…
      </p>
    );
  if (!workflow) {
    return (
      <div className="not-found-card">
        <span className="eyebrow app-eyebrow">
          <span /> WORKFLOW UNAVAILABLE
        </span>
        <h1>We couldn’t load that workflow.</h1>
        <p>{error || 'The workflow may have been archived.'}</p>
        <Link className="app-button app-button-primary" href="/app/workflows">
          Back to workflows
        </Link>
      </div>
    );
  }

  const isActive = workflow.status === 'ACTIVE';
  const triggerType = workflow.nodes.find((node) =>
    node.type.startsWith('trigger.'),
  )?.type;
  const statusClass = workflow.status.toLowerCase();

  return (
    <div className="editor-page">
      <div className="breadcrumbs">
        <Link href="/app/dashboard">Dashboard</Link>
        <span>/</span>
        <Link href="/app/workflows">Workflows</Link>
        <span>/</span>
        <span>{workflow.name}</span>
      </div>
      <section className="page-heading editor-heading">
        <div className="editor-title-group">
          <div>
            <span className="eyebrow app-eyebrow">
              <span /> WORKFLOW EDITOR
            </span>
            <h1>{workflow.name}</h1>
            <p>
              {dirty
                ? 'Unsaved changes'
                : 'Changes are saved in your workspace.'}
            </p>
          </div>
          <span className={`status-pill status-${statusClass}`}>
            <span />
            {workflow.status.toLowerCase()}
          </span>
        </div>
        <div className="editor-actions">
          <button
            className="app-button app-button-secondary"
            type="button"
            disabled={dirty || running || savedConnectionIssues.length > 0}
            onClick={() => run('test')}
          >
            {isDemoMode ? '▷ Run simulated test' : '▷ Test Workflow'}
          </button>
          <button
            className="app-button app-button-secondary"
            type="button"
            disabled={!dirty || saving}
            onClick={save}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button
            className="app-button app-button-primary"
            type="button"
            disabled={dirty || savedConnectionIssues.length > 0}
            onClick={() => activate(!isActive)}
          >
            {isDemoMode
              ? isActive
                ? 'Deactivate demo'
                : 'Activate demo'
              : isActive
                ? 'Deactivate'
                : 'Activate'}
          </button>
        </div>
      </section>
      {(error || message) && (
        <div
          className={`app-alert ${error ? 'app-alert-error' : 'app-alert-success'}`}
          role={error ? 'alert' : 'status'}
        >
          {error || message}
        </div>
      )}
      {savedConnectionIssues.length > 0 && (
        <div className="app-alert app-alert-error" role="alert">
          <strong>This saved workflow has invalid connections.</strong> Remove
          or reconnect the affected edges below, then save the workflow.
          <ul>
            {savedConnectionIssues.map((issue) => (
              <li key={issue}>{issue}</li>
            ))}
          </ul>
        </div>
      )}
      {dirty && (
        <div className="editor-demo-note">
          <span aria-hidden="true">◉</span> Unsaved changes must be saved before
          testing or activation.
        </div>
      )}

      <div className="editor-layout">
        <section className="canvas-card" aria-labelledby="canvas-heading">
          <div className="canvas-card-heading">
            <div>
              <span className="canvas-kicker">WORKFLOW GRAPH</span>
              <h2 id="canvas-heading">{workflow.name}</h2>
            </div>
            <span className="canvas-count">
              {workflow.nodes.length} nodes · {workflow.edges.length}{' '}
              connections
            </span>
          </div>
          <div className="editor-canvas graph-canvas">
            {workflow.nodes.length === 0 ? (
              <div className="canvas-empty">
                <p>Add a trigger to start this graph.</p>
              </div>
            ) : (
              workflow.nodes.map((node, index) => (
                <div className="graph-node-wrap" key={node.key}>
                  <button
                    type="button"
                    className={`canvas-step canvas-step-${node.type.startsWith('trigger.') ? 'trigger' : node.type === 'condition' ? 'condition' : 'action'}${selectedKey === node.key ? ' is-selected' : ''}`}
                    onClick={() => setSelectedKey(node.key)}
                    aria-pressed={selectedKey === node.key}
                  >
                    <span
                      className={`canvas-step-icon step-icon-${node.type.startsWith('trigger.') ? 'trigger' : node.type === 'condition' ? 'condition' : 'action'}`}
                      aria-hidden="true"
                    >
                      {node.type.startsWith('trigger.')
                        ? '↗'
                        : node.type === 'condition'
                          ? '◇'
                          : '✳'}
                    </span>
                    <span className="canvas-step-copy">
                      <span className="canvas-step-kind">
                        {displayType(node.type)}
                      </span>
                      <strong>{node.label}</strong>
                      <small>{describeNode(node.type)}</small>
                      <small>
                        {workflow.edges
                          .filter((edge) => edge.sourceKey === node.key)
                          .map(
                            (edge) =>
                              `${edge.label ? `${edge.label}: ` : ''}${workflow.nodes.find((item) => item.key === edge.targetKey)?.label ?? edge.targetKey}`,
                          )
                          .join(' · ') || 'End of path'}
                      </small>
                    </span>
                    <span className="canvas-step-select" aria-hidden="true">
                      ···
                    </span>
                  </button>
                  {index < workflow.nodes.length - 1 && (
                    <span className="editor-connector" aria-hidden="true">
                      <span />
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
          <div className="add-step-actions" aria-label="Add workflow node">
            <button
              type="button"
              className="add-step-button"
              onClick={() => addNode('trigger.manual')}
            >
              ＋ Add Manual Trigger
            </button>
            <button
              type="button"
              className="add-step-button"
              onClick={() => addNode('trigger.form')}
            >
              ＋ Add Form Trigger
            </button>
            <button
              type="button"
              className="add-step-button"
              onClick={() => addNode('condition')}
            >
              ＋ Add Condition
            </button>
            {actionTypes.map((type) => (
              <button
                type="button"
                className="add-step-button"
                key={type}
                onClick={() => addNode(type)}
              >
                ＋ Add {displayType(type)}
              </button>
            ))}
          </div>
          <div className="connection-editor">
            <h3>Connections</h3>
            {workflow.edges.map((edge, index) => (
              <div
                className="connection-row"
                key={`${edge.sourceKey}-${edge.targetKey}-${index}`}
              >
                <span>
                  {workflow.nodes.find((node) => node.key === edge.sourceKey)
                    ?.label ?? edge.sourceKey}
                </span>
                <span className="connection-arrow">
                  {edge.label ? `${edge.label} →` : '→'}
                </span>
                <span>
                  {workflow.nodes.find((node) => node.key === edge.targetKey)
                    ?.label ?? edge.targetKey}
                </span>
                <button
                  type="button"
                  className="table-text-button"
                  aria-label="Remove connection"
                  onClick={() =>
                    updateGraph({
                      edges: workflow.edges.filter(
                        (_, edgeIndex) => edgeIndex !== index,
                      ),
                    })
                  }
                >
                  Remove
                </button>
              </div>
            ))}
            {workflow.nodes.length > 1 && (
              <div className="connection-form">
                <label>
                  From
                  <select
                    value={edgeDraft.sourceKey || workflow.nodes[0]?.key || ''}
                    onChange={(event) =>
                      setEdgeDraft({
                        ...edgeDraft,
                        sourceKey: event.target.value,
                      })
                    }
                  >
                    {workflow.nodes.map((node) => (
                      <option
                        key={node.key}
                        value={node.key}
                        disabled={
                          node.key ===
                          (edgeDraft.sourceKey || workflow.nodes[0]?.key)
                        }
                      >
                        {node.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Branch label
                  <input
                    value={edgeDraft.label}
                    onChange={(event) =>
                      setEdgeDraft({ ...edgeDraft, label: event.target.value })
                    }
                    placeholder="true / false (condition)"
                  />
                </label>
                <label>
                  To
                  <select
                    value={edgeDraft.targetKey || workflow.nodes[1]?.key || ''}
                    onChange={(event) =>
                      setEdgeDraft({
                        ...edgeDraft,
                        targetKey: event.target.value,
                      })
                    }
                  >
                    {workflow.nodes.map((node) => (
                      <option key={node.key} value={node.key}>
                        {node.label}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="app-button app-button-secondary"
                  onClick={addEdge}
                >
                  Connect
                </button>
              </div>
            )}
          </div>
        </section>

        <aside className="config-card" aria-labelledby="config-heading">
          <div className="config-heading">
            <span className="canvas-kicker">CONFIGURATION</span>
            <h2 id="config-heading">
              {selectedNode
                ? displayType(selectedNode.type)
                : 'Workflow details'}
            </h2>
          </div>
          {selectedNode ? (
            <div className="config-fields">
              <div className="field-group">
                <label htmlFor="node-label">Node name</label>
                <input
                  id="node-label"
                  value={selectedNode.label}
                  maxLength={160}
                  onChange={(event) =>
                    updateNode(selectedNode.key, { label: event.target.value })
                  }
                />
              </div>
              {selectedNode.type.startsWith('trigger.') && (
                <div className="field-group">
                  <label htmlFor="trigger-type">Trigger type</label>
                  <select
                    id="trigger-type"
                    value={selectedNode.type}
                    onChange={(event) =>
                      updateNode(selectedNode.key, {
                        type: event.target
                          .value as WorkflowNodeDefinition['type'],
                      })
                    }
                  >
                    <option value="trigger.manual">Manual</option>
                    <option value="trigger.form">Customer form</option>
                  </select>
                </div>
              )}
              {selectedNode.type === 'trigger.form' && (
                <div className="field-group">
                  <label htmlFor="form-trigger-name">Form label</label>
                  <input
                    id="form-trigger-name"
                    value={String(selectedNode.config.formName ?? '')}
                    onChange={(event) =>
                      updateConfig(selectedNode.key, {
                        formName: event.target.value,
                      })
                    }
                  />
                </div>
              )}
              {selectedNode.type === 'condition' && (
                <>
                  <div className="field-group">
                    <label htmlFor="condition-field">Input field</label>
                    <input
                      id="condition-field"
                      value={String(selectedNode.config.field ?? '')}
                      onChange={(event) =>
                        updateConfig(selectedNode.key, {
                          field: event.target.value,
                        })
                      }
                      placeholder="passengers"
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor="condition-operator">Operator</label>
                    <select
                      id="condition-operator"
                      value={String(selectedNode.config.operator ?? 'exists')}
                      onChange={(event) => {
                        const operator = event.target.value;
                        const value = selectedNode.config.value;
                        const changes: Record<string, unknown> = { operator };
                        if (operator === 'contains') {
                          changes.value = String(value ?? '');
                        } else if (
                          operator === 'greater-than' ||
                          operator === 'less-than'
                        ) {
                          const number = Number(value);
                          changes.value = Number.isFinite(number) ? number : 0;
                        }
                        updateConfig(selectedNode.key, changes);
                      }}
                    >
                      {conditionOperators.map((operator) => (
                        <option key={operator} value={operator}>
                          {operator}
                        </option>
                      ))}
                    </select>
                  </div>
                  {selectedNode.config.operator !== 'exists' && (
                    <div className="field-group">
                      <label htmlFor="condition-value-type">Value type</label>
                      <select
                        id="condition-value-type"
                        value={
                          typeof selectedNode.config.value === 'number'
                            ? 'number'
                            : typeof selectedNode.config.value === 'boolean'
                              ? 'boolean'
                              : 'text'
                        }
                        onChange={(event) =>
                          updateConfig(selectedNode.key, {
                            value:
                              event.target.value === 'number'
                                ? 0
                                : event.target.value === 'boolean'
                                  ? true
                                  : '',
                          })
                        }
                      >
                        <option value="text">Text</option>
                        <option value="number">Number</option>
                        <option value="boolean">Boolean</option>
                      </select>
                    </div>
                  )}
                  {selectedNode.config.operator !== 'exists' &&
                    (typeof selectedNode.config.value === 'boolean' ? (
                      <div className="field-group">
                        <label htmlFor="condition-value">Compare value</label>
                        <select
                          id="condition-value"
                          value={String(selectedNode.config.value)}
                          onChange={(event) =>
                            updateConfig(selectedNode.key, {
                              value: event.target.value === 'true',
                            })
                          }
                        >
                          <option value="true">True</option>
                          <option value="false">False</option>
                        </select>
                      </div>
                    ) : (
                      <div className="field-group">
                        <label htmlFor="condition-value">Compare value</label>
                        <input
                          id="condition-value"
                          type={
                            typeof selectedNode.config.value === 'number'
                              ? 'number'
                              : 'text'
                          }
                          value={String(selectedNode.config.value ?? '')}
                          onChange={(event) =>
                            updateConfig(selectedNode.key, {
                              value:
                                typeof selectedNode.config.value === 'number'
                                  ? Number(event.target.value)
                                  : event.target.value,
                            })
                          }
                        />
                      </div>
                    ))}
                </>
              )}
              {selectedNode.type === 'action.update-data' && (
                <>
                  <div className="field-group">
                    <label htmlFor="update-key">Data key</label>
                    <input
                      id="update-key"
                      value={String(selectedNode.config.key ?? '')}
                      onChange={(event) =>
                        updateConfig(selectedNode.key, {
                          key: event.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="field-group">
                    <label htmlFor="update-value">Value</label>
                    <input
                      id="update-value"
                      value={String(selectedNode.config.value ?? '')}
                      onChange={(event) =>
                        updateConfig(selectedNode.key, {
                          value: event.target.value,
                        })
                      }
                    />
                  </div>
                </>
              )}
              {selectedNode.type === 'action.create-followup' && (
                <div className="field-group">
                  <label htmlFor="followup-note">Follow-up note</label>
                  <textarea
                    id="followup-note"
                    rows={4}
                    maxLength={1000}
                    value={String(selectedNode.config.note ?? '')}
                    onChange={(event) =>
                      updateConfig(selectedNode.key, {
                        note: event.target.value,
                      })
                    }
                  />
                </div>
              )}
              {selectedNode.type === 'action.mock-notification' && (
                <div className="field-group">
                  <label htmlFor="mock-label">
                    Simulated notification label
                  </label>
                  <input
                    id="mock-label"
                    value={String(selectedNode.config.label ?? '')}
                    onChange={(event) =>
                      updateConfig(selectedNode.key, {
                        label: event.target.value,
                      })
                    }
                  />
                  <span className="field-help">
                    No email or message is sent.
                  </span>
                </div>
              )}
              {selectedNode.type.startsWith('action.') && (
                <div className="field-group">
                  <label htmlFor="action-type">Action handler</label>
                  <select
                    id="action-type"
                    value={selectedNode.type}
                    onChange={(event) => {
                      const type = event.target
                        .value as (typeof actionTypes)[number];
                      updateNode(selectedNode.key, {
                        ...nodeDefaults(type, selectedNode.key, 0),
                        positionX: selectedNode.positionX,
                        positionY: selectedNode.positionY,
                      });
                    }}
                  >
                    {actionTypes.map((type) => (
                      <option key={type} value={type}>
                        {displayType(type)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <button
                className="remove-step-button"
                type="button"
                onClick={() => removeNode(selectedNode.key)}
              >
                Delete node
              </button>
            </div>
          ) : (
            <div className="config-fields">
              <div className="field-group">
                <label htmlFor="workflow-name">Workflow name</label>
                <input
                  id="workflow-name"
                  value={workflow.name}
                  maxLength={160}
                  onChange={(event) =>
                    updateGraph({ name: event.target.value })
                  }
                />
              </div>
              <div className="field-group">
                <label htmlFor="workflow-description">Description</label>
                <textarea
                  id="workflow-description"
                  rows={4}
                  value={workflow.description}
                  maxLength={1000}
                  onChange={(event) =>
                    updateGraph({ description: event.target.value })
                  }
                />
              </div>
            </div>
          )}
        </aside>
      </div>

      <section
        className="form-card test-input-card"
        aria-labelledby="test-input-heading"
      >
        <div className="form-section-heading">
          <span className="form-section-number">TEST</span>
          <div>
            <h2 id="test-input-heading">Customer enquiry input</h2>
            <p>
              {isDemoMode
                ? 'Sample values are evaluated locally only after you explicitly run a simulated test.'
                : 'Sample values are sent only when you explicitly test or trigger this workflow.'}
            </p>
          </div>
          <span className="preview-only-tag">SAMPLE DATA</span>
        </div>
        <div className="enquiry-fields">
          <div className="field-group">
            <label htmlFor="sample-customer">Customer name</label>
            <input
              id="sample-customer"
              required
              aria-invalid={!sample.name.trim()}
              value={sample.name}
              onChange={(event) =>
                setSample({ ...sample, name: event.target.value })
              }
            />
          </div>
          <details className="advanced-input">
            <summary>Additional sample JSON input</summary>
            <label htmlFor="sample-json">JSON object</label>
            <textarea
              id="sample-json"
              rows={5}
              spellCheck={false}
              value={extraJson}
              onChange={(event) => setExtraJson(event.target.value)}
            />
            <span className="field-help">
              Add scalar workflow fields such as studentName. Arrays and nested
              objects are not accepted.
            </span>
          </details>
          <div className="field-group">
            <label htmlFor="sample-phone">Phone</label>
            <input
              id="sample-phone"
              type="tel"
              required
              value={sample.phone}
              onChange={(event) =>
                setSample({ ...sample, phone: event.target.value })
              }
            />
          </div>
          <div className="field-group">
            <label htmlFor="sample-origin">Trip origin</label>
            <input
              id="sample-origin"
              required
              value={sample.origin}
              onChange={(event) =>
                setSample({ ...sample, origin: event.target.value })
              }
            />
          </div>
          <div className="field-group">
            <label htmlFor="sample-destination">Trip destination</label>
            <input
              id="sample-destination"
              required
              value={sample.destination}
              onChange={(event) =>
                setSample({ ...sample, destination: event.target.value })
              }
            />
          </div>
          <div className="field-group">
            <label htmlFor="sample-trip">Trip type</label>
            <select
              id="sample-trip"
              value={sample.tripType}
              onChange={(event) =>
                setSample({ ...sample, tripType: event.target.value })
              }
            >
              <option>Leisure</option>
              <option>Business</option>
              <option>Family</option>
              <option>Adventure</option>
            </select>
          </div>
          <div className="field-group">
            <label htmlFor="sample-passengers">Passenger count</label>
            <input
              id="sample-passengers"
              type="number"
              min={1}
              max={50}
              required
              value={sample.passengers}
              onChange={(event) =>
                setSample({ ...sample, passengers: event.target.value })
              }
            />
          </div>
          <div className="field-group">
            <label htmlFor="sample-travel-date">Travel date</label>
            <input
              id="sample-travel-date"
              type="date"
              required
              value={sample.travelDate}
              onChange={(event) =>
                setSample({ ...sample, travelDate: event.target.value })
              }
            />
          </div>
        </div>
        {isActive && !dirty && (
          <div className="editor-live-actions">
            <button
              className="app-button app-button-secondary"
              type="button"
              disabled={running || savedConnectionIssues.length > 0}
              onClick={() => run('trigger')}
            >
              {running
                ? 'Running…'
                : isDemoMode
                  ? 'Run simulated trigger'
                  : triggerType === 'trigger.form'
                    ? 'Submit customer enquiry'
                    : 'Run workflow now'}
            </button>
            <span>
              {isDemoMode
                ? 'Local demo run — all actions are simulated; no data leaves this browser.'
                : 'Live run — saves lead data; notifications remain simulated.'}
            </span>
          </div>
        )}
      </section>

      {execution && (
        <section
          className="table-card execution-result-card"
          aria-labelledby="test-result-heading"
        >
          <div className="table-card-heading">
            <div>
              <h2 id="test-result-heading">
                {execution.isTest ? 'Test result' : 'Execution result'}
              </h2>
              <p>
                Execution {execution.id} · started{' '}
                {formatDate(execution.startedAt)}
              </p>
            </div>
            <span
              className={`status-pill status-${execution.status.toLowerCase()}`}
            >
              <span />
              {execution.status.toLowerCase()}
            </span>
          </div>
          {execution.error && (
            <div className="app-alert app-alert-error" role="alert">
              {execution.error}
            </div>
          )}
          <ol className="execution-timeline">
            {execution.steps.map((step) => (
              <li
                key={`${step.sequence}-${step.nodeKey}`}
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
                  <strong>{step.label}</strong>
                  <span>
                    {displayType(step.nodeType)} · {step.status.toLowerCase()}
                  </span>
                  <pre>{JSON.stringify(step.output, null, 2)}</pre>
                  {step.error && <p className="field-error">{step.error}</p>}
                </div>
              </li>
            ))}
          </ol>
          <Link
            className="app-button app-button-quiet"
            href={`/app/executions/${execution.id}`}
          >
            Open saved execution →
          </Link>
        </section>
      )}

      <div className="editor-bottom-actions">
        <Link className="app-button app-button-quiet" href="/app/workflows">
          ← Back to workflows
        </Link>
        <div className="editor-actions">
          <button
            className="app-button app-button-secondary"
            type="button"
            disabled={dirty || running || savedConnectionIssues.length > 0}
            onClick={() => run('test')}
          >
            {isDemoMode ? 'Run simulated test' : 'Test Workflow'}
          </button>
          <button
            className="app-button app-button-primary"
            type="button"
            disabled={!dirty || saving}
            onClick={save}
          >
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
