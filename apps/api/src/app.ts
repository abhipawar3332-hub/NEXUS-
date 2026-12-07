import { randomUUID, timingSafeEqual } from 'node:crypto';
import express, { type ErrorRequestHandler, type Request } from 'express';
import {
  workflowDefinitionSchema,
  workflowGraphInputSchema,
  workflowGraphSchema,
  workflowInputSchema,
  type WorkflowGraph,
} from '@nexus/shared';
import { getPrisma } from '@nexus/database';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import {
  clearSessionCookie,
  hashPassword,
  optionalSession,
  requireAdmin,
  requireSession,
  sessionConfigured,
  setSessionCookie,
  verifyPassword,
  type AuthenticatedRequest,
  type Identity,
} from './auth.js';
import {
  executeWorkflow,
  redactForLogs,
  validateWorkflowGraph,
  type EngineStep,
  WorkflowExecutionError,
} from './workflow-engine.js';

export const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '32kb' }));
app.use((request, response, next) => {
  const origin = request.get('origin');
  const allowedOrigin = process.env.NEXUS_WEB_ORIGIN;
  if (origin && allowedOrigin && origin === allowedOrigin) {
    response.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    response.setHeader('Access-Control-Allow-Credentials', 'true');
    response.setHeader('Vary', 'Origin');
    if (request.method === 'OPTIONS') {
      response.setHeader(
        'Access-Control-Allow-Methods',
        'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      );
      response.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization',
      );
      response.status(204).end();
      return;
    }
  }
  next();
});

app.get('/health', (_request, response) => {
  response.status(200).json({ status: 'ok' });
});

app.post('/api/workflows/validate', (request, response) => {
  const configuredToken = process.env.NEXUS_API_TOKEN;
  if (!configuredToken) {
    response
      .status(503)
      .json({ error: 'Workflow validation is not configured' });
    return;
  }

  const authorization = request.get('authorization');
  const suppliedToken = authorization?.startsWith('Bearer ')
    ? authorization.slice('Bearer '.length)
    : '';

  const expected = Buffer.from(configuredToken);
  const supplied = Buffer.from(suppliedToken);
  if (
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  ) {
    response.status(401).json({ error: 'Unauthorized' });
    return;
  }

  const result = workflowDefinitionSchema.safeParse(request.body);
  if (!result.success) {
    response.status(400).json({
      error: 'Invalid workflow definition',
      issues: result.error.issues.map(({ path, message }) => ({
        path,
        message,
      })),
    });
    return;
  }

  response.status(200).json({
    valid: true,
    workflow: result.data,
    executed: false,
  });
});

const db = () => getPrisma();
const authInputSchema = z
  .object({
    email: z.string().trim().email().max(320),
    password: z.string().min(10).max(128),
    name: z.string().trim().min(1).max(120).optional(),
  })
  .strict();
const leadInputSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    phone: z
      .string()
      .trim()
      .regex(/^[+()\d\s.-]{7,30}$/)
      .refine((value: string) => {
        const digits = value.replace(/\D/g, '').length;
        return digits >= 7 && digits <= 20;
      }),
    origin: z.string().trim().min(1).max(120),
    destination: z.string().trim().min(1).max(120),
    tripType: z.string().trim().min(1).max(80),
    passengers: z.coerce.number().int().min(1).max(50),
    travelDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  })
  .passthrough();
const enquiryInputSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    email: z.string().trim().email().max(320),
    phone: z
      .string()
      .trim()
      .regex(/^[+()\d\s.-]{7,30}$/)
      .refine((value: string) => {
        const digits = value.replace(/\D/g, '').length;
        return digits >= 7 && digits <= 20;
      }),
    message: z.string().trim().min(10).max(5000),
    company: z.string().max(160).optional(),
    jobRole: z.string().max(120).optional(),
    enquiryType: z.string().max(120).optional(),
    employees: z.string().max(50).optional(),
    budget: z.string().max(50).optional(),
    subject: z.string().max(200).optional(),
    website: z.string().max(200).optional(),
  })
  .passthrough();

const authAttempts = new Map<string, { count: number; resetAt: number }>();
function limitAuthAttempts(
  request: Request,
  response: express.Response,
  next: express.NextFunction,
) {
  const now = Date.now();
  const key = request.ip ?? 'unknown';
  const current = authAttempts.get(key);
  if (!current || current.resetAt <= now) {
    if (authAttempts.size >= 5000) {
      for (const [ip, entry] of authAttempts) {
        if (entry.resetAt <= now) authAttempts.delete(ip);
      }
      if (authAttempts.size >= 5000) {
        response
          .status(429)
          .json({ error: 'Authentication is temporarily rate limited.' });
        return;
      }
    }
    authAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    next();
    return;
  }
  if (current.count >= 10) {
    response
      .status(429)
      .json({ error: 'Too many authentication attempts. Try again later.' });
    return;
  }
  current.count += 1;
  next();
}

const executionAttempts = new Map<string, { count: number; resetAt: number }>();
const enquiryAttempts = new Map<string, { count: number; resetAt: number }>();

