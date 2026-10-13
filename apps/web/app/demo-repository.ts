import {
  validateWorkflowConnections,
  workflowGraphInputSchema,
  type WorkflowGraph,
  type WorkflowInput,
  type WorkflowNodeDefinition,
} from '@nexus/shared';

type DemoWorkflow = WorkflowGraph & {
  id: string;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  createdAt: string;
  updatedAt: string;
};

type DemoStep = {
  id: string;
  sequence: number;
  nodeKey: string;
  label: string;
  nodeType: string;
  type: string;
  status: 'SUCCEEDED' | 'FAILED' | 'SKIPPED';
  input: Record<string, unknown>;
  output: unknown;
  error: string | null;
  startedAt: string;
  finishedAt: string;
};

type DemoExecution = {
  id: string;
  workflowId: string;
  workflowName: string;
  status: 'SUCCEEDED' | 'FAILED';
  isTest: boolean;
  isDemo: true;
  error: string | null;
  createdAt: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  steps: DemoStep[];
};

type DemoState = {
  profile: { email: string; name: string };
  workflows: DemoWorkflow[];
  executions: DemoExecution[];
};

type DemoResponse = {
  handled: boolean;
  status: number;
  payload: Record<string, unknown>;
};

const storageKey = 'nexus.local-demo.v1';

