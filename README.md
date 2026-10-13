# NEXUS

NEXUS is a PostgreSQL-backed workflow automation platform with a Next.js
workspace, an Express API, shared Zod schemas, and a Prisma database package.
Its server-side runner supports a small allowlist of deterministic trigger,
condition, and action handlers. It never runs user-supplied JavaScript, SQL, or
shell commands, and external notifications are simulated.

## Requirements

- Node.js 20.9 or newer
- npm 10 or newer
- PostgreSQL 13 or newer

## Local setup

Install the repository's declared workspace dependencies:

```powershell
npm install
```

Configure the API and database environments without committing either `.env`
file:

```powershell
Copy-Item apps\api\.env.example apps\api\.env
Copy-Item packages\database\.env.example packages\database\.env
```

Set `DATABASE_URL` in `packages\database\.env` to the PostgreSQL connection
string for your local NEXUS database. The API loads this file for local
development when `DATABASE_URL` is not already configured in its environment.
Set `NEXUS_SESSION_SECRET` in `apps\api\.env` to a private random value of at
least 32 bytes. The API will refuse to start without it. Do not put this
session secret or `DATABASE_URL` in the web environment or commit either
value. `NEXUS_API_TOKEN` is only used by the legacy definition-validation
endpoint; account sessions use signed, HttpOnly user cookies and never use that
shared token as authentication.

The web app uses `NEXUS_API_URL` as its server-side API rewrite destination.
It defaults to `http://localhost:4000`; change it in `apps\web\.env` only when
the API is hosted elsewhere. `NEXUS_WEB_ORIGIN` in `apps\api\.env` is the exact
browser origin allowed for credentialed cross-origin requests (for example,
`https://app.example.com`); wildcards are not accepted.

## Database

All existing migrations are retained. The additive migrations add password
hash storage, execution mode and node snapshots, validated lead/follow-up
records, travel origin/destination fields, system user roles, and enquiry
records. Existing users receive the standard `USER` role, and existing lead
rows receive empty origin/destination values; no existing rows are deleted.
Once PostgreSQL is running and `DATABASE_URL` is configured, validate,
generate, and apply migrations without resetting the database:

```powershell
npm run db:validate
npm run db:generate
npm run db:migrate
```

For a hosted production database, use `npm run db:deploy` to apply already
committed migrations. Do not use `prisma migrate reset` against user data.

The API uses organization membership to scope workflows, executions, leads,
and follow-ups. Registration creates a standard user and a private owner
workspace; workspace ownership does not grant administrator access. Public
enquiries are stored separately and can be associated with the signed-in user.
Only users with the explicit system `ADMIN` role can read, change, or delete
enquiries, including internal notes.
Passwords are stored as salted scrypt hashes; browser sessions are signed,
HttpOnly, SameSite=Lax cookies with a seven-day lifetime.

### Administrator provisioning

There is no public default administrator account, and registration rejects
role fields. To promote an account that has already registered, run this
operator-only command from PowerShell after configuring the API and database
environment and applying migrations:

```powershell
$env:NEXUS_CONFIRM_ADMIN_PROMOTION = 'PROMOTE_EXISTING_ACCOUNT'
npm run admin:promote --workspace @nexus/api -- admin@example.com
Remove-Item Env:NEXUS_CONFIRM_ADMIN_PROMOTION
```

The command requires a valid existing account and workspace membership. It
uses the configured database connection directly and does not change the
account password. Keep database access restricted to trusted operators.
Administrators can then sign in and open **Enquiries** from the workspace
sidebar. Public visitors can submit a request at `/enquire`; submissions are
validated, associated with the current account when a valid session is
present, and limited to five per client IP in a 15-minute window in each API
process. Configure equivalent edge-level rate limits when running multiple
API instances.

## Run locally

Start the API and web app in separate terminals:

```powershell
npm run dev:api
npm run dev:web
```

- Web application: <http://localhost:3000>
- API health: <http://localhost:4000/health>
- API and database readiness: <http://localhost:4000/health/ready>

Register from the landing page or visit `/register`. Authenticated workspace
routes live under `/app`.

Real API-backed operation is the default. Set
`NEXT_PUBLIC_NEXUS_DEMO_MODE=true` only when you explicitly want browser-local
demonstration data; these records are not PostgreSQL persistence and demo
authentication is not production-secure. Keep this variable false or unset for
real registration/login and authenticated API requests. `npm run dev:web`
builds the shared package first so its current public exports are available to
Next.js.

## Workflow behavior

- Graph definitions and connections are validated with shared Zod schemas.
- Supported triggers are manual and authenticated customer-form submissions.
- Conditions support equals, not-equals, greater-than, less-than, contains,
  and exists comparisons.
- Allowlisted actions save validated travel leads, update execution data,
  create follow-up records, or create clearly labelled simulated notifications.
- Workflows are limited to 30 nodes and loops are rejected. Actions execute
  server-side and each result is retained with its execution.
- Test runs persist their execution and step results but simulate lead and
  follow-up writes. Live form/manual triggers persist records. No real email,
  SMS, public webhook, or third-party integration is configured.
- Sensitive fields such as names, phone numbers, and travel dates are redacted
  from execution step logs.

## Hosted deployment readiness

Deploy the Next.js app as a Node.js server and the Express API as a separate
Node.js service, with a managed PostgreSQL instance. Configure these variables
in the respective hosting secret/configuration stores (not in source control):

- Database: `DATABASE_URL` (private PostgreSQL URL, with the provider's required
  TLS options).
- API: `PORT`, `NEXUS_SESSION_SECRET` (at least 32 random bytes),
  `NEXUS_WEB_ORIGIN` (exact public frontend origin), and `DATABASE_URL`.
- Web: `NEXUS_API_URL` (API origin reachable by the Next.js server at build/run
  time) and `NEXT_PUBLIC_NEXUS_DEMO_MODE=false`.

Build with `npm ci` and `npm run build`. Apply committed database migrations
with `npm run db:deploy` before routing traffic. Start services with
`npm run start --workspace @nexus/api` and
`npm run start --workspace @nexus/web`, setting `PORT` and the deployment
platform's public web port as required. Check `/health` for API process health
and `/health/ready` for database connectivity after deployment. Keep the API
and database private where the hosting topology permits, enforce TLS at the
edge, and never expose database or session secrets through `NEXT_PUBLIC_*`.

## Checks

```powershell
npm test
npm run lint
npm run format:check
npm run build
```

Tests include isolated API requests and pure workflow-engine cases. The
database-backed registration and workflow journey additionally requires a
reachable PostgreSQL server with all committed migrations applied.
