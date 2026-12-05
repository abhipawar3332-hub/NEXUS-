# Database Schema & Models — NEXUS

## Overview
The NEXUS persistence layer uses PostgreSQL 16 managed via Prisma ORM 6. All primary identifiers are UUIDs generated via `gen_random_uuid()`, and timestamps utilize timezone-aware `Timestamptz(6)` types.

---

## Core Models

### 1. User
- `id`: UUID (Primary Key)
- `email`: VarChar(320) (Unique)
- `passwordHash`: VarChar(160) (scrypt hash)
- `name`: VarChar(120)
- `role`: UserRole (`USER`, `ADMIN`)
- `createdAt`, `updatedAt`: Timestamptz(6)

### 2. Organization
- `id`: UUID (Primary Key)
- `name`: VarChar(160)
- `slug`: VarChar(80) (Unique)
- `createdAt`, `updatedAt`: Timestamptz(6)

### 3. Membership
- Links Users to Organizations with roles (`OWNER`, `ADMIN`, `MEMBER`).

### 4. Workflow & WorkflowNode / WorkflowEdge
- Stores directed acyclic graph definitions, statuses (`DRAFT`, `ACTIVE`, `ARCHIVED`), nodes with JSON configuration, and edges with branch labels.

### 5. WorkflowExecution & ExecutionStep
- Records test and live execution runs, durations, error traces, and granular step timelines with JSON input/output data.

### 6. Enquiry
- Stores customer enquiries and leads with status tracking (`NEW`, `CONTACTED`, `CONVERTED`, `REJECTED`) and internal notes.
