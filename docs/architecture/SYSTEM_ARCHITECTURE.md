# System Architecture — NEXUS Enterprise Workflow Automation Platform

## 1. High-Level Architecture Overview
NEXUS is engineered as a decoupled, multi-tier monorepo application structured around clean separation of concerns and robust type safety across the entire software stack.

```
┌────────────────────────────────────────────────────────┐
│               Client Browser / Evaluator               │
└──────────────────────────┬─────────────────────────────┘
                           │ HTTPS / HTTP (Cookies & REST)
                           ▼
┌────────────────────────────────────────────────────────┐
│           Presentation Layer (@nexus/web)              │
│       Next.js 16 App Router & React 19 Components      │
└──────────────────────────┬─────────────────────────────┘
                           │ Internal API Proxy / Fetch
                           ▼
┌────────────────────────────────────────────────────────┐
│             API Application Layer (@nexus/api)         │
│               Express 5 REST Router & Middleware       │
└──────┬───────────────────┬────────────────────┬────────┘
       │                   │                    │
       ▼                   ▼                    ▼
┌──────────────┐   ┌───────────────┐   ┌─────────────────┐
│ Auth Module  │   │ Workflow Eng. │   │ Enquiry CRM     │
│ (scrypt/HMAC)│   │ (Topological) │   │ (Multi-Tenant)  │
└──────┬───────┘   └──────┬────────┘   └────────┬────────┘
       │                  │                     │
       └──────────────────┼─────────────────────┘
                          ▼
┌────────────────────────────────────────────────────────┐
│         Data Persistence Layer (@nexus/database)       │
│             Prisma ORM & PostgreSQL 16 DB              │
└────────────────────────────────────────────────────────┘
```

## 2. Core Architectural Layers

### A. Presentation Layer (`apps/web`)
- **Framework**: Next.js 16 (App Router) with Server and Client Components.
- **Styling**: Tailwind CSS & CSS variable design system supporting dark-mode SaaS aesthetics.
- **State & Navigation**: Next.js App Router navigation, React hooks, and modular feature components.

### B. API Application Layer (`apps/api`)
- **Framework**: Express 5 REST API running on Node.js 22.
- **Modules**: Modular separation of concerns into controllers, services, repositories, routes, validation schemas, types, and constants.
- **Security & Middleware**: Rate limiting, CORS restrictions, body size limits, strict Zod input parsing, and cookie-based session verification.

### C. Workflow Execution Engine (`apps/api/src/modules/workflows`)
- **Topological Sorting & Validation**: Evaluates graph connectivity, cycle prevention, and single-trigger rules.
- **Conditional Evaluation**: Safely inspects workflow data context against configured condition operators (`exists`, `equals`, `greater-than`, `less-than`, `contains`).
- **Action Dispatcher**: Executes allowlisted workflow actions (`action.save-lead`, `action.update-data`, `action.create-followup`, `action.mock-notification`) and records granular step execution traces.

### D. Data & Shared Layer (`packages/database`, `packages/shared`)
- **Prisma ORM**: Manages relational models (User, Organization, Membership, Workflow, WorkflowNode, WorkflowEdge, WorkflowExecution, ExecutionStep, Enquiry, AuditLog).
- **Shared Schemas**: Zod runtime validation schemas shared seamlessly across client and server.