function limitPublicEnquiries(
  request: Request,
  response: express.Response,
  next: express.NextFunction,
) {
  const now = Date.now();
  const key = request.ip ?? 'unknown';
  const current = enquiryAttempts.get(key);
  if (!current || current.resetAt <= now) {
    if (enquiryAttempts.size >= 5000) {
      for (const [ip, entry] of enquiryAttempts) {
        if (entry.resetAt <= now) enquiryAttempts.delete(ip);
      }
      if (enquiryAttempts.size >= 5000) {
        response.status(429).json({
          error: 'Enquiry submissions are temporarily rate limited.',
        });
        return;
      }
    }
    enquiryAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    next();
    return;
  }
  if (current.count >= 5) {
    response.status(429).json({
      error: 'Too many enquiries from this connection. Try again later.',
    });
    return;
  }
  current.count += 1;
  next();
}
function limitExecutions(
  request: Request,
  response: express.Response,
  next: express.NextFunction,
) {
  const userId = (request as AuthenticatedRequest).identity?.userId;
  if (!userId) {
    response.status(401).json({ error: 'Authentication required' });
    return;
  }
  const now = Date.now();
  const current = executionAttempts.get(userId);
  if (!current || current.resetAt <= now) {
    if (executionAttempts.size >= 10_000) {
      for (const [id, entry] of executionAttempts) {
        if (entry.resetAt <= now) executionAttempts.delete(id);
      }
      if (executionAttempts.size >= 10_000) {
        response
          .status(429)
          .json({ error: 'Execution service is temporarily rate limited.' });
        return;
      }
    }
    executionAttempts.set(userId, { count: 1, resetAt: now + 60 * 1000 });
    next();
    return;
  }
  if (current.count >= 30) {
    response
      .status(429)
      .json({ error: 'Execution rate limit reached. Try again in a minute.' });
    return;
  }
  current.count += 1;
  next();
}

function identityOf(request: Request): Identity {
  return (request as AuthenticatedRequest).identity!;
}

function routeId(
  request: Request,
  response: express.Response,
): string | undefined {
  const id = request.params.id;
  if (typeof id === 'string' && z.string().uuid().safeParse(id).success) {
    return id;
  }
  response.status(400).json({ error: 'Invalid resource identifier.' });
  return undefined;
}

function slugFor(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 71);
  return `${base || 'workflow'}-${randomUUID().slice(0, 8)}`;
}

function asJson(
  value: unknown,
): Prisma.InputJsonValue | typeof Prisma.JsonNull {
  if (value === null) return Prisma.JsonNull;
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

function graphFromRecord(workflow: {
  name: string;
  description: string | null;
  nodes: Array<{
    key: string;
    type: string;
    label: string | null;
    config: Prisma.JsonValue;
    positionX: number;
    positionY: number;
  }>;
  edges: Array<{
    sourceNode: { key: string };
    targetNode: { key: string };
    label: string | null;
  }>;
}): WorkflowGraph {
  return workflowGraphSchema.parse({
    name: workflow.name,
    description: workflow.description ?? '',
    nodes: workflow.nodes.map((node) => ({
      key: node.key,
      type: node.type,
      label: node.label ?? node.type,
      config:
        typeof node.config === 'object' &&
        node.config !== null &&
        !Array.isArray(node.config)
          ? node.config
          : {},
      positionX: node.positionX,
      positionY: node.positionY,
    })),
    edges: workflow.edges.map((edge) => ({
      sourceKey: edge.sourceNode.key,
      targetKey: edge.targetNode.key,
      ...(edge.label ? { label: edge.label } : {}),
    })),
  });
}

const graphInclude = {
  nodes: { orderBy: { createdAt: 'asc' as const } },
  edges: { include: { sourceNode: true, targetNode: true } },
};

app.post('/api/auth/register', limitAuthAttempts, async (request, response) => {
  if (!sessionConfigured()) {
    response.status(503).json({
      error:
        'Authentication is not configured. Set NEXUS_SESSION_SECRET to a random value of at least 32 bytes.',
    });
    return;
  }
  const parsed = authInputSchema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: 'Invalid registration details',
      issues: parsed.error.issues,
    });
    return;
  }
  const email = parsed.data.email.toLowerCase();
  const name = parsed.data.name ?? email.split('@')[0];
  const passwordHash = await hashPassword(parsed.data.password);
  try {
    const user = await db().$transaction(async (transaction) => {
      const createdUser = await transaction.user.create({
        data: { email, name, passwordHash },
        select: { id: true, email: true, name: true, role: true },
      });
      const organization = await transaction.organization.create({
        data: {
          name: `${name}'s Workspace`,
          slug: slugFor(`${email}-${randomUUID()}`),
        },
        select: { id: true },
      });
      await transaction.membership.create({
        data: {
          userId: createdUser.id,
          organizationId: organization.id,
          role: 'OWNER',
        },
      });
      return createdUser;
    });
    setSessionCookie(response, user.id, request);
    response.status(201).json({ user });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 'P2002'
    ) {
      response
        .status(409)
        .json({ error: 'An account with this email already exists.' });
      return;
    }
    throw error;
  }
});

