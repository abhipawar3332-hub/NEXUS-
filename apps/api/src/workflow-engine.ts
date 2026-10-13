import { validateWorkflowConnections } from '@nexus/shared';
import type {
  WorkflowEdgeDefinition,
  WorkflowGraph,
  WorkflowInput,
  WorkflowNodeDefinition,
} from '@nexus/shared';

export type EngineStep = {
  sequence: number;
  nodeKey: string;
  nodeType: WorkflowNodeDefinition['type'];
  label: string;
  status: 'SUCCEEDED' | 'SKIPPED' | 'FAILED';
  input: Record<string, unknown>;
  output: unknown;
  error?: string;
};

export type EngineResult = {
  steps: EngineStep[];
  finalData: Record<string, unknown>;
};

export type WorkflowActionHandler = (
  config: Record<string, unknown>,
  data: Record<string, unknown>,
) => Promise<unknown>;

export class WorkflowExecutionError extends Error {
  constructor(
    message: string,
    readonly steps: EngineStep[],
  ) {
    super(message);
  }
}

const sensitiveKey =
  /password|secret|token|authorization|cookie|phone|email|name|travel.?date/i;

export function redactForLogs(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactForLogs);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      sensitiveKey.test(key) ? '[REDACTED]' : redactForLogs(item),
    ]),
  );
}

function configString(
  config: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = config[key];
  return typeof value === 'string' ? value : undefined;
}

function configValue(
  config: Record<string, unknown>,
  key: string,
): string | number | boolean | null | undefined {
  const value = config[key];
  return value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
    ? value
    : undefined;
}

export function validateWorkflowGraph(graph: WorkflowGraph): string[] {
  const issues = validateWorkflowConnections(graph);
  const nodes = new Map(graph.nodes.map((node) => [node.key, node]));
  const triggers = graph.nodes.filter((node) =>
    node.type.startsWith('trigger.'),
  );
  if (triggers.length !== 1)
    issues.push('A workflow must have exactly one trigger.');
  if (!graph.nodes.some((node) => node.type.startsWith('action.'))) {
    issues.push('A workflow must contain at least one action.');
  }

  const adjacency = new Map<string, WorkflowEdgeDefinition[]>();
  const incoming = new Map<string, number>();
  for (const edge of graph.edges) {
    if (!nodes.has(edge.sourceKey) || !nodes.has(edge.targetKey)) {
      continue;
    }
    if (edge.sourceKey === edge.targetKey) {
      continue;
    }
    const edges = adjacency.get(edge.sourceKey) ?? [];
    edges.push(edge);
    adjacency.set(edge.sourceKey, edges);
    incoming.set(edge.targetKey, (incoming.get(edge.targetKey) ?? 0) + 1);
  }
  if (triggers[0] && (incoming.get(triggers[0].key) ?? 0) > 0) {
    issues.push('The trigger cannot have an incoming connection.');
  }

  for (const node of graph.nodes) {
    const config = node.config;
    if (node.type === 'condition') {
      const field = configString(config, 'field');
      if (
        !field ||
        field.split('.').length > 5 ||
        field
          .split('.')
          .some(
            (part) =>
              !part ||
              part === '__proto__' ||
              part === 'constructor' ||
              part === 'prototype',
          )
      ) {
        issues.push(`Condition "${node.label}" needs a data field.`);
      }
      const operator = config.operator;
      if (
        ![
          'equals',
          'not-equals',
          'greater-than',
          'less-than',
          'contains',
          'exists',
        ].includes(String(config.operator))
      ) {
        issues.push(`Condition "${node.label}" has an unsupported operator.`);
      }
      const value = configValue(config, 'value');
      if (operator !== 'exists' && value === undefined) {
        issues.push(`Condition "${node.label}" needs a comparison value.`);
      }
      if (
        (operator === 'greater-than' || operator === 'less-than') &&
        typeof value !== 'number'
      ) {
        issues.push(
          `Condition "${node.label}" requires a numeric comparison value.`,
        );
      }
      if (operator === 'contains' && typeof value !== 'string') {
        issues.push(
          `Condition "${node.label}" requires a text comparison value.`,
        );
      }
      const outgoing = adjacency.get(node.key) ?? [];
      if (outgoing.length > 2) {
        issues.push(`Condition "${node.label}" can have at most two branches.`);
      }
      if (
        (outgoing.length === 2 &&
          !outgoing.some((edge) => edge.label?.toLowerCase() === 'true')) ||
        (outgoing.length === 2 &&
          !outgoing.some((edge) => edge.label?.toLowerCase() === 'false'))
      ) {
        issues.push(
          `Both branches from "${node.label}" must be labelled true and false.`,
        );
      }
    }
    if (
      node.type === 'action.create-followup' &&
      !configString(config, 'note')?.trim()
    ) {
      issues.push(`Action "${node.label}" needs a follow-up note.`);
    }
    if (
      node.type === 'action.update-data' &&
      (!configString(config, 'key') ||
        !/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(
          configString(config, 'key') ?? '',
        ) ||
        configValue(config, 'value') === undefined)
    ) {
      issues.push(`Action "${node.label}" needs a valid key and value.`);
    }
  }

  if (issues.length > 0 || !triggers[0]) return [...new Set(issues)];

  const visited = new Set<string>();
  const queue = [triggers[0].key];
  while (queue.length > 0) {
    const key = queue.shift();
    if (!key || visited.has(key)) continue;
    visited.add(key);
    for (const edge of adjacency.get(key) ?? []) queue.push(edge.targetKey);
  }
  if (visited.size !== graph.nodes.length) {
    issues.push('Every node must be reachable from the trigger.');
  }

  const inDegree = new Map(
    graph.nodes.map((node) => [node.key, incoming.get(node.key) ?? 0]),
  );
  const roots = [...inDegree]
    .filter(([, degree]) => degree === 0)
    .map(([key]) => key);
  let visitedCount = 0;
  while (roots.length > 0) {
    const key = roots.pop();
    if (!key) continue;
    visitedCount += 1;
    for (const edge of adjacency.get(key) ?? []) {
      const degree = (inDegree.get(edge.targetKey) ?? 0) - 1;
      inDegree.set(edge.targetKey, degree);
      if (degree === 0) roots.push(edge.targetKey);
    }
  }
  if (visitedCount !== graph.nodes.length) {
    issues.push('Workflow connections cannot contain loops.');
  }
  return [...new Set(issues)];
}

