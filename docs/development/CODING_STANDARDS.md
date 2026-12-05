# Coding Standards & Conventions — NEXUS

## Naming Conventions
- **Components**: PascalCase (e.g., `WorkflowBuilder`, `EnquiryForm`).
- **Hooks**: camelCase starting with `use` (e.g., `useWorkflowState`).
- **Services & Utilities**: camelCase or descriptive file names.
- **Variables & Functions**: camelCase with descriptive intent.
- **Constants**: UPPER_SNAKE_CASE (e.g., `DEFAULT_SESSION_TIMEOUT`).
- **Database Models**: Prisma PascalCase matching table naming.

## Architecture Guidelines
- Strict TypeScript configuration (`strict: true`, `noUncheckedIndexedAccess: true`).
- Modular backend separation into controllers, services, repositories, routes, and validation schemas.
- Full reuse of shared Zod schemas from `@nexus/shared` across client and server.
- Zero raw SQL injection vulnerabilities by utilizing Prisma ORM query builder.