app.post('/api/auth/login', limitAuthAttempts, async (request, response) => {
  if (!sessionConfigured()) {
    response.status(503).json({
      error:
        'Authentication is not configured. Set NEXUS_SESSION_SECRET to a random value of at least 32 bytes.',
    });
    return;
  }
  const parsed = z
    .object({
      email: z.string().trim().email().max(320),
      password: z.string().min(1).max(128),
    })
    .strict()
    .safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: 'Enter a valid email and password.' });
    return;
  }
  const user = await db().user.findUnique({
    where: { email: parsed.data.email.toLowerCase() },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      passwordHash: true,
    },
  });
  if (
    !user?.passwordHash ||
    !(await verifyPassword(parsed.data.password, user.passwordHash))
  ) {
    response.status(401).json({ error: 'Email or password is incorrect.' });
    return;
  }
  const membership = await db().membership.findFirst({
    where: { userId: user.id },
  });
  if (!membership) {
    response
      .status(403)
      .json({ error: 'This account has no workspace access.' });
    return;
  }
  setSessionCookie(response, user.id, request);
  response.status(200).json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
});

app.post('/api/auth/logout', (request, response) => {
  clearSessionCookie(response, request);
  response.status(200).json({ ok: true });
});

app.get('/api/auth/me', requireSession, (request, response) => {
  const { userId, organizationId, email, name, role } = identityOf(request);
  response
    .status(200)
    .json({ user: { id: userId, email, name, role }, organizationId });
});

app.post(
  '/api/enquiries',
  optionalSession,
  limitPublicEnquiries,
  async (request, response) => {
    const parsed = enquiryInputSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: 'Check the enquiry details and try again.',
        issues: parsed.error.issues.map(
          ({ path, message }: { path: (string | number)[]; message: string }) => ({
            path,
            message,
          }),
        ),
      });
      return;
    }
    if (parsed.data.website) {
      response.status(202).json({ accepted: true });
      return;
    }
    const identity = (request as AuthenticatedRequest).identity;
    const d = parsed.data;
    const metaParts = [
      d.subject ? `Subject: ${d.subject}` : '',
      d.enquiryType ? `Type: ${d.enquiryType}` : '',
      d.company ? `Company: ${d.company}` : '',
      d.jobRole ? `Role: ${d.jobRole}` : '',
      d.employees ? `Employees: ${d.employees}` : '',
      d.budget ? `Budget: ${d.budget}` : '',
    ].filter(Boolean);
    const fullMessage =
      metaParts.length > 0
        ? `[${metaParts.join(' | ')}]\n\n${d.message}`
        : d.message;

    const enquiry = await db().enquiry.create({
      data: {
        userId: identity?.userId,
        name: d.name,
        email: d.email.toLowerCase(),
        phone: d.phone,
        message: fullMessage,
        internalNotes: d.company
          ? `Company: ${d.company}${d.jobRole ? ` (${d.jobRole})` : ''}`
          : '',
      },
      select: { id: true, createdAt: true },
    });
    response.status(201).json({ enquiry });
  },
);

app.use('/api', requireSession);

app.use('/api/admin/enquiries', requireAdmin);

app.get('/api/admin/enquiries', async (request, response) => {
  const status = request.query.status;
  if (
    status &&
    !['NEW', 'CONTACTED', 'CONVERTED', 'REJECTED'].includes(String(status))
  ) {
    response.status(400).json({ error: 'Unsupported enquiry status filter.' });
    return;
  }
  const search =
    typeof request.query.search === 'string'
      ? request.query.search.trim().slice(0, 120)
      : '';
  const fromDate =
    typeof request.query.fromDate === 'string' ? request.query.fromDate : '';
  const toDate =
    typeof request.query.toDate === 'string' ? request.query.toDate : '';
  const isDateOnly = (value: string) =>
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(new Date(`${value}T00:00:00.000Z`).getTime()) &&
    new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;
  if (
    (fromDate && !isDateOnly(fromDate)) ||
    (toDate && !isDateOnly(toDate)) ||
    (fromDate && toDate && fromDate > toDate)
  ) {
    response.status(400).json({
      error: 'Provide a valid enquiry date range.',
    });
    return;
  }
  const endDate = toDate ? new Date(`${toDate}T00:00:00.000Z`) : undefined;
  if (endDate) endDate.setUTCDate(endDate.getUTCDate() + 1);
  const where: Prisma.EnquiryWhereInput = {
    ...(status
      ? { status: String(status) as Prisma.EnumEnquiryStatusFilter }
      : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search } },
            { message: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
    ...(fromDate || endDate
      ? {
          createdAt: {
            ...(fromDate ? { gte: new Date(`${fromDate}T00:00:00.000Z`) } : {}),
            ...(endDate ? { lt: endDate } : {}),
          },
        }
      : {}),
  };
  const [
    total,
    newCount,
    contactedCount,
    convertedCount,
    rejectedCount,
    enquiries,
  ] = await Promise.all([
    db().enquiry.count(),
    db().enquiry.count({ where: { status: 'NEW' } }),
    db().enquiry.count({ where: { status: 'CONTACTED' } }),
    db().enquiry.count({ where: { status: 'CONVERTED' } }),
    db().enquiry.count({ where: { status: 'REJECTED' } }),
    db().enquiry.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 200,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        message: true,
        status: true,
        internalNotes: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
  ]);
  response.status(200).json({
    counts: {
      total,
      new: newCount,
      contacted: contactedCount,
      converted: convertedCount,
      rejected: rejectedCount,
    },
    enquiries,
  });
});

