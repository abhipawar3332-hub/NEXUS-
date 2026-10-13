import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  executeWorkflow,
  redactForLogs,
  validateWorkflowGraph,
} from '../src/workflow-engine.js';
import {
  validateWorkflowConnections,
  workflowGraphInputSchema,
  workflowGraphSchema,
  type WorkflowGraph,
} from '@nexus/shared';

function makeGraph(): WorkflowGraph {
  return {
    name: 'Customer enquiry',
    description: '',
    nodes: [
      {
        key: 'start',
        type: 'trigger.form',
        label: 'Form submission',
        config: {},
        positionX: 0,
        positionY: 0,
      },
      {
        key: 'check',
        type: 'condition',
        label: 'Has passengers',
        config: { field: 'passengers', operator: 'greater-than', value: 0 },
        positionX: 0,
        positionY: 100,
      },
      {
        key: 'save',
        type: 'action.save-lead',
        label: 'Save lead',
        config: {},
        positionX: 0,
        positionY: 200,
      },
      {
        key: 'skip',
        type: 'action.mock-notification',
        label: 'Skip notice',
        config: {},
        positionX: 200,
        positionY: 200,
      },
    ],
    edges: [
      { sourceKey: 'start', targetKey: 'check' },
      { sourceKey: 'check', targetKey: 'save', label: 'true' },
      { sourceKey: 'check', targetKey: 'skip', label: 'false' },
    ],
  };
}