function getField(data: Record<string, unknown>, path: string): unknown {
  const parts = path.split('.');
  if (
    parts.length > 5 ||
    parts.some(
      (part) => !part || part === '__proto__' || part === 'constructor',
    )
  ) {
    return undefined;
  }
  let value: unknown = data;
  for (const part of parts) {
    if (
      typeof value !== 'object' ||
      value === null ||
      !Object.prototype.hasOwnProperty.call(value, part)
    ) {
      return undefined;
    }
    value = (value as Record<string, unknown>)[part];
  }
  return value;
}

function matchesCondition(
  node: WorkflowNodeDefinition,
  data: Record<string, unknown>,
) {
  const field = configString(node.config, 'field');
  if (!field) return false;
  const actual = getField(data, field);
  const expected = configValue(node.config, 'value');
  switch (node.config.operator) {
    case 'exists':
      return actual !== undefined && actual !== null;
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

export async function executeWorkflow(
  graph: WorkflowGraph,
  input: WorkflowInput,
  triggerType: 'manual' | 'form',
  actions: Record<string, WorkflowActionHandler>,
): Promise<EngineResult> {
  const issues = validateWorkflowGraph(graph);
  if (issues.length > 0) throw new Error(issues.join(' '));

  const nodes = new Map(graph.nodes.map((node) => [node.key, node]));
  const edges = new Map<string, WorkflowEdgeDefinition[]>();
  for (const edge of graph.edges) {
    edges.set(edge.sourceKey, [...(edges.get(edge.sourceKey) ?? []), edge]);
  }
  const trigger = graph.nodes.find((node) => node.type.startsWith('trigger.'));
  if (!trigger || trigger.type !== `trigger.${triggerType}`) {
    throw new Error(`This workflow does not accept a ${triggerType} trigger.`);
  }
  const queue = [trigger.key];
  const visited = new Set<string>();
  const steps: EngineStep[] = [];
  const data: Record<string, unknown> = { ...input };

  while (queue.length > 0) {
    if (steps.length >= 30)
      throw new Error('Workflow exceeded the 30-step execution limit.');
    const key = queue.shift();
    if (!key || visited.has(key)) continue;
    visited.add(key);
    const node = nodes.get(key);
    if (!node)
      throw new Error('Workflow contains a connection to a missing node.');
    const stepInput = redactForLogs(data) as Record<string, unknown>;
    let output: unknown;
    try {
      if (node.type === 'condition') {
        output = { matched: matchesCondition(node, data) };
      } else if (node.type.startsWith('action.')) {
        const handler = actions[node.type];
        if (!handler)
          throw new Error(`Action "${node.type}" is not supported.`);
        output = await handler(node.config, data);
      } else {
        output = { accepted: true, trigger: triggerType };
      }
    } catch {
      const failedSteps = [
        ...steps,
        {
          sequence: steps.length + 1,
          nodeKey: node.key,
          nodeType: node.type,
          label: node.label,
          status: 'FAILED' as const,
          input: stepInput,
          output: null,
          error: 'This workflow step could not be completed.',
        },
      ];
      throw new WorkflowExecutionError(
        'This workflow step could not be completed.',
        failedSteps,
      );
    }
    steps.push({
      sequence: steps.length + 1,
      nodeKey: node.key,
      nodeType: node.type,
      label: node.label,
      status: 'SUCCEEDED',
      input: stepInput,
      output: redactForLogs(output),
    });

    const outgoing = edges.get(node.key) ?? [];
    if (node.type === 'condition') {
      const matched = (output as { matched: boolean }).matched;
      const branch = outgoing.find(
        (edge) => edge.label?.toLowerCase() === String(matched),
      );
      if (branch) queue.push(branch.targetKey);
      else if (outgoing.length === 1 && matched && outgoing[0]) {
        queue.push(outgoing[0].targetKey);
      }
    } else {
      for (const edge of outgoing) queue.push(edge.targetKey);
    }
  }
  return { steps, finalData: data };
}