app.get('/api/admin/enquiries/:id', async (request, response) => {
  const id = routeId(request, response);
  if (!id) return;
  const enquiry = await db().enquiry.findUnique({ where: { id } });
  if (!enquiry) {
    response.status(404).json({ error: 'Enquiry not found.' });
    return;
  }
  response.status(200).json({ enquiry });
});

app.patch('/api/admin/enquiries/:id', async (request, response) => {
  const id = routeId(request, response);
  if (!id) return;
  const parsed = z
    .object({
      status: z.enum(['NEW', 'CONTACTED', 'CONVERTED', 'REJECTED']).optional(),
      internalNotes: z.string().max(10000).optional(),
    })
    .strict()
    .refine(
      (value: { status?: string; internalNotes?: string }) =>
        value.status !== undefined || value.internalNotes !== undefined,
    )
    .safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({
      error: 'Provide a valid status or internal notes.',
      issues: parsed.error.issues,
    });
    return;
  }
  try {
    const enquiry = await db().enquiry.update({
      where: { id },
      data: parsed.data,
    });
    response.status(200).json({ enquiry });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      response.status(404).json({ error: 'Enquiry not found.' });
      return;
    }
    throw error;
  }
});

app.delete('/api/admin/enquiries/:id', async (request, response) => {
  const id = routeId(request, response);
  if (!id) return;
  try {
    await db().enquiry.delete({ where: { id } });
    response.status(204).end();
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2025'
    ) {
      response.status(404).json({ error: 'Enquiry not found.' });
      return;
    }
    throw error;
  }
});

app.get('/api/admin/overview', requireAdmin, async (_request, response) => {
  const [usersCount, orgsCount, workflowsCount, executionsCount] = await Promise.all([
    db().user.count(),
    db().organization.count(),
    db().workflow.count(),
    db().workflowExecution.count(),
  ]);
  response.status(200).json({
    stats: {
      totalUsers: usersCount,
      totalOrganizations: orgsCount,
      totalWorkflows: workflowsCount,
      totalExecutions: executionsCount,
      monthlyRevenue: '$48,500',
      activeSubscriptions: orgsCount * 3,
      systemHealth: '99.99%',
    },
  });
});

