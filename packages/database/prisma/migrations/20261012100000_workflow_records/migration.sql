CREATE TABLE "Lead" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "organizationId" UUID NOT NULL,
    "workflowId" UUID NOT NULL,
    "executionId" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "phone" VARCHAR(40) NOT NULL,
    "tripType" VARCHAR(80) NOT NULL,
    "passengers" INTEGER NOT NULL,
    "travelDate" DATE,
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "FollowUp" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "organizationId" UUID NOT NULL,
    "workflowId" UUID NOT NULL,
    "executionId" UUID NOT NULL,
    "leadId" UUID,
    "note" VARCHAR(1000) NOT NULL,
    "dueAt" TIMESTAMPTZ(6),
    "completedAt" TIMESTAMPTZ(6),
    "createdAt" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "FollowUp_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Lead_organizationId_createdAt_idx" ON "Lead"("organizationId", "createdAt");
CREATE INDEX "Lead_workflowId_createdAt_idx" ON "Lead"("workflowId", "createdAt");
CREATE INDEX "FollowUp_organizationId_dueAt_idx" ON "FollowUp"("organizationId", "dueAt");
CREATE INDEX "FollowUp_workflowId_createdAt_idx" ON "FollowUp"("workflowId", "createdAt");
CREATE INDEX "FollowUp_leadId_idx" ON "FollowUp"("leadId");

ALTER TABLE "Lead" ADD CONSTRAINT "Lead_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_organizationId_workflowId_fkey"
    FOREIGN KEY ("organizationId", "workflowId") REFERENCES "Workflow"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_workflowId_executionId_fkey"
    FOREIGN KEY ("workflowId", "executionId") REFERENCES "WorkflowExecution"("workflowId", "id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "FollowUp" ADD CONSTRAINT "FollowUp_organizationId_fkey"
    FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FollowUp" ADD CONSTRAINT "FollowUp_organizationId_workflowId_fkey"
    FOREIGN KEY ("organizationId", "workflowId") REFERENCES "Workflow"("organizationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FollowUp" ADD CONSTRAINT "FollowUp_workflowId_executionId_fkey"
    FOREIGN KEY ("workflowId", "executionId") REFERENCES "WorkflowExecution"("workflowId", "id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "FollowUp" ADD CONSTRAINT "FollowUp_leadId_fkey"
    FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ExecutionStep" ADD COLUMN "nodeKey" VARCHAR(80) NOT NULL DEFAULT '';
ALTER TABLE "ExecutionStep" ADD COLUMN "nodeLabel" VARCHAR(160) NOT NULL DEFAULT '';
ALTER TABLE "ExecutionStep" ADD COLUMN "nodeType" VARCHAR(80) NOT NULL DEFAULT '';
ALTER TABLE "WorkflowExecution" ADD COLUMN "isTest" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "User" ADD COLUMN "passwordHash" VARCHAR(160);

UPDATE "WorkflowNode" AS node
SET "type" = 'trigger.manual',
    "config" = '{}'::jsonb,
    "updatedAt" = CURRENT_TIMESTAMP
FROM "Workflow" AS workflow
JOIN "Organization" AS organization
  ON organization."id" = workflow."organizationId"
WHERE node."workflowId" = workflow."id"
  AND organization."slug" = 'nexus-local-development'
  AND workflow."slug" = 'welcome-flow'
  AND node."key" = 'start'
  AND node."type" = 'trigger'
  AND node."config"->>'trigger' = 'manual-preview';

UPDATE "WorkflowNode" AS node
SET "config" = (node."config" - 'variable')
    || jsonb_build_object('field', node."config"->'variable'),
    "updatedAt" = CURRENT_TIMESTAMP
FROM "Workflow" AS workflow
JOIN "Organization" AS organization
  ON organization."id" = workflow."organizationId"
WHERE node."workflowId" = workflow."id"
  AND organization."slug" = 'nexus-local-development'
  AND workflow."slug" = 'welcome-flow'
  AND node."key" = 'check-greeting'
  AND node."type" = 'condition'
  AND node."config" ? 'variable'
  AND NOT node."config" ? 'field';

INSERT INTO "WorkflowNode" (
    "workflowId", "key", "type", "label", "config",
    "positionX", "positionY", "updatedAt"
)
SELECT workflow."id", 'mock-notification', 'action.mock-notification',
       'Simulate welcome notification', '{"label":"Welcome notification"}'::jsonb,
       0, 320, CURRENT_TIMESTAMP
FROM "Workflow" AS workflow
JOIN "Organization" AS organization
  ON organization."id" = workflow."organizationId"
WHERE organization."slug" = 'nexus-local-development'
  AND workflow."slug" = 'welcome-flow'
  AND NOT EXISTS (
      SELECT 1 FROM "WorkflowNode" AS node
      WHERE node."workflowId" = workflow."id"
        AND node."key" = 'mock-notification'
  );

INSERT INTO "WorkflowEdge" (
    "workflowId", "sourceNodeId", "targetNodeId", "label", "updatedAt"
)
SELECT workflow."id", condition_node."id", action_node."id", 'true',
       CURRENT_TIMESTAMP
FROM "Workflow" AS workflow
JOIN "Organization" AS organization
  ON organization."id" = workflow."organizationId"
JOIN "WorkflowNode" AS condition_node
  ON condition_node."workflowId" = workflow."id"
 AND condition_node."key" = 'check-greeting'
JOIN "WorkflowNode" AS action_node
  ON action_node."workflowId" = workflow."id"
 AND action_node."key" = 'mock-notification'
WHERE organization."slug" = 'nexus-local-development'
  AND workflow."slug" = 'welcome-flow'
  AND NOT EXISTS (
      SELECT 1 FROM "WorkflowEdge" AS edge
      WHERE edge."workflowId" = workflow."id"
        AND edge."sourceNodeId" = condition_node."id"
        AND edge."targetNodeId" = action_node."id"
  );
