# NEXUS: Enterprise Workflow Automation Platform
## B.Tech Computer Science Major Project Report

---

### 1. Abstract
NEXUS is an enterprise-grade workflow automation and business process orchestration platform designed to empower organizations to design, validate, execute, and monitor automated operational pipelines. Built using a modern full-stack TypeScript architecture (Next.js, Express, Prisma ORM, and PostgreSQL), NEXUS features an intuitive visual workflow builder, real-time topological validation, cycle detection, conditional branching, automated action execution (lead capture, data updating, follow-ups, and notifications), secure cryptographic session authentication, and an administrative enquiry management CRM. This report documents the comprehensive system architecture, requirements specification, database design, implementation details, testing results, and future scope of the platform.

---

### 2. Introduction
In modern software engineering, workflow automation is critical for reducing manual operational friction, synchronizing distributed systems, and ensuring consistent execution of business logic. Many existing workflow automation tools are either overly complex, opaque, or lack strong type-safety and robust topological validation. NEXUS addresses these challenges by providing a modular, type-safe, and high-performance workflow automation engine equipped with robust graph traversal algorithms, strict access control, and a polished dark-mode SaaS user interface.

---

### 3. Problem Statement
Organizations frequently struggle with disconnected data siloes, manual customer enquiry handling, unverified business process logic, and lack of real-time visibility into workflow execution outcomes. Manual follow-ups lead to missed opportunities, while unstructured automation scripts suffer from silent failures, circular dependencies, and lack of audit trails. 

**Core Challenges Addressed:**
- Lack of compile-time and runtime validation for complex workflow graphs.
- Absence of structured step-by-step execution history and error attribution.
- Security vulnerabilities in legacy session management and unauthenticated API endpoints.
- Fragmented lead and customer enquiry tracking across disparate communication channels.

---

### 4. Objectives
- Design and implement a scalable, full-stack workflow automation platform using TypeScript, Next.js, and Express.
- Develop a robust graph execution engine supporting topological sorting, cycle prevention, condition evaluation, and action dispatching.
- Implement secure cryptographic authentication utilizing salted `scrypt` hashing and HMAC-SHA256 signed HTTPOnly cookies.
- Provide comprehensive workspace and organization data isolation enforcing strict multi-tenant boundaries.
- Build an administrative CRM for incoming customer enquiries with status management and filtering.
- Ensure production-grade reliability with comprehensive unit and integration test coverage.

---

### 5. Scope
- **In Scope:** Visual workflow builder, trigger configuration (form / manual), conditional routing, action handlers (save lead, update data, create follow-up, mock notification), test and live execution runs, step timeline visualization, admin enquiry management, user profile settings, and starter templates.
- **Out of Scope:** Third-party cloud webhook listeners (e.g., incoming Stripe or GitHub webhooks in this academic release), distributed message broker queues (e.g., RabbitMQ/Kafka clusters), and multi-region database replication.

---

### 6. Existing System
Traditional enterprise automation relies on custom internal cron scripts, brittle point-to-point API integrations, or proprietary black-box automation suites. 
- **Limitations:** High licensing costs, proprietary lock-in, opaque execution debugging, lack of source-level customization, and insufficient type safety leading to runtime production faults.

---

### 7. Proposed System
NEXUS introduces a unified, open-architecture workflow orchestration platform. 
- **Advantages:** Full-stack TypeScript type safety via shared Zod schemas, transparent step-by-step execution tracing with input/output redaction, robust topological graph validation preventing loops and invalid topologies, and zero-downtime database migrations via Prisma ORM.

---

### 8. Software Requirements Specification (SRS)
- **Functional Requirements:**
  - User registration and secure login with session persistence.
  - CRUD operations for workflow graphs (nodes and directed edges).
  - Topological validation of workflow structure prior to activation.
  - Test and live execution modes with detailed step audit logs.
  - Public enquiry submission with rate limiting and honeypot spam protection.
  - Admin management of enquiry status (`NEW`, `CONTACTED`, `CONVERTED`, `REJECTED`).
- **Non-Functional Requirements:**
  - High availability and sub-second API response times.
  - Robust error handling and graceful degradation.
  - Secure session management with CSRF mitigation (`SameSite=Lax`, `HttpOnly`).
  - WCAG-compliant accessible UI typography and form controls.

---

### 9. Technology Stack
- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS / Custom CSS variable design system.
- **Backend:** Node.js 22, Express 5, TypeScript, Zod schema validation.
- **Database & ORM:** PostgreSQL 16, Prisma ORM 6 with Driver Adapters (`@prisma/adapter-pg`).
- **Authentication & Security:** Node.js `node:crypto` (`scrypt`, `timingSafeEqual`, `createHmac`).
- **Development & Testing:** Node.js native test runner (`node:test`), ESLint 9, Prettier.

---

### 10. System Architecture
NEXUS adopts a decoupled client-server monorepo architecture:
- **Presentation Layer (`@nexus/web`)**: Next.js server and client components rendering the SaaS workspace, workflow editor canvas, and admin CRM.
- **API Application Layer (`@nexus/api`)**: Express REST API exposing authentication, workflow CRUD, execution dispatchers, and enquiry endpoints.
- **Workflow Engine (`@nexus/api/workflow-engine.ts`)**: Core graph execution processor evaluating triggers, conditions, and actions.
- **Data & Shared Packages (`@nexus/database`, `@nexus/shared`)**: Prisma schema, client bindings, and shared Zod validation schemas.

---

