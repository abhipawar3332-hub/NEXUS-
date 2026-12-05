# NEXUS: Enterprise Workflow Automation Platform
## SaaS Product Requirements Document & Architecture

---

### 1. Product Requirements Document (PRD)
- **Product Vision**: To provide organizations of all sizes with a powerful, secure, and intuitive workflow automation platform that unifies process design, conditional routing, reliable execution, and CRM lead capture.
- **Target Audience**:
  - Operations Engineers and IT Administrators configuring business pipelines.
  - Sales and Support Teams managing customer enquiries and automated follow-ups.
  - Enterprise Developers embedding workflow execution in custom applications.
- **Core Value Propositions**:
  - Sub-millisecond topological execution engine with zero silent failures.
  - Comprehensive audit trails and redacting input log security.
  - Enterprise-grade cryptographic session security and multi-tenant isolation.

---

### 2. SaaS Feature Inventory
- **Visual Workflow Builder**: Drag-and-drop / node-based graph editor supporting triggers, conditions, and actions.
- **Starter Template Library**: Pre-built workflow graphs for travel customer enquiries, lead follow-ups, and student registrations.
- **Execution & Simulation Engine**: Instant test runs with simulated mock data and production live execution histories.
- **Admin Enquiry CRM**: Full inbox management with status workflow (`NEW`, `CONTACTED`, `CONVERTED`, `REJECTED`), search filters, and internal notes.
- **User & Organization Settings**: Profile management, secure authentication, and workspace overview analytics.

---

### 3. User Roles and Permissions
- **Owner (`OWNER`)**: Full control over organization settings, member management, billing, and workflow deletion.
- **Administrator (`ADMIN`)**: Can manage workflows, activate/deactivate automations, and review admin enquiry CRM records.
- **Member (`MEMBER`)**: Can create, edit, and test workflow drafts within authorized organization workspaces.

---

### 4. Organization and Workspace Architecture
- Multi-tenant model where every user belongs to one or more Organizations via `Membership` relations.
- All resource queries (workflows, executions, leads, follow-ups) strictly filter by `organizationId`, preventing cross-tenant data access.

---

### 5. Subscription and Pricing Strategy
- **Free Tier**: Up to 3 active workflows, 500 monthly executions, community support.
- **Pro Tier ($49/month)**: Unlimited active workflows, 10,000 monthly executions, advanced conditional branching, priority support.
- **Enterprise Tier (Custom)**: Dedicated cloud tenant, custom action integrations, SLA guarantees, and advanced RBAC.

---

### 6. Payment Integration Roadmap
- **Phase 1**: Stripe Checkout and Customer Portal integration for automated tier subscription management.
- **Phase 2**: Usage-based billing meters for monthly execution overages.
- **Phase 3**: Enterprise invoicing and purchase order workflows.

---

### 7. Security Checklist
- [x] Salted `scrypt` password hashing with constant-time verification (`timingSafeEqual`).
- [x] HMAC-SHA256 signed HTTPOnly, SameSite=Lax session cookies.
- [x] Strict Zod schema validation on all incoming API request payloads.
- [x] Rate limiting on authentication attempts and public enquiry submissions.
- [x] Sensitive data redaction in execution step logging.
- [x] CORS restricted to configured frontend origin with credentials enabled.

---

### 8. API Documentation
- **Authentication**: `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`.
- **Workflows**: `GET /api/workflows`, `POST /api/workflows`, `GET /api/workflows/:id`, `PUT /api/workflows/:id`, `DELETE /api/workflows/:id`, `POST /api/workflows/:id/activate`, `POST /api/workflows/:id/executions`.
- **Executions**: `GET /api/executions`, `GET /api/executions/:id`.
- **Enquiries**: `POST /api/enquiries` (public), `GET /api/admin/enquiries` (admin), `PATCH /api/admin/enquiries/:id` (admin).

---

### 9. Database Backup Strategy
- Automated daily incremental snapshots and weekly full backups managed via cloud PostgreSQL providers (AWS RDS / Google Cloud SQL).
- Point-in-time recovery (PITR) enabled with a 30-day retention window.

---

### 10. Deployment Architecture
- **Frontend**: Deployed on Vercel / Google Cloud Run (Next.js standalone output).
- **Backend**: Node.js containerized Express API running on Google Cloud Run.
- **Database**: Managed PostgreSQL instance accessed via Prisma ORM over secure Unix domain sockets or encrypted TLS connections.

---

### 11. Monitoring and Logging Plan
- Structured JSON logging for API requests and workflow execution errors.
- Real-time application performance monitoring (APM) and error tracking via Sentry.
- Health check monitoring endpoint (`GET /health`) probed every 30 seconds.

---

### 12. Production Launch Checklist
- [x] Environment variables validated (`NEXUS_SESSION_SECRET` ≥32 bytes, `DATABASE_URL` configured).
- [x] Prisma database migrations deployed (`prisma migrate deploy`).
- [x] Production bundle compilation and TypeScript checks verified (`npm run build`).
- [x] ESLint code style enforcement verified (`npm run lint`).
- [x] Automated test suite execution passing (`npm test`).

---

### 13. Future Development Roadmap
- **Q3 2026**: Webhook integration nodes and real-time execution streaming over WebSockets.
- **Q4 2026**: AI workflow generation assistant via Google GenAI SDK.
- **Q1 2027**: Multi-region active-active deployment and advanced analytics dashboards.