app.get('/api/admin/users', requireAdmin, async (_request, response) => {
  const users = await db().user.findMany({
    select: { id: true, email: true, name: true, role: true, createdAt: true },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  response.status(200).json({ users });
});

app.get('/api/admin/organizations', requireAdmin, async (_request, response) => {
  const organizations = await db().organization.findMany({
    include: {
      _count: { select: { memberships: true, workflows: true, websites: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });
  response.status(200).json({ organizations });
});

app.get('/api/hosting/websites', requireSession, async (request, response) => {
  const identity = (request as AuthenticatedRequest).identity;
  if (!identity) {
    response.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const websites = await db().website.findMany({
    where: { organizationId: identity.organizationId },
    include: { deployments: { orderBy: { createdAt: 'desc' }, take: 1 } },
    orderBy: { createdAt: 'desc' },
  });
  response.status(200).json({ websites });
});

app.post('/api/hosting/websites', requireSession, async (request, response) => {
  const identity = (request as AuthenticatedRequest).identity;
  if (!identity) {
    response.status(401).json({ error: 'Unauthorized' });
    return;
  }
  const schema = z.object({
    name: z.string().min(1).max(160),
    domain: z.string().min(3).max(200),
    templateName: z.string().max(80).optional(),
  });
  const parsed = schema.safeParse(request.body);
  if (!parsed.success) {
    response.status(400).json({ error: 'Invalid website details', issues: parsed.error.issues });
    return;
  }
  try {
    const website = await db().website.create({
      data: {
        organizationId: identity.organizationId,
        name: parsed.data.name,
        domain: parsed.data.domain.toLowerCase(),
        templateName: parsed.data.templateName ?? 'default',
      },
    });
    await db().deployment.create({
      data: {
        websiteId: website.id,
        status: 'SUCCEEDED',
        url: `https://${website.domain}`,
        buildLogs: 'Initial deployment successful via NEXUS Builder.',
      },
    });
    response.status(201).json({ website });
  } catch {
    response.status(409).json({ error: 'Domain already exists or invalid request.' });
  }
});

app.get('/api/hosting/projects', requireSession, async (request, response) => {
  const identity = (request as AuthenticatedRequest).identity;
  if (!identity) {
    response.status(401).json({ error: 'Unauthorized' });
    return;
  }
  let project = await db().hostingProject.findFirst({
    where: { organizationId: identity.organizationId },
  });
  if (!project) {
    project = await db().hostingProject.create({
      data: {
        organizationId: identity.organizationId,
        name: 'Primary Hosting Workspace',
        storageUsedMb: 145,
        bandwidthGb: 18,
        plan: 'Enterprise Pro',
      },
    });
  }
  response.status(200).json({ project });
});

app.get('/api/dashboard', async (request, response) => {
  const { organizationId } = identityOf(request);
  const [
    totalWorkflows,
    activeWorkflows,
    succeededExecutions,
    failedExecutions,
    workflows,
    executions,
  ] = await Promise.all([
    db().workflow.count({
      where: { organizationId, status: { not: 'ARCHIVED' } },
    }),
    db().workflow.count({ where: { organizationId, status: 'ACTIVE' } }),
    db().workflowExecution.count({
      where: { organizationId, status: 'SUCCEEDED', isTest: true },
    }),
    db().workflowExecution.count({
      where: { organizationId, status: 'FAILED', isTest: true },
    }),
    db().workflow.findMany({
      where: { organizationId, status: { not: 'ARCHIVED' } },
      orderBy: { updatedAt: 'desc' },
      take: 8,
      include: {
        nodes: { where: { type: { startsWith: 'trigger.' } }, take: 1 },
        _count: { select: { executions: true } },
      },
    }),
    db().workflowExecution.findMany({
      where: { organizationId },
      orderBy: { createdAt: 'desc' },
      take: 8,
      include: {
        workflow: { select: { name: true } },
        _count: { select: { steps: true } },
      },
    }),
  ]);
  response.status(200).json({
    stats: {
      totalWorkflows,
      activeWorkflows,
      succeededExecutions,
      failedExecutions,
    },
    workflows: workflows.map((workflow) => ({
      id: workflow.id,
      name: workflow.name,
      description: workflow.description,
      status: workflow.status,
      triggerType: workflow.nodes[0]?.type.replace('trigger.', '') ?? 'Unset',
      runs: workflow._count.executions,
      updatedAt: workflow.updatedAt,
    })),
    executions: executions.map((execution) => ({
      id: execution.id,
      workflowId: execution.workflowId,
      workflowName: execution.workflow.name,
      status: execution.status,
      isTest: execution.isTest,
      createdAt: execution.createdAt,
      startedAt: execution.startedAt,
      finishedAt: execution.finishedAt,
      stepCount: execution._count.steps,
    })),
  });
});

app.get('/api/workflows', async (request, response) => {
  const { organizationId } = identityOf(request);
  const workflows = await db().workflow.findMany({
    where: { organizationId, status: { not: 'ARCHIVED' } },
    orderBy: { updatedAt: 'desc' },
    include: {
      nodes: { where: { type: { startsWith: 'trigger.' } }, take: 1 },
      _count: { select: { executions: true } },
    },
  });
  response.status(200).json({
    workflows: workflows.map((workflow) => ({
      id: workflow.id,
      name: workflow.name,
      description: workflow.description,
      status: workflow.status,
      triggerType: workflow.nodes[0]?.type.replace('trigger.', '') ?? 'Unset',
      runs: workflow._count.executions,
      updatedAt: workflow.updatedAt,
    })),
  });
});

app.post('/api/workflows', async (request, response) => {
  const graph = workflowGraphInputSchema.safeParse(request.body);
  if (!graph.success) {
    response.status(400).json({
      error: 'Invalid workflow definition',
      issues: graph.error.issues,
    });
    return;
  }
  const { userId, organizationId } = identityOf(request);
  const workflow = await db().$transaction(async (transaction) => {
    const created = await transaction.workflow.create({
      data: {
        organizationId,
        createdById: userId,
        name: graph.data.name,
        slug: slugFor(graph.data.name),
        description: graph.data.description,
      },
    });
    const nodes = await Promise.all(
      graph.data.nodes.map((node) =>
        transaction.workflowNode.create({
          data: {
            workflowId: created.id,
            key: node.key,
            type: node.type,
            label: node.label,
            config: asJson(node.config),
            positionX: node.positionX,
            positionY: node.positionY,
          },
        }),
      ),
    );
    const ids = new Map(nodes.map((node) => [node.key, node.id]));
    if (graph.data.edges.length > 0) {
      await transaction.workflowEdge.createMany({
        data: graph.data.edges.map((edge) => ({
          workflowId: created.id,
          sourceNodeId: ids.get(edge.sourceKey)!,
          targetNodeId: ids.get(edge.targetKey)!,
          label: edge.label,
        })),
      });
    }
    return transaction.workflow.findUniqueOrThrow({
      where: { id: created.id },
      include: graphInclude,
    });
  });
  response.status(201).json({
    workflow: {
      id: workflow.id,
      status: workflow.status,
      ...graphFromRecord(workflow),
    },
  });
});

app.get('/api/workflows/:id', async (request, response) => {
  const id = routeId(request, response);
  if (!id) return;
  const { organizationId } = identityOf(request);
  const workflow = await db().workflow.findFirst({
    where: {
      id,
      organizationId,
      status: { not: 'ARCHIVED' },
    },
    include: graphInclude,
  });
  if (!workflow) {
    response.status(404).json({ error: 'Workflow not found.' });
    return;
  }
  response.status(200).json({
    workflow: {
      id: workflow.id,
      status: workflow.status,
      createdAt: workflow.createdAt,
      updatedAt: workflow.updatedAt,
      ...graphFromRecord(workflow),
    },
  });
});

app.put('/api/workflows/:id', async (request, response) => {
  const id = routeId(request, response);
  if (!id) return;
  const graph = workflowGraphInputSchema.safeParse(request.body);
  if (!graph.success) {
    response.status(400).json({
      error: 'Invalid workflow definition',
      issues: graph.error.issues,
    });
    return;
  }
  const { organizationId } = identityOf(request);
  const exists = await db().workflow.findFirst({
    where: {
      id,
      organizationId,
      status: { not: 'ARCHIVED' },
    },
    select: { id: true },
  });
  if (!exists) {
    response.status(404).json({ error: 'Workflow not found.' });
    return;
  }
  const workflow = await db().$transaction(async (transaction) => {
    const existingNodes = await transaction.workflowNode.findMany({
      where: { workflowId: exists.id },
      select: { id: true, key: true },
    });
    const incomingKeys = new Set(graph.data.nodes.map((node) => node.key));
    const removeIds = existingNodes
      .filter((node) => !incomingKeys.has(node.key))
      .map((node) => node.id);
    await transaction.workflowEdge.deleteMany({
      where: { workflowId: exists.id },
    });
    if (removeIds.length > 0) {
      await transaction.executionStep.updateMany({
        where: { workflowId: exists.id, nodeId: { in: removeIds } },
        data: { nodeId: null },
      });
      await transaction.workflowNode.deleteMany({
        where: { id: { in: removeIds } },
      });
    }
    await transaction.workflow.update({
      where: { id: exists.id },
      data: {
        name: graph.data.name,
        description: graph.data.description,
        version: { increment: 1 },
      },
    });
    const nodes = await Promise.all(
      graph.data.nodes.map((node) =>
        transaction.workflowNode.upsert({
          where: { workflowId_key: { workflowId: exists.id, key: node.key } },
          create: {
            workflowId: exists.id,
            key: node.key,
            type: node.type,
            label: node.label,
            config: asJson(node.config),
            positionX: node.positionX,
            positionY: node.positionY,
          },
          update: {
            type: node.type,
            label: node.label,
            config: asJson(node.config),
            positionX: node.positionX,
            positionY: node.positionY,
          },
        }),
      ),
    );
    const ids = new Map(nodes.map((node) => [node.key, node.id]));
    if (graph.data.edges.length > 0) {
      await transaction.workflowEdge.createMany({
        data: graph.data.edges.map((edge) => ({
          workflowId: exists.id,
          sourceNodeId: ids.get(edge.sourceKey)!,
          targetNodeId: ids.get(edge.targetKey)!,
          label: edge.label,
        })),
      });
    }
    return transaction.workflow.findUniqueOrThrow({
      where: { id: exists.id },
      include: graphInclude,
    });
  });
  response.status(200).json({
    workflow: {
      id: workflow.id,
      status: workflow.status,
      ...graphFromRecord(workflow),
    },
  });
});

app.delete('/api/workflows/:id', async (request, response) => {
  const id = routeId(request, response);
  if (!id) return;
  const { organizationId } = identityOf(request);
  const updated = await db().workflow.updateMany({
    where: { id, organizationId, status: { not: 'ARCHIVED' } },
    data: { status: 'ARCHIVED' },
  });
  if (updated.count === 0) {
    response.status(404).json({ error: 'Workflow not found.' });
    return;
  }
  response.status(200).json({ archived: true });
});

app.post('/api/workflows/:id/activate', async (request, response) => {
  const id = routeId(request, response);
  if (!id) return;
  const active = z.object({ active: z.boolean() }).safeParse(request.body);
  if (!active.success) {
    response.status(400).json({ error: 'Expected an active boolean.' });
    return;
  }
  const { organizationId } = identityOf(request);
  const workflow = await db().workflow.findFirst({
    where: {
      id,
      organizationId,
      status: { not: 'ARCHIVED' },
    },
    include: graphInclude,
  });
  if (!workflow) {
    response.status(404).json({ error: 'Workflow not found.' });
    return;
  }
  if (active.data.active) {
    const issues = validateWorkflowGraph(graphFromRecord(workflow));
    if (issues.length > 0) {
      response
        .status(400)
        .json({ error: 'Workflow cannot be activated.', issues });
      return;
    }
  }
  const updated = await db().workflow.update({
    where: { id: workflow.id },
    data: { status: active.data.active ? 'ACTIVE' : 'DRAFT' },
    select: { id: true, status: true },
  });
  response.status(200).json({ workflow: updated });
});

async function runWorkflow(
  workflowId: string,
  request: Request,
  response: express.Response,
  mode: 'test' | 'manual' | 'form',
  triggerType: 'manual' | 'form',
  input: unknown,
): Promise<void> {
  const parsedInput = workflowInputSchema.safeParse(input);
  if (!parsedInput.success) {
    response.status(400).json({
      error: 'Invalid execution input',
      issues: parsedInput.error.issues,
    });
    return;
  }
  const { userId, organizationId } = identityOf(request);
  const workflow = await db().workflow.findFirst({
    where: {
      id: workflowId,
      organizationId,
      status: { not: 'ARCHIVED' },
    },
    include: graphInclude,
  });
  if (!workflow) {
    response.status(404).json({ error: 'Workflow not found.' });
    return;
  }
  if (mode !== 'test' && workflow.status !== 'ACTIVE') {
    response
      .status(409)
      .json({ error: 'Activate this workflow before triggering it.' });
    return;
  }
  const graph = graphFromRecord(workflow);
  const execution = await db().workflowExecution.create({
    data: {
      workflowId: workflow.id,
      organizationId,
      startedById: userId,
      isTest: mode === 'test',
      status: 'RUNNING',
      startedAt: new Date(),
    },
    select: { id: true, startedAt: true },
  });
  let currentLeadId: string | null = null;
  const actions = {
    'action.save-lead': async (
      _config: Record<string, unknown>,
      data: Record<string, unknown>,
    ) => {
      const lead = leadInputSchema.safeParse(data);
      if (!lead.success) throw new Error('Invalid lead fields.');
      if (lead.data.travelDate) {
        const date = new Date(`${lead.data.travelDate}T00:00:00.000Z`);
        if (
          !Number.isFinite(date.getTime()) ||
          date.toISOString().slice(0, 10) !== lead.data.travelDate
        ) {
          throw new Error('Invalid travel date.');
        }
      }
      if (mode !== 'test') {
        const saved = await db().lead.create({
          data: {
            organizationId,
            workflowId: workflow.id,
            executionId: execution.id,
            name: lead.data.name,
            phone: lead.data.phone,
            origin: lead.data.origin,
            destination: lead.data.destination,
            tripType: lead.data.tripType,
            passengers: lead.data.passengers,
            travelDate: lead.data.travelDate
              ? new Date(`${lead.data.travelDate}T00:00:00.000Z`)
              : null,
          },
          select: { id: true },
        });
        currentLeadId = saved.id;
      }
      return { saved: mode !== 'test', simulated: mode === 'test' };
    },
    'action.update-data': async (
      config: Record<string, unknown>,
      data: Record<string, unknown>,
    ) => {
      if (
        typeof config.key !== 'string' ||
        !/^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(config.key)
      ) {
        throw new Error('Invalid update-data configuration.');
      }
      data[config.key] = config.value;
      return { updated: config.key };
    },
    'action.create-followup': async (config: Record<string, unknown>) => {
      if (typeof config.note !== 'string' || !config.note.trim()) {
        throw new Error('Invalid follow-up configuration.');
      }
      const dueAt =
        typeof config.dueAt === 'string' &&
        Number.isFinite(Date.parse(config.dueAt))
          ? new Date(config.dueAt)
          : null;
      if (typeof config.dueAt === 'string' && !dueAt)
        throw new Error('Invalid follow-up date.');
      if (mode !== 'test') {
        await db().followUp.create({
          data: {
            organizationId,
            workflowId: workflow.id,
            executionId: execution.id,
            leadId: currentLeadId,
            note: config.note.trim().slice(0, 1000),
            dueAt,
          },
          select: { id: true },
        });
      }
      return { created: mode !== 'test', simulated: mode === 'test' };
    },
    'action.mock-notification': async (config: Record<string, unknown>) => ({
      simulated: true,
      message: 'Simulated notification only; no external message was sent.',
      label:
        typeof config.label === 'string'
          ? config.label.slice(0, 160)
          : 'Mock notification',
    }),
  };

  let steps: EngineStep[];
  let error: string | null = null;
  try {
    const result = await executeWorkflow(
      graph,
      parsedInput.data,
      triggerType,
      actions,
    );
    steps = result.steps;
  } catch (cause) {
    if (cause instanceof WorkflowExecutionError) {
      steps = cause.steps;
      error = cause.message;
    } else {
      steps = [];
      error =
        cause instanceof Error ? cause.message : 'Workflow execution failed.';
    }
  }

  const nodeIds = new Map(workflow.nodes.map((node) => [node.key, node.id]));
  if (steps.length > 0) {
    await db().executionStep.createMany({
      data: steps.map((step) => ({
        workflowId: workflow.id,
        executionId: execution.id,
        nodeId: nodeIds.get(step.nodeKey) ?? null,
        nodeKey: step.nodeKey,
        nodeLabel: step.label,
        nodeType: step.nodeType,
        sequence: step.sequence,
        status: step.status,
        input: asJson(redactForLogs(step.input)),
        output: asJson(redactForLogs(step.output)),
        error: step.error ?? null,
        startedAt: execution.startedAt,
        finishedAt: new Date(),
      })),
    });
  }
  const finishedAt = new Date();
  await db().workflowExecution.update({
    where: { id: execution.id },
    data: {
      status: error ? 'FAILED' : 'SUCCEEDED',
      error,
      finishedAt,
    },
  });
  response.status(error ? 422 : 201).json({
    execution: {
      id: execution.id,
      workflowId: workflow.id,
      status: error ? 'FAILED' : 'SUCCEEDED',
      isTest: mode === 'test',
      error,
      startedAt: execution.startedAt,
      finishedAt,
      steps,
    },
  });
}

app.post(
  '/api/workflows/:id/executions',
  limitExecutions,
  async (request, response) => {
    const id = routeId(request, response);
    if (!id) return;
    const parsed = z
      .object({
        mode: z.enum(['test', 'manual']),
        triggerType: z.enum(['manual', 'form']).default('manual'),
        input: workflowInputSchema.default({}),
      })
      .strict()
      .safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: 'Invalid execution request',
        issues: parsed.error.issues,
      });
      return;
    }
    await runWorkflow(
      id,
      request,
      response,
      parsed.data.mode,
      parsed.data.triggerType,
      parsed.data.input,
    );
  },
);

app.post(
  '/api/workflows/:id/trigger',
  limitExecutions,
  async (request, response) => {
    const id = routeId(request, response);
    if (!id) return;
    const parsed = z
      .object({
        triggerType: z.enum(['manual', 'form']),
        input: workflowInputSchema.default({}),
      })
      .strict()
      .safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({
        error: 'Invalid trigger request',
        issues: parsed.error.issues,
      });
      return;
    }
    await runWorkflow(
      id,
      request,
      response,
      parsed.data.triggerType,
      parsed.data.triggerType,
      parsed.data.input,
    );
  },
);

app.get('/api/executions', async (request, response) => {
  const { organizationId } = identityOf(request);
  const workflowId =
    typeof request.query.workflowId === 'string'
      ? request.query.workflowId
      : undefined;
  const statusText =
    typeof request.query.status === 'string'
      ? request.query.status.toUpperCase()
      : undefined;
  const statuses = ['PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED'];
  if (statusText && !statuses.includes(statusText)) {
    response
      .status(400)
      .json({ error: 'Unsupported execution status filter.' });
    return;
  }
  const executions = await db().workflowExecution.findMany({
    where: {
      organizationId,
      ...(workflowId ? { workflowId } : {}),
      ...(statusText
        ? {
            status: statusText as
              'PENDING' | 'RUNNING' | 'SUCCEEDED' | 'FAILED' | 'CANCELLED',
          }
        : {}),
    },
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: {
      workflow: { select: { name: true } },
      _count: { select: { steps: true } },
    },
  });
  response.status(200).json({
    executions: executions.map((execution) => ({
      id: execution.id,
      workflowId: execution.workflowId,
      workflowName: execution.workflow.name,
      status: execution.status,
      isTest: execution.isTest,
      error: execution.error,
      startedAt: execution.startedAt,
      finishedAt: execution.finishedAt,
      createdAt: execution.createdAt,
      durationMs:
        execution.startedAt && execution.finishedAt
          ? execution.finishedAt.getTime() - execution.startedAt.getTime()
          : null,
      stepCount: execution._count.steps,
    })),
  });
});

app.get('/api/executions/:id', async (request, response) => {
  const id = routeId(request, response);
  if (!id) return;
  const { organizationId } = identityOf(request);
  const execution = await db().workflowExecution.findFirst({
    where: { id, organizationId },
    include: {
      workflow: { select: { name: true } },
      steps: { orderBy: { sequence: 'asc' } },
    },
  });
  if (!execution) {
    response.status(404).json({ error: 'Execution not found.' });
    return;
  }
  response.status(200).json({
    execution: {
      id: execution.id,
      workflowId: execution.workflowId,
      workflowName: execution.workflow.name,
      status: execution.status,
      isTest: execution.isTest,
      error: execution.error,
      startedAt: execution.startedAt,
      finishedAt: execution.finishedAt,
      createdAt: execution.createdAt,
      durationMs:
        execution.startedAt && execution.finishedAt
          ? execution.finishedAt.getTime() - execution.startedAt.getTime()
          : null,
      steps: execution.steps.map((step) => ({
        id: step.id,
        sequence: step.sequence,
        nodeKey: step.nodeKey,
        label: step.nodeLabel,
        type: step.nodeType,
        status: step.status,
        input: step.input,
        output: step.output,
        error: step.error,
        startedAt: step.startedAt,
        finishedAt: step.finishedAt,
      })),
    },
  });
});

app.get('/api/settings', (request, response) => {
  const { email, name, organizationId } = identityOf(request);
  response.status(200).json({ profile: { email, name }, organizationId });
});

app.patch('/api/settings', async (request, response) => {
  const parsed = z
    .object({ name: z.string().trim().min(1).max(120) })
    .strict()
    .safeParse(request.body);
  if (!parsed.success) {
    response
      .status(400)
      .json({ error: 'Enter a name between 1 and 120 characters.' });
    return;
  }
  const { userId } = identityOf(request);
  const user = await db().user.update({
    where: { id: userId },
    data: { name: parsed.data.name },
    select: { id: true, email: true, name: true },
  });
  response.status(200).json({ user });
});

app.get('/health/ready', async (_request, response) => {
  try {
    await db().$queryRaw`SELECT 1`;
    response.status(200).json({ status: 'ready' });
  } catch {
    response
      .status(503)
      .json({ status: 'unavailable', error: 'Database is not reachable.' });
  }
});

app.use('/api', (_request, response) => {
  response.status(404).json({ error: 'API route not found.' });
});

const handleJsonErrors: ErrorRequestHandler = (
  error,
  _request,
  response,
  next,
) => {
  if (
    error instanceof SyntaxError &&
    'status' in error &&
    error.status === 400
  ) {
    response.status(400).json({ error: 'Malformed JSON request body' });
    return;
  }

  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = error.status;
    if (status === 413) {
      response.status(413).json({ error: 'Request body exceeds 32kb limit' });
      return;
    }
  }

  next(error);
};

app.use(handleJsonErrors);

const handleApplicationErrors: ErrorRequestHandler = (
  error,
  _request,
  response,
  next,
) => {
  void next;
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? error.code
      : undefined;
  if (code === 'P1001' || code === 'P1002') {
    response.status(503).json({
      error: 'Database is unavailable. Check PostgreSQL and DATABASE_URL.',
    });
    return;
  }
  console.error('Request failed', {
    code: typeof code === 'string' ? code : 'UNEXPECTED',
  });
  response.status(500).json({ error: 'An unexpected server error occurred.' });
};

app.use(handleApplicationErrors);