### 11. Database Design and ER Diagram
The relational database schema comprises 8 core PostgreSQL tables managed via Prisma:
1. **User**: Authentication credentials, names, and roles (`USER`, `ADMIN`).
2. **Organization**: Multi-tenant workspace entities.
3. **Membership**: Junction table linking Users to Organizations with roles (`OWNER`, `ADMIN`, `MEMBER`).
4. **Workflow**: Saved workflow graphs, statuses (`DRAFT`, `ACTIVE`, `ARCHIVED`), and versioning.
5. **WorkflowNode**: Individual trigger, condition, and action nodes with JSON configuration.
6. **WorkflowEdge**: Directed connections between nodes with optional branch labels (`true`, `false`).
7. **WorkflowExecution**: Record of test or live execution runs, status, duration, and error logs.
8. **ExecutionStep**: Granular timeline steps recording inputs, outputs, and status per node.
9. **Enquiry**: Customer and lead contact submissions with status tracking and internal notes.
10. **AuditLog**: System event audit trail.

---

### 12. Data Flow Diagrams (DFD)
- **DFD Level 0 (Context Diagram):** User submits credentials/workflow definitions → NEXUS Platform validates and executes → Returns execution timelines and enquiry confirmations.
- **DFD Level 1:** Authentication Service verifies credentials against PostgreSQL; Workflow Editor parses graph definitions through Zod validation; Execution Engine traverses nodes and records step traces.
- **DFD Level 2:** Execution Engine evaluates condition expressions against workflow data context, branches execution flow, and dispatches action handlers.

---

### 13. Use Case Diagram
- **Actors:** Unauthenticated Visitor, Authenticated User (Workspace Member), Administrator.
- **Use Cases:** Register/Login, Create Workflow, Validate Workflow, Execute Test Run, View Execution History, Submit Enquiry, Manage Enquiry CRM, Update Profile Settings.

---

### 14. UML Diagrams
- **Class Diagram:** `User` (1:N) `Membership` (N:1) `Organization` (1:N) `Workflow` (1:N) `WorkflowNode` & `WorkflowEdge`, `WorkflowExecution` (1:N) `ExecutionStep`.
- **Sequence Diagram (Workflow Execution):** Client requests execution → API authenticates session → Engine loads graph nodes/edges → Topological traversal executes steps sequentially → Results saved to DB and returned to client.

---

### 15. Module Description
- **Auth Module (`auth.ts` / `app.ts`):** Password hashing, verification, cookie signing, and session middleware.
- **Engine Module (`workflow-engine.ts`):** Graph validation, topological sort, condition matcher, and action runners.
- **Workflow Editor Module (`workflows/[id]/page.tsx`):** Canvas state management, node configuration, and test simulation.
- **Enquiry CRM Module (`admin/enquiries/page.tsx`):** Inbox filtering, status updates, and internal note annotations.

---

### 16. Implementation Details
Implemented in strict TypeScript with ESM modules. State validation is enforced at runtime via Zod schemas shared between client and server (`@nexus/shared`), ensuring complete schema alignment across the full stack.

---

### 17. Testing Documentation
- Tested using Node.js native test runner (`node:test`) and Node assertion library (`node:assert/strict`).
- **Test Suites:**
  - `auth.test.ts`: Password hashing entropy and role-based access control.
  - `workflow-engine.test.ts`: Graph cycle detection, condition branching, and execution simulation.
  - `app.test.ts`: API endpoint protection, CORS security, request size limits, and validation error responses.
- **Result:** 27/27 tests passing successfully.

---

### 18. Results and Screenshots
- Successfully verified production builds (`npm run build`), type checking (`tsc`), and linting (`eslint`).
- All navigation pages (`/`, `/app/dashboard`, `/app/workflows`, `/app/templates`, `/app/executions`, `/app/admin/enquiries`, `/enquire`) load and execute correctly.

---

### 19. Limitations
- Single-region PostgreSQL database deployment in current academic configuration.
- External webhook delivery is currently simulated (`action.mock-notification`) rather than dispatching outbound HTTP webhooks to third-party endpoints.

---

### 20. Future Scope
- Integration of distributed message queues (BullMQ / Redis) for asynchronous background workflow execution.
- Implementation of AI-assisted workflow graph generation via Google GenAI SDK.
- Outbound webhook node integrations (Slack, Discord, custom HTTP POST).

---

### 21. Conclusion
NEXUS successfully delivers a robust, secure, and production-ready workflow automation platform. By combining type-safe full-stack engineering, rigorous cryptographic authentication, and a modular graph execution engine, NEXUS serves as both an exemplary B.Tech major project and a viable foundation for a commercial SaaS product.

---

### 22. References
1. Next.js Documentation (App Router & Server Components).
2. Prisma ORM Documentation & Driver Adapters.
3. Express.js API Framework Guide.
4. Zod TypeScript-first Schema Validation.
5. Node.js Crypto API Specifications.

---

### 23. Viva Questions and Answers
- **Q1: Why did you choose Prisma ORM over raw SQL?**
  A: Prisma provides type-safe database access, automated migrations, relationship handling, and seamless TypeScript integration, eliminating SQL injection risks while ensuring schema consistency.
- **Q2: How does NEXUS prevent infinite loops in workflow execution?**
  A: The workflow engine enforces strict topological validation and cycle detection algorithms before workflow activation and execution.
- **Q3: How are passwords secured in NEXUS?**
  A: Passwords are hashed using cryptographic `scrypt` with a unique 16-byte random salt and verified in constant time via `timingSafeEqual` to prevent timing attacks.
- **Q4: How is multi-tenant organization isolation achieved?**
  A: Every workspace resource (workflows, executions, leads) is scoped by `organizationId`, enforced through database foreign keys and session membership validation.