function id(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `demo-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  );
}

function now(): string {
  return new Date().toISOString();
}

function node(
  key: string,
  type: WorkflowNodeDefinition['type'],
  label: string,
  config: Record<string, unknown>,
  positionY: number,
): WorkflowNodeDefinition {
  return { key, type, label, config, positionX: 80, positionY };
}

function travelGraph(): WorkflowGraph {
  return {
    name: 'Travel customer enquiry',
    description: 'Validate, capture, and follow up on a travel enquiry.',
    nodes: [
      node(
        'start',
        'trigger.form',
        'Validate enquiry input',
        {
          formName: 'Customer enquiry',
          sampleInput: {
            name: 'Alex Morgan',
            phone: '+1 555 010 0010',
            origin: 'New York',
            destination: 'Lisbon',
            tripType: 'Leisure',
            passengers: 5,
            travelDate: '2027-06-15',
          },
        },
        0,
      ),
      node('save-lead', 'action.save-lead', 'Save validated lead', {}, 140),
      node(
        'passengers',
        'condition',
        'Check passenger count',
        {
          field: 'passengers',
          operator: 'greater-than',
          value: 3,
        },
        280,
      ),
      node(
        'follow-up',
        'action.create-followup',
        'Create follow-up',
        {
          note: 'Contact this customer about their group travel enquiry.',
        },
        420,
      ),
      node(
        'standard-enquiry',
        'action.mock-notification',
        'Simulate standard enquiry notice',
        {
          label: 'Standard enquiry received',
        },
        420,
      ),
    ],
    edges: [
      { sourceKey: 'start', targetKey: 'save-lead' },
      { sourceKey: 'save-lead', targetKey: 'passengers' },
      { sourceKey: 'passengers', targetKey: 'follow-up', label: 'true' },
      {
        sourceKey: 'passengers',
        targetKey: 'standard-enquiry',
        label: 'false',
      },
    ],
  };
}

function leadFollowupGraph(): WorkflowGraph {
  return {
    name: 'Lead follow-up',
    description: 'Capture a lead and create a simulated next-step reminder.',
    nodes: [
      node(
        'start',
        'trigger.form',
        'New lead form',
        {
          sampleInput: {
            name: 'Jamie Lee',
            phone: '+1 555 010 0133',
            origin: 'Boston',
            destination: 'Reykjavik',
            tripType: 'Adventure',
            passengers: 2,
            travelDate: '2027-08-10',
          },
        },
        0,
      ),
      node('save-lead', 'action.save-lead', 'Save lead', {}, 140),
      node(
        'follow-up',
        'action.create-followup',
        'Create follow-up',
        {
          note: 'Contact this lead to discuss their enquiry.',
        },
        280,
      ),
    ],
    edges: [
      { sourceKey: 'start', targetKey: 'save-lead' },
      { sourceKey: 'save-lead', targetKey: 'follow-up' },
    ],
  };
}

function studentGraph(): WorkflowGraph {
  return {
    name: 'Student registration',
    description: 'Check the registration details and simulate a confirmation.',
    nodes: [
      node(
        'start',
        'trigger.form',
        'Student registration form',
        {
          sampleInput: {
            studentName: 'Taylor Student',
            programme: 'Computer Science',
          },
        },
        0,
      ),
      node(
        'student-name',
        'condition',
        'Check student name',
        {
          field: 'studentName',
          operator: 'exists',
        },
        140,
      ),
      node(
        'mark-reviewed',
        'action.update-data',
        'Mark registration',
        {
          key: 'registrationStatus',
          value: 'submitted',
        },
        280,
      ),
      node(
        'notice',
        'action.mock-notification',
        'Simulate confirmation',
        {
          label: 'Student registration received',
        },
        420,
      ),
    ],
    edges: [
      { sourceKey: 'start', targetKey: 'student-name' },
      { sourceKey: 'student-name', targetKey: 'mark-reviewed', label: 'true' },
      { sourceKey: 'student-name', targetKey: 'notice', label: 'false' },
      { sourceKey: 'mark-reviewed', targetKey: 'notice' },
    ],
  };
}

function initialState(): DemoState {
  const createdAt = now();
  return {
    profile: { email: 'demo@nexus.local', name: 'NEXUS Demo' },
    workflows: [travelGraph(), leadFollowupGraph(), studentGraph()].map(
      (graph) => ({
        ...graph,
        id: id(),
        status: 'DRAFT',
        createdAt,
        updatedAt: createdAt,
      }),
    ),
    executions: [],
  };
}

function readState(): DemoState {
  const stored = window.localStorage.getItem(storageKey);
  if (!stored) {
    const state = initialState();
    writeState(state);
    return state;
  }
  try {
    const state = JSON.parse(stored) as DemoState;
    if (
      !state ||
      !Array.isArray(state.workflows) ||
      !Array.isArray(state.executions) ||
      !state.profile
    ) {
      throw new Error('The stored demo workspace has an invalid structure.');
    }
    return state;
  } catch (error) {
    throw new Error(
      `Could not read browser demo data: ${error instanceof Error ? error.message : 'invalid stored data'}`,
    );
  }
}

function writeState(state: DemoState): void {
  window.localStorage.setItem(storageKey, JSON.stringify(state));
}

function parseBody(init: RequestInit): Record<string, unknown> {
  if (typeof init.body !== 'string' || init.body.length === 0) return {};
  try {
    const body: unknown = JSON.parse(init.body);
    return typeof body === 'object' && body !== null && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function error(
  status: number,
  message: string,
  issues?: string[],
): DemoResponse {
  return {
    handled: true,
    status,
    payload: {
      error: message,
      ...(issues
        ? { issues: issues.map((issue) => ({ message: issue })) }
        : {}),
    },
  };
}

function validateGraph(graph: WorkflowGraph): string[] {
  const issues = validateWorkflowConnections(graph);
  const triggers = graph.nodes.filter((item) =>
    item.type.startsWith('trigger.'),
  );
  if (triggers.length !== 1)
    issues.push('A workflow must have exactly one trigger.');
  if (!graph.nodes.some((item) => item.type.startsWith('action.'))) {
    issues.push('A workflow must contain at least one action.');
  }
  const nodes = new Set(graph.nodes.map((item) => item.key));
  const outgoing = new Map<string, WorkflowGraph['edges']>();
  const incoming = new Map<string, number>();
  for (const edge of graph.edges) {
    if (!nodes.has(edge.sourceKey) || !nodes.has(edge.targetKey)) continue;
    outgoing.set(edge.sourceKey, [
      ...(outgoing.get(edge.sourceKey) ?? []),
      edge,
    ]);
    incoming.set(edge.targetKey, (incoming.get(edge.targetKey) ?? 0) + 1);
  }
  for (const item of graph.nodes) {
    if (item.type !== 'condition') continue;
    if (typeof item.config.field !== 'string' || !item.config.field.trim()) {
      issues.push(`Condition "${item.label}" needs a data field.`);
    }
    const branches = outgoing.get(item.key) ?? [];
    if (branches.length > 2)
      issues.push(`Condition "${item.label}" can have at most two branches.`);
    if (
      branches.length === 2 &&
      (!branches.some((edge) => edge.label?.toLowerCase() === 'true') ||
        !branches.some((edge) => edge.label?.toLowerCase() === 'false'))
    ) {
      issues.push(
        `Both branches from "${item.label}" must be labelled true and false.`,
      );
    }
  }
  if (issues.length > 0 || !triggers[0]) return [...new Set(issues)];
  const reached = new Set<string>();
  const queue = [triggers[0].key];
  while (queue.length) {
    const key = queue.shift();
    if (!key || reached.has(key)) continue;
    reached.add(key);
    for (const edge of outgoing.get(key) ?? []) queue.push(edge.targetKey);
  }
  if (reached.size !== graph.nodes.length)
    issues.push('Every node must be reachable from the trigger.');
  const ready = graph.nodes
    .filter((item) => (incoming.get(item.key) ?? 0) === 0)
    .map((item) => item.key);
  let visitedCount = 0;
  while (ready.length) {
    const key = ready.pop();
    if (!key) continue;
    visitedCount += 1;
    for (const edge of outgoing.get(key) ?? []) {
      const remaining = (incoming.get(edge.targetKey) ?? 0) - 1;
      incoming.set(edge.targetKey, remaining);
      if (remaining === 0) ready.push(edge.targetKey);
    }
  }
  if (visitedCount !== graph.nodes.length)
    issues.push('Workflow connections cannot contain loops.');
  return [...new Set(issues)];
}

function fieldValue(data: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((value, part) => {
    if (typeof value !== 'object' || value === null) return undefined;
    return (value as Record<string, unknown>)[part];
  }, data);
}

function conditionMatches(
  config: Record<string, unknown>,
  data: Record<string, unknown>,
): boolean {
  if (typeof config.field !== 'string') return false;
  const actual = fieldValue(data, config.field);
  const expected = config.value;
  switch (config.operator) {
    case 'exists':
      return actual !== undefined && actual !== null && actual !== '';
    case 'equals':
      return actual === expected;
    case 'not-equals':
      return actual !== expected;
    case 'greater-than':
      return (
        typeof actual === 'number' &&
        typeof expected === 'number' &&
        actual > expected
      );
    case 'less-than':
      return (
        typeof actual === 'number' &&
        typeof expected === 'number' &&
        actual < expected
      );
    case 'contains':
      return (
        typeof actual === 'string' &&
        typeof expected === 'string' &&
        actual.includes(expected)
      );
    default:
      return false;
  }
}

function redact(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redact);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      /password|secret|token|authorization|cookie|phone|email|name|travel.?date/i.test(
        key,
      )
        ? '[REDACTED]'
        : redact(item),
    ]),
  );
}

function runDemoExecution(
  state: DemoState,
  workflow: DemoWorkflow,
  input: WorkflowInput,
  isTest: boolean,
): DemoExecution {
  const startedAt = now();
  const startClock = Date.now();
  const steps: DemoStep[] = [];
  let errorMessage: string | null = null;
  const issues = validateGraph(workflow);
  const trigger = workflow.nodes.find((item) =>
    item.type.startsWith('trigger.'),
  );
  if (issues.length) errorMessage = issues.join(' ');
  else if (!trigger) errorMessage = 'A workflow must have exactly one trigger.';

  const nodes = new Map(workflow.nodes.map((item) => [item.key, item]));
  const outgoing = new Map<string, WorkflowGraph['edges']>();
  for (const edge of workflow.edges) {
    outgoing.set(edge.sourceKey, [
      ...(outgoing.get(edge.sourceKey) ?? []),
      edge,
    ]);
  }
  const data: Record<string, unknown> = { ...input };
  const queue = trigger ? [trigger.key] : [];
  const visited = new Set<string>();
  while (!errorMessage && queue.length > 0) {
    if (steps.length >= 30) {
      errorMessage = 'Workflow exceeded the 30-step demo execution limit.';
      break;
    }
    const key = queue.shift();
    if (!key || visited.has(key)) continue;
    visited.add(key);
    const current = nodes.get(key);
    if (!current) {
      errorMessage = 'A connection points to a node that no longer exists.';
      break;
    }
    const stepStarted = now();
    let output: unknown = { accepted: true, simulated: true };
    let matched: boolean | undefined;
    if (current.type === 'condition') {
      matched = conditionMatches(current.config, data);
      output = { matched };
    } else if (current.type === 'action.save-lead') {
      if (
        typeof data.name !== 'string' ||
        !data.name.trim() ||
        typeof data.phone !== 'string' ||
        !data.phone.trim() ||
        typeof data.passengers !== 'number' ||
        data.passengers < 1
      ) {
        errorMessage =
          'Lead action needs a name, phone number, and at least one passenger.';
      } else {
        output = {
          saved: false,
          simulated: true,
          message: 'Lead save simulated; no database write occurred.',
        };
      }
    } else if (current.type === 'action.update-data') {
      if (typeof current.config.key !== 'string') {
        errorMessage = 'Update-data action needs a configured key.';
      } else {
        data[current.config.key] = current.config.value;
        output = { updated: current.config.key, simulated: true };
      }
    } else if (current.type === 'action.create-followup') {
      if (
        typeof current.config.note !== 'string' ||
        !current.config.note.trim()
      ) {
        errorMessage = 'Follow-up action needs a note.';
      } else {
        output = { created: false, simulated: true, note: current.config.note };
      }
    } else if (current.type === 'action.mock-notification') {
      output = {
        simulated: true,
        message: 'Simulated notification only; no external message was sent.',
        label: current.config.label ?? current.label,
      };
    }
    steps.push({
      id: id(),
      sequence: steps.length + 1,
      nodeKey: current.key,
      label: current.label,
      nodeType: current.type,
      type: current.type,
      status: errorMessage ? 'FAILED' : 'SUCCEEDED',
      input: redact(data) as Record<string, unknown>,
      output: errorMessage ? null : redact(output),
      error: errorMessage,
      startedAt: stepStarted,
      finishedAt: now(),
    });
    if (errorMessage) break;
    const edges = outgoing.get(current.key) ?? [];
    if (current.type === 'condition') {
      const branch = edges.find(
        (edge) => edge.label?.toLowerCase() === String(matched),
      );
      if (branch) queue.push(branch.targetKey);
      else if (edges.length === 1 && matched && edges[0])
        queue.push(edges[0].targetKey);
    } else {
      for (const edge of edges) queue.push(edge.targetKey);
    }
  }
  const finishedAt = now();
  const execution: DemoExecution = {
    id: id(),
    workflowId: workflow.id,
    workflowName: workflow.name,
    status: errorMessage ? 'FAILED' : 'SUCCEEDED',
    isTest,
    isDemo: true,
    error: errorMessage,
    createdAt: startedAt,
    startedAt,
    finishedAt,
    durationMs: Math.max(1, Date.now() - startClock),
    steps,
  };
  state.executions.unshift(execution);
  writeState(state);
  return execution;
}

function workflowSummary(state: DemoState, workflow: DemoWorkflow) {
  return {
    id: workflow.id,
    name: workflow.name,
    description: workflow.description,
    status: workflow.status,
    triggerType:
      workflow.nodes
        .find((item) => item.type.startsWith('trigger.'))
        ?.type.replace('trigger.', '') ?? 'Unset',
    runs: state.executions.filter((run) => run.workflowId === workflow.id)
      .length,
    updatedAt: workflow.updatedAt,
  };
}

export function dispatchDemoRequest(
  path: string,
  init: RequestInit = {},
): DemoResponse {
  if (typeof window === 'undefined')
    return { handled: false, status: 0, payload: {} };
  const url = new URL(path, window.location.origin);
  const route = url.pathname.replace(/^\/api/, '');
  const method = (init.method ?? 'GET').toUpperCase();
  const body = parseBody(init);
  const state = readState();

  if (route === '/auth/me' && method === 'GET') {
    return {
      handled: true,
      status: 200,
      payload: { user: state.profile, organizationId: 'local-demo' },
    };
  }
  if (
    (route === '/auth/login' || route === '/auth/register') &&
    method === 'POST'
  ) {
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const name =
      typeof body.name === 'string' && body.name.trim()
        ? body.name.trim()
        : email.split('@')[0] || 'Demo User';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return error(400, 'Enter a valid email address.');
    if (
      typeof body.password !== 'string' ||
      body.password.length < (route.endsWith('register') ? 10 : 1)
    ) {
      return error(
        400,
        route.endsWith('register')
          ? 'Use a password with at least 10 characters.'
          : 'Enter your password.',
      );
    }
    state.profile = { email, name };
    writeState(state);
    return {
      handled: true,
      status: route.endsWith('register') ? 201 : 200,
      payload: { user: state.profile, demo: true },
    };
  }
  if (route === '/auth/logout' && method === 'POST') {
    return { handled: true, status: 200, payload: { ok: true, demo: true } };
  }
  if (route === '/settings' && method === 'GET') {
    return {
      handled: true,
      status: 200,
      payload: { profile: state.profile, organizationId: 'local-demo' },
    };
  }
  if (route === '/settings' && method === 'PATCH') {
    if (
      typeof body.name !== 'string' ||
      !body.name.trim() ||
      body.name.length > 120
    ) {
      return error(400, 'Enter a name between 1 and 120 characters.');
    }
    state.profile.name = body.name.trim();
    writeState(state);
    return { handled: true, status: 200, payload: { user: state.profile } };
  }
  if (route === '/dashboard' && method === 'GET') {
    const workflows = state.workflows.filter(
      (workflow) => workflow.status !== 'ARCHIVED',
    );
    const executions = state.executions;
    return {
      handled: true,
      status: 200,
      payload: {
        stats: {
          totalWorkflows: workflows.length,
          activeWorkflows: workflows.filter(
            (workflow) => workflow.status === 'ACTIVE',
          ).length,
          succeededExecutions: executions.filter(
            (execution) => execution.isTest && execution.status === 'SUCCEEDED',
          ).length,
          failedExecutions: executions.filter(
            (execution) => execution.isTest && execution.status === 'FAILED',
          ).length,
        },
        workflows: workflows
          .slice()
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
          .slice(0, 8)
          .map((workflow) => workflowSummary(state, workflow)),
        executions: executions.slice(0, 8).map((execution) => ({
          id: execution.id,
          workflowId: execution.workflowId,
          workflowName: execution.workflowName,
          status: execution.status,
          isTest: execution.isTest,
          isDemo: true,
          createdAt: execution.createdAt,
          startedAt: execution.startedAt,
          finishedAt: execution.finishedAt,
          stepCount: execution.steps.length,
        })),
      },
    };
  }
  if (route === '/workflows' && method === 'GET') {
    return {
      handled: true,
      status: 200,
      payload: {
        workflows: state.workflows
          .filter((workflow) => workflow.status !== 'ARCHIVED')
          .map((workflow) => workflowSummary(state, workflow)),
      },
    };
  }
  if (route === '/workflows' && method === 'POST') {
    const parsed = workflowGraphInputSchema.safeParse(body);
    if (!parsed.success)
      return error(
        400,
        'Invalid workflow definition',
        parsed.error.issues.map((issue) => issue.message),
      );
    const timestamp = now();
    const workflow: DemoWorkflow = {
      ...parsed.data,
      id: id(),
      status: 'DRAFT',
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    state.workflows.unshift(workflow);
    writeState(state);
    return { handled: true, status: 201, payload: { workflow } };
  }
  const workflowMatch = route.match(
    /^\/workflows\/([^/]+)(?:\/(activate|executions|trigger))?$/,
  );
  if (workflowMatch) {
    const [, workflowId, action] = workflowMatch;
    const workflow = state.workflows.find(
      (item) => item.id === workflowId && item.status !== 'ARCHIVED',
    );
    if (!workflow) return error(404, 'Workflow not found.');
    if (!action && method === 'GET')
      return { handled: true, status: 200, payload: { workflow } };
    if (!action && method === 'PUT') {
      const parsed = workflowGraphInputSchema.safeParse(body);
      if (!parsed.success)
        return error(
          400,
          'Invalid workflow definition',
          parsed.error.issues.map((issue) => issue.message),
        );
      Object.assign(workflow, parsed.data, { updatedAt: now() });
      writeState(state);
      return { handled: true, status: 200, payload: { workflow } };
    }
    if (!action && method === 'DELETE') {
      workflow.status = 'ARCHIVED';
      workflow.updatedAt = now();
      writeState(state);
      return { handled: true, status: 200, payload: { archived: true } };
    }
    if (action === 'activate' && method === 'POST') {
      if (typeof body.active !== 'boolean')
        return error(400, 'Expected an active boolean.');
      const issues = body.active ? validateGraph(workflow) : [];
      if (issues.length)
        return error(400, 'Workflow cannot be activated.', issues);
      workflow.status = body.active ? 'ACTIVE' : 'DRAFT';
      workflow.updatedAt = now();
      writeState(state);
      return { handled: true, status: 200, payload: { workflow } };
    }
    if (
      (action === 'executions' || action === 'trigger') &&
      method === 'POST'
    ) {
      const isTest = action === 'executions' && body.mode === 'test';
      if (!isTest && workflow.status !== 'ACTIVE')
        return error(409, 'Activate this demo workflow before triggering it.');
      const input =
        body.input &&
        typeof body.input === 'object' &&
        !Array.isArray(body.input)
          ? (body.input as WorkflowInput)
          : {};
      const execution = runDemoExecution(state, workflow, input, isTest);
      return {
        handled: true,
        status: execution.status === 'FAILED' ? 422 : 201,
        payload: {
          execution,
          ...(execution.error ? { error: execution.error } : {}),
        },
      };
    }
  }
  if (route === '/executions' && method === 'GET') {
    const workflowId = url.searchParams.get('workflowId');
    const status = url.searchParams.get('status');
    const results = state.executions.filter(
      (execution) =>
        (!workflowId || execution.workflowId === workflowId) &&
        (!status || execution.status === status.toUpperCase()),
    );
    return {
      handled: true,
      status: 200,
      payload: {
        executions: results.map(({ steps, ...execution }) => ({
          ...execution,
          stepCount: steps.length,
        })),
      },
    };
  }
  const executionMatch = route.match(/^\/executions\/([^/]+)$/);
  if (executionMatch && method === 'GET') {
    const execution = state.executions.find(
      (item) => item.id === executionMatch[1],
    );
    return execution
      ? { handled: true, status: 200, payload: { execution } }
      : error(404, 'Execution not found.');
  }
  return { handled: false, status: 0, payload: {} };
}