describe('workflow execution engine', () => {
  it('accepts valid connected workflows', () => {
    const graph = makeGraph();
    assert.deepEqual(validateWorkflowGraph(graph), []);
  });

  it('rejects self-connections with an actionable message', async () => {
    const graph = makeGraph();
    graph.edges.push({ sourceKey: 'check', targetKey: 'check' });
    assert.deepEqual(validateWorkflowConnections(graph), [
      'A node cannot connect to itself. Select a different target node.',
    ]);
    assert.ok(
      validateWorkflowGraph(graph).some((issue) =>
        issue.includes('Select a different target node'),
      ),
    );
    assert.equal(workflowGraphSchema.safeParse(graph).success, true);
    assert.ok(
      workflowGraphInputSchema
        .safeParse(graph)
        .error?.issues.some((issue) =>
          issue.message.includes('Select a different target node'),
        ),
    );
    await assert.rejects(
      executeWorkflow(graph, {}, 'form', {
        'action.save-lead': async () => ({ saved: true }),
        'action.mock-notification': async () => ({ simulated: true }),
      }),
      /A node cannot connect to itself\. Select a different target node\./,
    );
  });

  it('rejects connections to nonexistent nodes', () => {
    const graph = makeGraph();
    graph.edges.push({
      sourceKey: 'missing-source',
      targetKey: 'missing-target',
    });
    assert.deepEqual(validateWorkflowConnections(graph), [
      'Connection source "missing-source" does not match an existing node.',
      'Connection target "missing-target" does not match an existing node.',
    ]);
    assert.equal(workflowGraphSchema.safeParse(graph).success, true);
    assert.equal(workflowGraphInputSchema.safeParse(graph).success, false);
    assert.ok(
      validateWorkflowGraph(graph).some((issue) =>
        issue.includes('does not match an existing node'),
      ),
    );
  });

  it('rejects loops without rejecting valid condition branches', () => {
    const graph = makeGraph();
    assert.deepEqual(validateWorkflowConnections(graph), []);
    assert.deepEqual(validateWorkflowGraph(graph), []);
    assert.ok(
      validateWorkflowGraph({
        ...graph,
        nodes: graph.nodes.filter((node) => !node.type.startsWith('action.')),
        edges: graph.edges.filter(
          (edge) =>
            !graph.nodes.some(
              (node) =>
                node.key === edge.sourceKey && node.type.startsWith('action.'),
            ) &&
            !graph.nodes.some(
              (node) =>
                node.key === edge.targetKey && node.type.startsWith('action.'),
            ),
        ),
      }).some((issue) => issue.includes('at least one action')),
    );
    graph.edges.push({ sourceKey: 'save', targetKey: 'check' });
    assert.ok(
      validateWorkflowGraph(graph).some((issue) => issue.includes('loops')),
    );
  });

  it('traverses the matching condition branch and redacts customer data', async () => {
    const graph = makeGraph();
    const result = await executeWorkflow(
      graph,
      {
        name: 'Sample Customer',
        phone: '+1 555 010 0010',
        tripType: 'Leisure',
        passengers: 2,
      },
      'form',
      {
        'action.save-lead': async () => ({ saved: false, simulated: true }),
        'action.mock-notification': async () => ({ simulated: true }),
      },
    );
    assert.deepEqual(
      result.steps.map(({ nodeKey }) => nodeKey),
      ['start', 'check', 'save'],
    );
    assert.equal(result.steps[0]?.input.phone, '[REDACTED]');
    assert.equal(
      (
        redactForLogs({ nested: { email: 'person@example.test' } }) as {
          nested: { email: string };
        }
      ).nested.email,
      '[REDACTED]',
    );
  });

  it('takes the false branch when a condition is not met', async () => {
    const result = await executeWorkflow(
      makeGraph(),
      { passengers: 0 },
      'form',
      {
        'action.save-lead': async () => ({ saved: true }),
        'action.mock-notification': async () => ({ simulated: true }),
      },
    );
    assert.deepEqual(
      result.steps.map(({ nodeKey }) => nodeKey),
      ['start', 'check', 'skip'],
    );
  });

  it('successfully tests a three-step travel customer enquiry workflow', async () => {
    const graph: WorkflowGraph = {
      name: 'Travel customer enquiry',
      description: 'Validate passenger count and simulate saving a lead.',
      nodes: [
        {
          key: 'start',
          type: 'trigger.form',
          label: 'Customer enquiry',
          config: {},
          positionX: 0,
          positionY: 0,
        },
        {
          key: 'passengers',
          type: 'condition',
          label: 'Check passenger count',
          config: { field: 'passengers', operator: 'greater-than', value: 0 },
          positionX: 0,
          positionY: 100,
        },
        {
          key: 'save-lead',
          type: 'action.save-lead',
          label: 'Save travel lead',
          config: {},
          positionX: 0,
          positionY: 200,
        },
      ],
      edges: [
        { sourceKey: 'start', targetKey: 'passengers' },
        {
          sourceKey: 'passengers',
          targetKey: 'save-lead',
          label: 'true',
        },
      ],
    };
    const result = await executeWorkflow(
      graph,
      {
        name: 'Synthetic Customer',
        phone: '+1 555 010 0010',
        tripType: 'Leisure',
        passengers: 2,
      },
      'form',
      {
        'action.save-lead': async () => ({
          saved: false,
          simulated: true,
        }),
      },
    );

    assert.deepEqual(
      result.steps.map(({ nodeKey, status }) => ({ nodeKey, status })),
      [
        { nodeKey: 'start', status: 'SUCCEEDED' },
        { nodeKey: 'passengers', status: 'SUCCEEDED' },
        { nodeKey: 'save-lead', status: 'SUCCEEDED' },
      ],
    );
    assert.deepEqual(result.steps[1]?.output, { matched: true });
    assert.deepEqual(result.steps[2]?.output, {
      saved: false,
      simulated: true,
    });
  });

  it('tests a travel lead over 10 passengers and executes the follow-up branch', async () => {
    const graph: WorkflowGraph = {
      name: 'Large travel enquiry',
      description: '',
      nodes: [
        {
          key: 'start',
          type: 'trigger.form',
          label: 'Travel enquiry form',
          config: {},
          positionX: 0,
          positionY: 0,
        },
        {
          key: 'valid-passengers',
          type: 'condition',
          label: 'Validate passenger count',
          config: { field: 'passengers', operator: 'greater-than', value: 0 },
          positionX: 0,
          positionY: 100,
        },
        {
          key: 'save-lead',
          type: 'action.save-lead',
          label: 'Save lead',
          config: {},
          positionX: 0,
          positionY: 200,
        },
        {
          key: 'large-group',
          type: 'condition',
          label: 'Check if group exceeds 10',
          config: { field: 'passengers', operator: 'greater-than', value: 10 },
          positionX: 0,
          positionY: 300,
        },
        {
          key: 'create-follow-up',
          type: 'action.create-followup',
          label: 'Create follow-up task',
          config: { note: 'Contact the large travel group.' },
          positionX: 0,
          positionY: 400,
        },
        {
          key: 'standard-enquiry',
          type: 'action.mock-notification',
          label: 'Simulated standard enquiry notice',
          config: { label: 'Standard enquiry' },
          positionX: 300,
          positionY: 400,
        },
      ],
      edges: [
        { sourceKey: 'start', targetKey: 'valid-passengers' },
        {
          sourceKey: 'valid-passengers',
          targetKey: 'save-lead',
          label: 'true',
        },
        {
          sourceKey: 'valid-passengers',
          targetKey: 'standard-enquiry',
          label: 'false',
        },
        { sourceKey: 'save-lead', targetKey: 'large-group' },
        {
          sourceKey: 'large-group',
          targetKey: 'create-follow-up',
          label: 'true',
        },
        {
          sourceKey: 'large-group',
          targetKey: 'standard-enquiry',
          label: 'false',
        },
      ],
    };
    let leadSaved = false;
    let followUpCreated = false;
    const result = await executeWorkflow(
      graph,
      {
        name: 'Taylor Traveller',
        phone: '+1 555 010 0123',
        origin: 'New York',
        destination: 'Lisbon',
        tripType: 'Family',
        passengers: 12,
      },
      'form',
      {
        'action.save-lead': async () => {
          leadSaved = true;
          return { saved: true, simulated: true };
        },
        'action.create-followup': async () => {
          followUpCreated = true;
          return { created: true, simulated: true };
        },
        'action.mock-notification': async () => ({
          simulated: true,
          message: 'No external notification sent.',
        }),
      },
    );

    assert.deepEqual(validateWorkflowGraph(graph), []);
    assert.equal(leadSaved, true);
    assert.equal(followUpCreated, true);
    assert.deepEqual(
      result.steps.map(({ nodeKey }) => nodeKey),
      [
        'start',
        'valid-passengers',
        'save-lead',
        'large-group',
        'create-follow-up',
      ],
    );
    assert.deepEqual(result.steps[3]?.output, { matched: true });
    assert.deepEqual(result.steps[4]?.output, {
      created: true,
      simulated: true,
    });
  });

  it('records an explicit failed step when an allowlisted action fails', async () => {
    await assert.rejects(
      executeWorkflow(
        makeGraph(),
        {
          name: 'Sample Customer',
          phone: '+1 555 010 0010',
          tripType: 'Leisure',
          passengers: 2,
        },
        'form',
        {
          'action.save-lead': async () => {
            throw new Error('internal database detail');
          },
          'action.mock-notification': async () => ({ simulated: true }),
        },
      ),
      (error: unknown) => {
        assert.equal(error instanceof Error, true);
        if (!(error instanceof Error) || !('steps' in error)) return false;
        const steps = error.steps as Array<{
          status: string;
          error?: string;
        }>;
        assert.equal(steps.at(-1)?.status, 'FAILED');
        assert.equal(
          steps.at(-1)?.error,
          'This workflow step could not be completed.',
        );
        assert.equal(error.message.includes('internal database detail'), false);
        return true;
      },
    );
  });
});
