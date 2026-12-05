# REST API Documentation — NEXUS

## Base URL
- Development: `http://localhost:4000/api`
- Production: `https://<your-domain>/api`

## Authentication & Security
- All authenticated endpoints require a valid `nexus_session` HTTPOnly, SameSite=Lax signed session cookie.
- CSRF protection is enforced via SameSite cookies and custom CORS policy.
- Rate limiting is applied to authentication attempts and public enquiry submissions.

---

## Endpoint Specifications

### 1. Authentication (`/api/auth`)
- **`POST /api/auth/register`**
  - *Request Body*: `{ email, password, name? }`
  - *Response*: `{ user: { id, email, name, role } }` (HTTP 201)
- **`POST /api/auth/login`**
  - *Request Body*: `{ email, password }`
  - *Response*: `{ user: { id, email, name, role } }` (HTTP 200)
- **`POST /api/auth/logout`**
  - *Response*: `{ ok: true }` (HTTP 200)
- **`GET /api/auth/me`**
  - *Response*: `{ user: { id, email, name, role }, organizationId }` (HTTP 200)

### 2. Workflows (`/api/workflows`)
- **`GET /api/workflows`** — List workspace workflows.
- **`POST /api/workflows`** — Create a new workflow graph.
- **`GET /api/workflows/:id`** — Get workflow details.
- **`PUT /api/workflows/:id`** — Update workflow definition.
- **`DELETE /api/workflows/:id`** — Archive a workflow.
- **`POST /api/workflows/:id/activate`** — Toggle workflow active state.
- **`POST /api/workflows/:id/executions`** — Execute workflow test run.

### 3. Executions (`/api/executions`)
- **`GET /api/executions`** — List execution run history.
- **`GET /api/executions/:id`** — Get detailed step timeline for an execution.

### 4. Public & Admin Enquiries (`/api/enquiries`, `/api/admin/enquiries`)
- **`POST /api/enquiries`** — Submit public customer/lead enquiry (with honeypot anti-spam).
- **`GET /api/admin/enquiries`** — List incoming enquiries with status and search filters (Admin only).
- **`PATCH /api/admin/enquiries/:id`** — Update enquiry status or internal notes (Admin only).
- **`DELETE /api/admin/enquiries/:id`** — Permanently delete an enquiry (Admin only).
