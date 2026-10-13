import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL must be configured before seeding');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

const developerId = '00000000-0000-4000-8000-000000000001';
const organizationId = '00000000-0000-4000-8000-000000000002';
const workflowId = '00000000-0000-4000-8000-000000000003';
const triggerNodeId = '00000000-0000-4000-8000-000000000004';
const conditionNodeId = '00000000-0000-4000-8000-000000000005';
const edgeId = '00000000-0000-4000-8000-000000000006';
const actionNodeId = '00000000-0000-4000-8000-000000000007';
const actionEdgeId = '00000000-0000-4000-8000-000000000008';

try {
  await prisma.$transaction(async (transaction) => {
    const developer = await transaction.user.upsert({
      where: { email: 'developer@example.test' },
      update: { name: 'Local Developer' },
      create: {
        id: developerId,
        email: 'developer@example.test',
        name: 'Local Developer',
      },
    });

    const organization = await transaction.organization.upsert({
      where: { slug: 'nexus-local-development' },
      update: { name: 'NEXUS Local Development' },
      create: {
        id: organizationId,
        name: 'NEXUS Local Development',
        slug: 'nexus-local-development',
      },
    });

    await transaction.membership.upsert({
      where: {
        organizationId_userId: {
          organizationId: organization.id,
          userId: developer.id,
        },
      },
      update: { role: 'OWNER' },
      create: {
        organizationId: organization.id,
        userId: developer.id,
        role: 'OWNER',
      },
    });

    const workflow = await transaction.workflow.upsert({
      where: {
        organizationId_slug: {
          organizationId: organization.id,
          slug: 'welcome-flow',
        },
      },
      update: {
        name: 'Welcome flow',
        description: 'A safe example graph with a simulated notification.',
        status: 'DRAFT',
      },
      create: {
        id: workflowId,
        organizationId: organization.id,
        createdById: developer.id,
        name: 'Welcome flow',
        slug: 'welcome-flow',
        description: 'A safe example graph with a simulated notification.',
        status: 'DRAFT',
      },
    });

    const triggerNode = await transaction.workflowNode.upsert({
      where: {
        workflowId_key: { workflowId: workflow.id, key: 'start' },
      },
      update: {
        type: 'trigger.manual',
        label: 'Manual start',
        config: {},
        positionX: 0,
        positionY: 0,
      },
      create: {
        id: triggerNodeId,
        workflowId: workflow.id,
        key: 'start',
        type: 'trigger.manual',
        label: 'Manual start',
        config: {},
      },
    });

    const conditionNode = await transaction.workflowNode.upsert({
      where: {
        workflowId_key: { workflowId: workflow.id, key: 'check-greeting' },
      },
      update: {
        type: 'condition',
        label: 'Check greeting',
        config: { field: 'name', operator: 'exists' },
        positionX: 0,
        positionY: 160,
      },
      create: {
        id: conditionNodeId,
        workflowId: workflow.id,
        key: 'check-greeting',
        type: 'condition',
        label: 'Check greeting',
        config: { field: 'name', operator: 'exists' },
        positionX: 0,
        positionY: 160,
      },
    });

    const actionNode = await transaction.workflowNode.upsert({
      where: {
        workflowId_key: { workflowId: workflow.id, key: 'mock-notification' },
      },
      update: {
        type: 'action.mock-notification',
        label: 'Simulate welcome notification',
        config: { label: 'Welcome notification' },
        positionX: 0,
        positionY: 320,
      },
      create: {
        id: actionNodeId,
        workflowId: workflow.id,
        key: 'mock-notification',
        type: 'action.mock-notification',
        label: 'Simulate welcome notification',
        config: { label: 'Welcome notification' },
        positionX: 0,
        positionY: 320,
      },
    });

    await transaction.workflowEdge.upsert({
      where: { id: edgeId },
      update: {
        workflowId: workflow.id,
        sourceNodeId: triggerNode.id,
        targetNodeId: conditionNode.id,
        label: null,
      },
      create: {
        id: edgeId,
        workflowId: workflow.id,
        sourceNodeId: triggerNode.id,
        targetNodeId: conditionNode.id,
      },
    });
    await transaction.workflowEdge.upsert({
      where: { id: actionEdgeId },
      update: {
        workflowId: workflow.id,
        sourceNodeId: conditionNode.id,
        targetNodeId: actionNode.id,
        label: 'true',
      },
      create: {
        id: actionEdgeId,
        workflowId: workflow.id,
        sourceNodeId: conditionNode.id,
        targetNodeId: actionNode.id,
        label: 'true',
      },
    });
  });

  console.log('Seeded safe local development data.');
} finally {
  await prisma.$disconnect();
}
