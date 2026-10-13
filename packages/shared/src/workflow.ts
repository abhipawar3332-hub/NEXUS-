import { z } from 'zod';

export const workflowActionSchema = z.discriminatedUnion('type', [
  z
    .object({
      type: z.literal('set-variable'),
      key: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/),
      value: z.union([z.string().max(256), z.number(), z.boolean()]),
    })
    .strict(),
  z
    .object({
      type: z.literal('condition'),
      variable: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/),
      operator: z.enum(['equals', 'not-equals', 'exists']),
      value: z.union([z.string().max(256), z.number(), z.boolean()]).optional(),
    })
    .strict(),
  z
    .object({
      type: z.literal('delay'),
      milliseconds: z.number().int().min(0).max(60_000),
    })
    .strict(),
]);

export const workflowDefinitionSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    actions: z.array(workflowActionSchema).min(1).max(20),
  })
  .strict();

export type WorkflowAction = z.infer<typeof workflowActionSchema>;
export type WorkflowDefinition = z.infer<typeof workflowDefinitionSchema>;

const jsonValueSchema = z.union([
  z.string().max(2000),
  z.number().finite(),
  z.boolean(),
  z.null(),
]);

export const workflowNodeSchema = z
  .object({
    key: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/),
    type: z.enum([
      'trigger.manual',
      'trigger.form',
      'condition',
      'action.save-lead',
      'action.update-data',
      'action.create-followup',
      'action.mock-notification',
    ]),
    label: z.string().trim().min(1).max(160),
    config: z.record(z.unknown()).default({}),
    positionX: z.number().finite().min(-10000).max(10000).default(0),
    positionY: z.number().finite().min(-10000).max(10000).default(0),
  })
  .strict();

export const workflowEdgeSchema = z
  .object({
    sourceKey: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/),
    targetKey: z.string().regex(/^[a-zA-Z][a-zA-Z0-9_-]{0,79}$/),
    label: z.string().trim().max(160).optional(),
  })
  .strict();

export const workflowGraphSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    description: z.string().trim().max(1000).default(''),
    nodes: z.array(workflowNodeSchema).min(1).max(30),
    edges: z.array(workflowEdgeSchema).max(60),
  })
  .strict()
  .superRefine((graph, context) => {
    const keys = new Set<string>();
    graph.nodes.forEach((node, index) => {
      if (keys.has(node.key)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['nodes', index, 'key'],
          message: 'Node keys must be unique',
        });
      }
      keys.add(node.key);
    });
  });

export const workflowInputSchema = z
  .record(jsonValueSchema)
  .refine((input) => Object.keys(input).length <= 40, {
    message: 'Input cannot contain more than 40 fields',
  });

export type WorkflowNodeDefinition = z.infer<typeof workflowNodeSchema>;
export type WorkflowEdgeDefinition = z.infer<typeof workflowEdgeSchema>;
export type WorkflowGraph = z.infer<typeof workflowGraphSchema>;
export type WorkflowInput = z.infer<typeof workflowInputSchema>;

export function validateWorkflowConnections(
  graph: Pick<WorkflowGraph, 'nodes' | 'edges'>,
): string[] {
  const nodeKeys = new Set(graph.nodes.map((node) => node.key));
  const issues: string[] = [];
  const connections = new Set<string>();

  for (const edge of graph.edges) {
    if (!nodeKeys.has(edge.sourceKey)) {
      issues.push(
        `Connection source "${edge.sourceKey}" does not match an existing node.`,
      );
    }
    if (!nodeKeys.has(edge.targetKey)) {
      issues.push(
        `Connection target "${edge.targetKey}" does not match an existing node.`,
      );
    }
    if (edge.sourceKey === edge.targetKey) {
      issues.push(
        'A node cannot connect to itself. Select a different target node.',
      );
    }
    const connectionKey = `${edge.sourceKey}\u0000${edge.targetKey}`;
    if (connections.has(connectionKey)) {
      issues.push(
        `Connection from "${edge.sourceKey}" to "${edge.targetKey}" already exists.`,
      );
    }
    connections.add(connectionKey);
  }

  return [...new Set(issues)];
}

export const workflowGraphInputSchema = workflowGraphSchema.superRefine(
  (graph, context) => {
    for (const message of validateWorkflowConnections(graph)) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['edges'],
        message,
      });
    }
  },
);
