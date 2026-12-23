# SupportDesk Day 19 — Backend API Inventory & Testing Preparation

**Role:** Senior QA Engineer and Backend API Auditor  
**Project:** SupportDesk  
**Target Environments:** Local Development (`http://localhost:3000`), CI/Docker Staging  
**Audit Date:** November 30, 2026  
**Document Status:** Complete & Verified Against Source Code

---

## 1. Executive Summary & Audit Scope

This document provides a comprehensive, read-only architectural audit and test preparation inventory for the SupportDesk backend API. All findings, route definitions, schemas, and security controls have been validated against route registrations, Express middleware pipelines, Prisma models, and Zod validation schemas.

### 1.1 Discovery Statistics
* **Total Discovered Endpoints:** 23 endpoints
* **Total Route Modules:** 8 (`health`, `docs`, `auth`, `users`, `tickets`, `comments`, `ai`, `audit-logs`)
* **Total Proposed Test Cases:** 35 structured test cases
* **Global Response Envelope Format:** Standardized `{ data, error, meta }` format across all endpoints (with SSE streaming on the AI suggestion endpoint)
* **Codebase State:** 100% Read-Only inspection. Zero modifications to application source code, configuration files, test files, or database schemas.

### 1.2 Summary by Module Category

| Category | Route Prefix | Endpoint Count | Authentication Requirement | Default Access Role |
| :--- | :--- | :---: | :--- | :--- |
| **System & Health** | `/health` | 3 | Public (Unauthenticated) | All |
| **Documentation** | `/docs` | 2 | Public (Unauthenticated) | All |
| **Authentication** | `/api/v1/auth` | 2 | Public (Rate-Limited Login) | All (Register creates `CUSTOMER`) |
| **Users** | `/api/v1/users` | 5 | Bearer JWT (Strict Admin) | `ADMIN` only |
| **Tickets** | `/api/v1/tickets` | 6 | Bearer JWT | `CUSTOMER`, `AGENT`, `ADMIN` |
| **Comments** | `/api/v1/tickets/:ticketId/comments` | 2 | Bearer JWT | `CUSTOMER` (public only), `AGENT`, `ADMIN` |
| **AI Assistant** | `/api/v1/tickets/:id/ai` | 2 | Bearer JWT (Rate-Limited 10/min) | `AGENT`, `ADMIN` (Staff only) |
| **Audit Logs** | `/api/v1/audit-logs` | 1 | Bearer JWT (Strict Admin) | `ADMIN` only |
| **TOTAL** | | **23** | | |

---

## 2. Global Architecture & Perimeter Specifications

### 2.1 Request Headers
* `Content-Type: application/json` — Required for all `POST` and `PATCH` requests carrying JSON payloads.
* `Authorization: Bearer <JWT>` — Required for all protected endpoints. Format must strictly be `Bearer <token>`.
* `X-Request-Id: <uuid>` — Optional client request tracking ID. Preserved by the server logging middleware and returned in response headers.

### 2.2 Response Envelope Contract
Every JSON response conforms to the following schema:
```json
{
  "data": <Object | Array | null>,
  "error": null | {
    "code": "STRING_ERROR_CODE",
    "message": "Human-readable description",
    "details": <Array | Object | optional>
  },
  "meta": {
    "pagination": { "page": 1, "limit": 20, "total": 42, "totalPages": 3 },
    ...
  }
}
```

### 2.3 Authentication & Token Claims
* **Algorithm:** HS256 (`env.JWT_SECRET`)
* **Token Claims Payload:**
  ```json
  {
    "userId": "UUID",
    "email": "user@example.com",
    "role": "CUSTOMER | AGENT | ADMIN",
    "iat": 1732950000,
    "exp": 1733036400
  }
  ```
* **Authentication Middleware:** `authenticate` verifies token signature, checks finite numeric timestamps (`exp > iat`), and populates `req.user`.
* **Authorization Middleware:** `authorize(...roles)` checks `req.user.role`. Rejects unauthorized users with `403 Forbidden` (`FORBIDDEN`).

### 2.4 Tenant Isolation Policy
SupportDesk enforces strict customer tenant boundaries:
1. **Ownership Filtering:** Customer queries (`GET /api/v1/tickets`, `GET /api/v1/tickets/stats`) automatically append `createdById: user.id`. Customers never see tickets created by other users.
2. **Anti-Enumeration 404:** When a Customer requests, updates, or comments on a ticket belonging to another customer (`GET /api/v1/tickets/:id`, `PATCH /api/v1/tickets/:id`, `GET /api/v1/tickets/:ticketId/comments`, `POST /api/v1/tickets/:ticketId/comments`), the API responds with `404 Not Found` (rather than `403 Forbidden`). This prevents malicious actors from probing ticket UUIDs.
3. **Internal Note Redaction:** Customer responses for comments filter out records where `isInternal: true`. If a Customer attempts to submit `isInternal: true`, the API responds with `403 Forbidden`.
4. **Immutable Creator ID:** `createdById` and comment `authorId` are unconditionally extracted from the verified JWT identity, ignoring any client-supplied payload IDs.

---

## 3. Comprehensive Endpoint Inventory

### 3.1 Category 1: System & Health Monitoring

#### 1. `GET /health`
* **Summary:** Primary operational health check.
* **Authentication:** None (Public).
* **Headers:** None required.
* **Query Parameters:** None.
* **Behavior:** Checks live connectivity to PostgreSQL (`SELECT 1`) and Redis (`PING`) with a 2000ms timeout.
* **Status Codes:**
  * `200 OK`: All dependencies healthy (`data.status = "ok"`).
  * `503 Service Unavailable`: PostgreSQL or Redis degraded or timed out (`data.status = "degraded"`).
* **Response Example (200):**
  ```json
  {
    "data": {
      "status": "ok",
      "uptime": 3612.45,
      "timestamp": "2026-11-30T10:00:00.000Z",
      "checks": {
        "database": { "status": "up", "latencyMs": 4 },
        "redis": { "status": "up", "latencyMs": 2 }
      }
    },
    "error": null,
    "meta": {}
  }
  ```

#### 2. `GET /health/live`
* **Summary:** Kubernetes / Docker liveness probe.
* **Authentication:** None (Public).
* **Behavior:** Fast return verifying the Node.js event loop is not deadlocked.
* **Status Codes:** `200 OK`.
* **Response Example (200):**
  ```json
  {
    "data": {
      "status": "ok",
      "uptime": 3612.50,
      "timestamp": "2026-11-30T10:00:00.050Z"
    },
    "error": null,
    "meta": {}
  }
  ```

#### 3. `GET /health/ready`
* **Summary:** Readiness probe for load balancers.
* **Authentication:** None (Public).
* **Status Codes:**
  * `200 OK`: Database and Redis both reachable (`status: "ready"`).
  * `503 Service Unavailable`: One or both backing services unavailable.
* **Response Example (200):**
  ```json
  {
    "data": {
      "status": "ready",
      "database": "up",
      "redis": "up",
      "timestamp": "2026-11-30T10:00:00.000Z"
    },
    "error": null,
    "meta": {}
  }
  ```

---

### 3.2 Category 2: API Documentation

#### 4. `GET /docs/openapi.json`
* **Summary:** Raw OpenAPI 3.0.3 specification JSON.
* **Authentication:** None (Public).
* **Headers:** `Accept: application/json`
* **Status Codes:** `200 OK`.

#### 5. `GET /docs` (and `/docs/`)
* **Summary:** Interactive Swagger UI portal.
* **Authentication:** None (Public).
* **Status Codes:** `200 OK` (or `301 Moved Permanently` to `/docs/`).

---

### 3.3 Category 3: Authentication Module

#### 6. `POST /api/v1/auth/register`
* **Summary:** Public registration for new customer accounts.
* **Authentication:** None (Public).
* **Headers:** `Content-Type: application/json`
* **Request Body Schema (`registerBodySchema`):**
  ```json
  {
    "name": "string (min 2, max 100 characters)",
    "email": "string (valid email format, max 255 characters)",
    "password": "string (min 8, max 100 characters)"
  }
  ```
* **Business Enforcements:**
  * Role is hardcoded to `CUSTOMER`.
  * Passwords hashed using bcrypt (12 rounds).
  * Duplicate emails rejected with `409 Conflict`.
* **Status Codes:**
  * `201 Created`: Account created successfully; returns user and JWT.
  * `400 Bad Request`: Validation failure (name < 2 chars, invalid email, password < 8 chars).
  * `409 Conflict`: Email already exists.
* **Response Example (201):**
  ```json
  {
    "data": {
      "user": {
        "id": "c1f7a0b2-38d4-4e20-94f3-a1c1d84f8821",
        "name": "Alice Customer",
        "email": "alice@example.com",
        "role": "CUSTOMER",
        "isActive": true,
        "createdAt": "2026-11-30T10:00:00.000Z",
        "updatedAt": "2026-11-30T10:00:00.000Z"
      },
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    },
    "error": null,
    "meta": {}
  }
  ```

#### 7. `POST /api/v1/auth/login`
* **Summary:** User authentication for all roles.
* **Authentication:** None (Public).
* **Rate Limiting:** Enforced via `loginRateLimiter` (max 5 requests per 15 minutes per IP).
* **Headers:** `Content-Type: application/json`
* **Request Body Schema (`loginBodySchema`):**
  ```json
  {
    "email": "string (valid email format)",
    "password": "string (min 1 character)"
  }
  ```
* **Business Enforcements:**
  * Anti-enumeration: Identical error message `"Invalid email or password"` returned for unknown emails and password mismatches.
  * Deactivation check: If `user.isActive === false`, rejected with `401 Unauthorized` (`"Account has been deactivated. Please contact an administrator."`).
* **Status Codes:**
  * `200 OK`: Valid credentials; returns user object and JWT.
  * `400 Bad Request`: Missing email or password.
  * `401 Unauthorized`: Invalid credentials or account deactivated.
  * `429 Too Many Requests`: Rate limit exceeded (5 attempts in 15 mins).
* **Response Example (200):**
  ```json
  {
    "data": {
      "user": {
        "id": "e4b3c2d1-5678-4321-abcd-ef0123456789",
        "name": "Admin Super",
        "email": "admin@supportdesk.internal",
        "role": "ADMIN",
        "isActive": true,
        "createdAt": "2026-11-06T10:00:00.000Z",
        "updatedAt": "2026-11-06T10:00:00.000Z"
      },
      "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
    },
    "error": null,
    "meta": {}
  }
  ```

---

### 3.4 Category 4: User Management Module

*All routes in `/api/v1/users` require `authenticate` and `authorize(UserRole.ADMIN)`.*

#### 8. `GET /api/v1/users`
* **Summary:** Paginated, searchable listing of users.
* **Authentication:** Required (`Authorization: Bearer <ADMIN_JWT>`).
* **Role Restriction:** `ADMIN` only (CUSTOMER/AGENT receive `403 Forbidden`).
* **Query Parameters (`listUsersQuerySchema`):**
  * `page` (optional integer, min 1, default 1)
  * `limit` (optional integer, min 1, max 100, default 20)
  * `search` (optional string, case-insensitive match on name or email)
  * `role` (optional enum: `CUSTOMER`, `AGENT`, `ADMIN`)
  * `isActive` (optional string: `"true"` or `"false"`)
* **Status Codes:**
  * `200 OK`: Users returned (passwords excluded).
  * `400 Bad Request`: Invalid query parameters.
  * `401 Unauthorized`: Missing or invalid token.
  * `403 Forbidden`: User is not an ADMIN.
* **Response Example (200):**
  ```json
  {
    "data": [
      {
        "id": "a1b2c3d4-1234-5678-90ab-cdef12345678",
        "name": "Sarah Agent",
        "email": "sarah@supportdesk.internal",
        "role": "AGENT",
        "isActive": true,
        "createdAt": "2026-11-10T12:00:00.000Z",
        "updatedAt": "2026-11-10T12:00:00.000Z"
      }
    ],
    "error": null,
    "meta": {
      "page": 1,
      "limit": 20,
      "total": 1,
      "totalPages": 1
    }
  }
  ```

#### 9. `POST /api/v1/users`
* **Summary:** Admin provisioning of new users (including staff roles).
* **Authentication:** Required (`Authorization: Bearer <ADMIN_JWT>`).
* **Role Restriction:** `ADMIN` only.
* **Request Body Schema (`createUserBodySchema`):**
  ```json
  {
    "name": "string (min 2, max 100 characters)",
    "email": "string (valid email format, max 255)",
    "password": "string (min 8, max 100 characters)",
    "role": "CUSTOMER | AGENT | ADMIN (default: CUSTOMER)"
  }
  ```
* **Audit Trail:** Logs `USER_CREATED` in `audit_logs`.
* **Status Codes:**
  * `201 Created`: User created.
  * `400 Bad Request`: Validation error.
  * `401 Unauthorized`: Missing/invalid token.
  * `403 Forbidden`: Non-admin actor.
  * `409 Conflict`: Email already exists.

#### 10. `GET /api/v1/users/:id`
* **Summary:** Retrieve single user profile by UUID.
* **Authentication:** Required (`Authorization: Bearer <ADMIN_JWT>`).
* **Path Parameters:** `id` (valid UUID).
* **Status Codes:**
  * `200 OK`: User found.
  * `400 Bad Request`: Malformed UUID.
  * `401 Unauthorized`: Unauthenticated.
  * `403 Forbidden`: Non-admin.
  * `404 Not Found`: User not found.

#### 11. `PATCH /api/v1/users/:id`
* **Summary:** Update user profile (name or role elevation).
* **Authentication:** Required (`Authorization: Bearer <ADMIN_JWT>`).
* **Path Parameters:** `id` (valid UUID).
* **Request Body Schema (`updateUserBodySchema`):**
  ```json
  {
    "name": "string (min 2, max 100, optional)",
    "role": "CUSTOMER | AGENT | ADMIN (optional)"
  }
  ```
  *(Must supply at least one field)*
* **Audit Trail:** Logs `USER_ROLE_UPDATED` if role changes.
* **Status Codes:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

#### 12. `PATCH /api/v1/users/:id/status`
* **Summary:** Deactivate or reactivate an account.
* **Authentication:** Required (`Authorization: Bearer <ADMIN_JWT>`).
* **Path Parameters:** `id` (valid UUID).
* **Request Body Schema (`updateUserStatusBodySchema`):**
  ```json
  {
    "isActive": true
  }
  ```
* **Business Enforcements:**
  * Admin cannot deactivate their own account (returns 400 Bad Request: `"Cannot deactivate your own administrator account"`).
  * Logs `USER_ACTIVATED` or `USER_DEACTIVATED`.
* **Status Codes:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

---

### 3.5 Category 5: Tickets Module

*All routes in `/api/v1/tickets` require `authenticate`.*

#### 13. `GET /api/v1/tickets`
* **Summary:** List tickets with pagination, search, and allowlisted sorting.
* **Authentication:** Required (Bearer JWT).
* **Role Scoping:**
  * `CUSTOMER`: Restricted to tickets where `createdById === user.id`.
  * `AGENT` & `ADMIN`: Access all tickets.
* **Query Parameters (`listTicketsQuerySchema`):**
  * `status`: `OPEN | IN_PROGRESS | WAITING_ON_CUSTOMER | RESOLVED | CLOSED`
  * `priority`: `P1 | P2 | P3 | P4`
  * `category`: string (case-insensitive substring)
  * `assigneeId`: UUID or `"unassigned"`
  * `search`: string (matches title or description)
  * `sortBy`: `createdAt | updatedAt | priority | status | title` (default `createdAt`)
  * `sortOrder`: `asc | desc` (default `desc`)
  * `page`: integer >= 1 (default 1)
  * `limit`: integer 1-100 (default 20)
* **Status Codes:** `200 OK`, `400 Bad Request`, `401 Unauthorized`.
* **Response Example (200):**
  ```json
  {
    "data": [
      {
        "id": "11111111-2222-3333-4444-555555555555",
        "title": "Cannot login to dashboard",
        "description": "Getting error 403 when clicking login button",
        "status": "OPEN",
        "priority": "P2",
        "category": "Authentication",
        "createdById": "c1f7a0b2-38d4-4e20-94f3-a1c1d84f8821",
        "assigneeId": null,
        "slaDueAt": null,
        "createdAt": "2026-11-30T09:00:00.000Z",
        "updatedAt": "2026-11-30T09:00:00.000Z",
        "createdBy": {
          "id": "c1f7a0b2-38d4-4e20-94f3-a1c1d84f8821",
          "name": "Alice Customer",
          "email": "alice@example.com"
        },
        "assignee": null
      }
    ],
    "error": null,
    "meta": {
      "pagination": {
        "page": 1,
        "limit": 20,
        "total": 1,
        "totalPages": 1
      }
    }
  }
  ```

#### 14. `GET /api/v1/tickets/stats`
* **Summary:** Role-customized analytics metrics and dashboard statistics.
* **Authentication:** Required (Bearer JWT).
* **Role Scoping:**
  * `CUSTOMER`: Returns `{ role: "CUSTOMER", counts: { open, inProgress, resolved, total }, recentTickets: [...] }`.
  * `AGENT`: Returns `{ role: "AGENT", counts: { myAssigned, unassigned, open, pending, resolvedToday, total }, recentTickets: [...] }`.
  * `ADMIN`: Returns `{ role: "ADMIN", counts: { totalTickets, openCount, inProgressCount, pendingCount, resolvedCount, unassignedCount, totalCustomers, totalAgents }, workloadByAgent: [...], recentActivity: [...] }`.
* **Status Codes:** `200 OK`, `401 Unauthorized`.

#### 15. `GET /api/v1/tickets/:id`
* **Summary:** Retrieve single ticket with relational data.
* **Authentication:** Required (Bearer JWT).
* **Path Parameters:** `id` (valid UUID).
* **Tenant Isolation:** If `req.user.role === "CUSTOMER"` and `ticket.createdById !== req.user.id`, returns `404 Not Found` (anti-enumeration).
* **Status Codes:** `200 OK`, `400 Bad Request` (invalid UUID), `401 Unauthorized`, `404 Not Found`.

#### 16. `POST /api/v1/tickets`
* **Summary:** Create a support ticket.
* **Authentication:** Required (Bearer JWT).
* **Request Body Schema (`createTicketBodySchema`):**
  ```json
  {
    "title": "string (min 3, max 255)",
    "description": "string (min 5)",
    "priority": "P1 | P2 | P3 | P4 (default: P3)",
    "category": "string (max 100, optional)",
    "assigneeId": "UUID (optional, staff only)",
    "slaDueAt": "ISO datetime string (optional)"
  }
  ```
* **Business Enforcements:**
  * `createdById` strictly populated from `req.user.id`.
  * If `req.user.role === "CUSTOMER"` and `assigneeId` is provided, returns `403 Forbidden` (`"Customers are not permitted to assign tickets to agents"`).
  * Logs `TICKET_CREATED` in `audit_logs`.
* **Status Codes:** `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`.

#### 17. `PATCH /api/v1/tickets/:id`
* **Summary:** Update ticket attributes.
* **Authentication:** Required (Bearer JWT).
* **Path Parameters:** `id` (valid UUID).
* **Request Body Schema (`updateTicketBodySchema`):**
  ```json
  {
    "title": "string (min 3, max 255, optional)",
    "description": "string (min 5, optional)",
    "status": "OPEN | IN_PROGRESS | WAITING_ON_CUSTOMER | RESOLVED | CLOSED (optional)",
    "priority": "P1 | P2 | P3 | P4 (optional)",
    "category": "string (nullable, optional)",
    "assigneeId": "UUID (nullable, optional)",
    "slaDueAt": "ISO datetime string (nullable, optional)"
  }
  ```
  *(Must provide at least one field)*
* **Business Enforcements:**
  * `CUSTOMER`: Can only update own tickets (returns 404 if not owned).
  * `CUSTOMER`: Attempting to modify `status` or `assigneeId` returns `403 Forbidden` (`"Customers cannot update ticket status or assignee"`).
  * Logs `TICKET_UPDATED` if status, priority, or assignee is modified.
* **Status Codes:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.

#### 18. `DELETE /api/v1/tickets/:id`
* **Summary:** Permanently delete a ticket.
* **Authentication:** Required (`Authorization: Bearer <ADMIN_JWT>`).
* **Role Restriction:** `ADMIN` only (`authorize(UserRole.ADMIN)`).
* **Path Parameters:** `id` (valid UUID).
* **Business Enforcements:**
  * Ticket cannot be deleted if it has related comments or attachments (returns `400 Bad Request`: `"Cannot delete ticket with existing comments or attachments"`).
  * Logs `TICKET_DELETED` in `audit_logs`.
* **Status Codes:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.
* **Response Example (200):**
  ```json
  {
    "data": {
      "id": "11111111-2222-3333-4444-555555555555",
      "deleted": true
    },
    "error": null,
    "meta": {}
  }
  ```

---

### 3.6 Category 6: Comments Module

*Mounted at `/api/v1/tickets/:ticketId/comments` under `ticketsRouter`.*

#### 19. `GET /api/v1/tickets/:ticketId/comments`
* **Summary:** Chronological listing of comments on a ticket.
* **Authentication:** Required (Bearer JWT).
* **Path Parameters:** `ticketId` (valid UUID).
* **Role & Tenant Enforcements:**
  * `CUSTOMER`: Returns 404 if the parent ticket is not owned by them.
  * `CUSTOMER`: `isInternal: true` comments are filtered out.
  * `AGENT` & `ADMIN`: View both public comments and internal notes across all tickets.
* **Status Codes:** `200 OK`, `400 Bad Request` (invalid UUID), `401 Unauthorized`, `404 Not Found`.

#### 20. `POST /api/v1/tickets/:ticketId/comments`
* **Summary:** Add a comment or internal note to a ticket.
* **Authentication:** Required (Bearer JWT).
* **Path Parameters:** `ticketId` (valid UUID).
* **Request Body Schema (`createCommentBodySchema`):**
  ```json
  {
    "body": "string (min 1, max 5000 characters)",
    "isInternal": false
  }
  ```
* **Business Enforcements:**
  * `authorId` strictly derived from `req.user.id`.
  * `CUSTOMER`: Returns 404 if ticket is not owned by them.
  * `CUSTOMER`: Attempting to submit `isInternal: true` returns `403 Forbidden` (`"Customers are not permitted to create internal comments"`).
* **Status Codes:** `201 Created`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`.
* **Response Example (201):**
  ```json
  {
    "data": {
      "id": "c9e8d7c6-1234-5678-90ab-cdef12345678",
      "ticketId": "11111111-2222-3333-4444-555555555555",
      "authorId": "a1b2c3d4-1234-5678-90ab-cdef12345678",
      "body": "Investigating server logs now.",
      "isInternal": true,
      "createdAt": "2026-11-30T10:15:00.000Z"
    },
    "error": null,
    "meta": {}
  }
  ```

---

### 3.7 Category 7: AI Assistant Module

*Mounted at `/api/v1/tickets/:id/ai` under `ticketsRouter`.*  
*Restricted by `authorize(UserRole.AGENT, UserRole.ADMIN)` and `aiRateLimiter` (10 req/min per user).*

#### 21. `POST /api/v1/tickets/:id/ai/suggest-reply`
* **Summary:** Stream an AI-generated draft response via Server-Sent Events (SSE).
* **Authentication:** Required (Staff: `AGENT` or `ADMIN`).
* **Role Restriction:** `AGENT` or `ADMIN` (`CUSTOMER` rejected with 403 Forbidden).
* **Rate Limit:** 10 requests / minute per user (`429 RATE_LIMIT_EXCEEDED`).
* **Path Parameters:** `id` (ticket UUID).
* **Request Body Schema (`suggestReplyBodySchema`):**
  ```json
  {
    "instructions": "string (optional, max 500 characters)"
  }
  ```
* **Streaming Protocol & Headers:**
  * `Content-Type: text/event-stream; charset=utf-8`
  * `Cache-Control: no-cache, no-transform`
  * `Connection: keep-alive`
  * `X-Accel-Buffering: no`
* **Safety Guardrails:**
  * Content moderation on prompt inputs (fails with 400 `AI_CONTENT_MODERATION_BLOCKED` if unsafe).
  * Only up to 5 latest PUBLIC comments included (internal staff notes strictly omitted).
  * Customer email addresses masked from prompt.
  * 10-second request timeout (`AI_TIMEOUT`).
* **Status Codes:** `200 OK` (SSE stream), `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `429 Too Many Requests`, `503 Service Unavailable`.
* **Stream Chunk Examples:**
  ```text
  data: {"chunk":"Hello Alice,\n\n"}

  data: {"chunk":"We have verified your account and resolved the permission issue."}

  data: {"done":true,"model":"gemini-3.5-flash-lite","promptVersion":"v1.0","usage":{"promptTokens":120,"candidatesTokens":45,"totalTokens":165,"estimatedCostUsd":0.000148,"durationMs":680}}

  data: [DONE]
  ```

#### 22. `POST /api/v1/tickets/:id/ai/categorize`
* **Summary:** Automated categorization and priority triage recommendation.
* **Authentication:** Required (Staff: `AGENT` or `ADMIN`).
* **Role Restriction:** `AGENT` or `ADMIN` (`CUSTOMER` rejected with 403 Forbidden).
* **Rate Limit:** 10 requests / minute per user.
* **Path Parameters:** `id` (ticket UUID).
* **Behavior:** Read-only advisory analysis. Does **not** modify ticket in the database.
* **Safety Guardrails:** Enforces Gemini structured JSON schema validated with Zod.
* **Status Codes:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`, `404 Not Found`, `429 Too Many Requests`, `502 Bad Gateway` (AI schema or parse failure), `503 Service Unavailable`.
* **Response Example (200):**
  ```json
  {
    "data": {
      "category": "Billing",
      "priority": "P2",
      "reasoning": "The user reported an unexpected 403 error during subscription checkout."
    },
    "error": null,
    "meta": {
      "model": "gemini-3.5-flash-lite",
      "promptVersion":"v1.0",
      "usage": {
        "promptTokens": 95,
        "candidatesTokens": 32,
        "totalTokens": 127,
        "estimatedCostUsd": 0.000108
      },
      "durationMs": 520
    }
  }
  ```

---

### 3.8 Category 8: Audit Logs Module

*Mounted at `/api/v1/audit-logs`.*

#### 23. `GET /api/v1/audit-logs`
* **Summary:** Paginated query log of security, ticket, and user lifecycle events.
* **Authentication:** Required (`Authorization: Bearer <ADMIN_JWT>`).
* **Role Restriction:** `ADMIN` only (`CUSTOMER` and `AGENT` rejected with 403 Forbidden).
* **Query Parameters (`listAuditLogsSchema`):**
  * `page`: integer >= 1 (default 1)
  * `limit`: integer 1-100 (default 20)
  * `action`: optional string (e.g., `USER_CREATED`, `USER_ROLE_UPDATED`, `TICKET_CREATED`, `TICKET_UPDATED`, `TICKET_DELETED`)
  * `targetType`: optional string (e.g., `User`, `TICKET`)
* **Status Codes:** `200 OK`, `400 Bad Request`, `401 Unauthorized`, `403 Forbidden`.
* **Response Example (200):**
  ```json
  {
    "data": [
      {
        "id": "e2a1b0c9-8765-4321-fedc-ba9876543210",
        "actorId": "e4b3c2d1-5678-4321-abcd-ef0123456789",
        "action": "TICKET_UPDATED",
        "targetType": "TICKET",
        "targetId": "11111111-2222-3333-4444-555555555555",
        "details": {
          "previousStatus": "OPEN",
          "newStatus": "IN_PROGRESS",
          "previousAssigneeId": null,
          "newAssigneeId": "a1b2c3d4-1234-5678-90ab-cdef12345678"
        },
        "createdAt": "2026-11-30T10:10:00.000Z",
        "actor": {
          "id": "e4b3c2d1-5678-4321-abcd-ef0123456789",
          "name": "Admin Super",
          "email": "admin@supportdesk.internal",
          "role": "ADMIN"
        }
      }
    ],
    "error": null,
    "meta": {
      "pagination": {
        "page": 1,
        "limit": 20,
        "total": 1,
        "totalPages": 1
      }
    }
  }
  ```

---

## 4. Discrepancies Between OpenAPI / Swagger and Implementation

A thorough audit comparing `apps/api/src/docs/openapi.ts` against actual route registrations in `app.ts` and router files revealed significant discrepancies:

| Item # | Area / Endpoint | Swagger / OpenAPI Spec | Actual Implementation | Impact & Risk |
| :---: | :--- | :--- | :--- | :--- |
| **D-01** | `POST /api/v1/auth/register` | `RegisterInput` schema lists `required: ["email", "password"]`. `name` marked optional. | `registerBodySchema` in `auth.schema.ts` explicitly marks `name` as required with `min(2)`. | **High**: Postman requests following Swagger documentation omit `name` and receive 400 `VALIDATION_ERROR`. |
| **D-02** | `GET /api/v1/tickets` | Query parameter `assigneeId` is typed strictly as `{ type: "string", format: "uuid" }`. | `listTicketsQuerySchema` in `ticket.schema.ts` uses `z.union([uuidSchema, z.literal("unassigned")])`. | **Medium**: The agent workspace depends on `?assigneeId=unassigned` to query the triage queue, which is undocumented. |
| **D-03** | `GET /api/v1/tickets/stats` | **Completely Missing** from OpenAPI spec. | Registered in `tickets.routes.ts` (line 31) and used by all three dashboard roles. | **High**: Core dashboard metrics endpoint is invisible to API consumers. |
| **D-04** | User Management (`/api/v1/users`) | **Completely Missing** from OpenAPI spec (all 5 endpoints). | Fully implemented in `users.routes.ts`, backed by `usersService` and protected by `authorize(UserRole.ADMIN)`. | **High**: Entire administrative user lifecycle is undocumented in Swagger. |
| **D-05** | Audit Logs (`/api/v1/audit-logs`) | **Completely Missing** from OpenAPI spec. | Fully implemented in `audit.routes.ts`, backed by `auditService`. | **Medium**: Compliance and security log inspection endpoint is undocumented. |
| **D-06** | AI Endpoints (`/api/v1/tickets/:id/ai/*`) | **Completely Missing** from OpenAPI spec (both SSE and categorize endpoints). | Fully implemented in `ai.routes.ts`, backed by `aiService` and Gemini client. | **High**: AI streaming and triage features are not reflected in OpenAPI. |
| **D-07** | Probes (`/health/live`, `/health/ready`) | Only `/health` is documented in OpenAPI. | `/health/live` and `/health/ready` are implemented and used by Docker/k8s orchestration. | **Low**: Minor documentation gap for infrastructure probes. |
| **D-08** | Response Stream Type | Swagger defines only `application/json` responses. | `POST /api/v1/tickets/:id/ai/suggest-reply` returns `text/event-stream; charset=utf-8`. | **Medium**: Postman requires specialized SSE/event stream testing handling. |

---

## 5. Potential API Defects & Architectural Findings

1. **In-Memory Rate Limiting Fallback:**
   * `loginRateLimiter` and `aiRateLimiter` use `createDistributedRateLimitStore`, which defaults to in-memory storage if Redis is not configured (`ENABLE_REDIS_RATE_LIMIT !== "true"` or no Redis connection). In a multi-replica container deployment without Redis, rate limits are per-instance, weakening brute-force protection.
2. **Missing Token Revocation / Invalidation List:**
   * JWT tokens are stateless with HS256 signatures. Deactivating a user (`PATCH /api/v1/users/:id/status` with `isActive: false`) prevents future logins via `POST /api/v1/auth/login`, but an existing JWT token already issued to that user remains valid until expiration.
3. **Audit Log Router In-Line Prisma Queries:**
   * Unlike tickets and users which route through layered repositories (`repositories/`), `audit.routes.ts` queries `prisma.auditLog` directly within the route handler, bypassing the repository abstraction layer.
4. **Soft Delete / Relation Guard:**
   * Deleting a ticket (`DELETE /api/v1/tickets/:id`) performs a hard delete via Prisma, which will fail with a foreign key restriction if relations exist. `ticketsService.deleteTicket` explicitly checks `commentsCount` and `attachmentsCount`, throwing 400 Bad Request, but does not check `ticketTags`.

---

## 6. Proposed Manual Test Cases for Postman (35 Scenarios)

The following test matrix details 35 distinct test scenarios spanning positive flows, negative flows, boundary checks, auth/RBAC gates, and tenant isolation:

| Test ID | Module | Endpoint | Method | Actor Role | Test Scenario Description | Expected Status | Key Assertion Checkpoint |
| :--- | :--- | :--- | :---: | :--- | :--- | :---: | :--- |
| **TC-SYS-01** | System | `/health` | `GET` | Public | Positive dependency check | `200 OK` | `data.status == "ok"` and `checks.database.status == "up"` |
| **TC-SYS-02** | System | `/health/live` | `GET` | Public | Liveness probe execution | `200 OK` | `data.uptime` is numeric > 0 |
| **TC-SYS-03** | System | `/health/ready` | `GET` | Public | Readiness probe execution | `200 OK` | `data.status == "ready"` |
| **TC-DOC-01** | Docs | `/docs/openapi.json`| `GET` | Public | Fetch raw OpenAPI JSON | `200 OK` | `openapi == "3.0.3"` and `info.title` present |
| **TC-AUTH-01**| Auth | `/api/v1/auth/register`| `POST`| Public | Positive Customer registration | `201 Created`| Returns safe user object + JWT token |
| **TC-AUTH-02**| Auth | `/api/v1/auth/register`| `POST`| Public | Missing required `name` field | `400 Bad Request`| `error.code == "VALIDATION_ERROR"` |
| **TC-AUTH-03**| Auth | `/api/v1/auth/register`| `POST`| Public | Password < 8 characters boundary | `400 Bad Request`| Validation error on `password` field |
| **TC-AUTH-04**| Auth | `/api/v1/auth/register`| `POST`| Public | Duplicate email conflict | `409 Conflict`| `error.code == "CONFLICT"` |
| **TC-AUTH-05**| Auth | `/api/v1/auth/login` | `POST`| Public | Valid Customer login | `200 OK` | Returns `accessToken` with `CUSTOMER` role |
| **TC-AUTH-06**| Auth | `/api/v1/auth/login` | `POST`| Public | Invalid password anti-enumeration | `401 Unauthorized`| `error.message == "Invalid email or password"` |
| **TC-AUTH-07**| Auth | `/api/v1/auth/login` | `POST`| Public | Unknown email anti-enumeration | `401 Unauthorized`| `error.message == "Invalid email or password"` |
| **TC-AUTH-08**| Auth | `/api/v1/auth/login` | `POST`| Public | Login rate limit exceeded (6th attempt)| `429 Too Many Req`| `error.code == "TOO_MANY_REQUESTS"` |
| **TC-AUTH-09**| Auth | `/api/v1/auth/login` | `POST`| Public | Deactivated account login attempt | `401 Unauthorized`| Message indicates deactivated account |
| **TC-USR-01** | Users | `/api/v1/users` | `GET` | Customer | RBAC failure: Customer accessing user list | `403 Forbidden`| `error.code == "FORBIDDEN"` |
| **TC-USR-02** | Users | `/api/v1/users` | `GET` | Admin | Positive: Admin listing users | `200 OK` | Returns array without `passwordHash` |
| **TC-USR-03** | Users | `/api/v1/users` | `GET` | Admin | Filter by role `?role=AGENT` | `200 OK` | Every user record has `role == "AGENT"` |
| **TC-USR-04** | Users | `/api/v1/users` | `POST`| Admin | Positive: Admin provisions an AGENT | `201 Created`| Created user has `role == "AGENT"` |
| **TC-USR-05** | Users | `/api/v1/users/:id/status`|`PATCH`| Admin| Admin self-deactivation guard | `400 Bad Request`| Cannot deactivate own administrator account |
| **TC-USR-06** | Users | `/api/v1/users/:id/status`|`PATCH`| Admin| Deactivate another user account | `200 OK` | `data.isActive == false` |
| **TC-TCK-01** | Tickets | `/api/v1/tickets` | `POST`| Customer | Positive Customer ticket creation | `201 Created`| `createdById == customer.id`, `assigneeId == null` |
| **TC-TCK-02** | Tickets | `/api/v1/tickets` | `POST`| Customer | Customer attempting to set `assigneeId` | `403 Forbidden`| Customers cannot assign tickets |
| **TC-TCK-03** | Tickets | `/api/v1/tickets` | `POST`| Customer | Title boundary test (< 3 characters) | `400 Bad Request`| Validation error on `title` |
| **TC-TCK-04** | Tickets | `/api/v1/tickets` | `GET` | Customer | Customer lists tickets (tenant isolation)| `200 OK` | All returned tickets have `createdById == customer.id` |
| **TC-TCK-05** | Tickets | `/api/v1/tickets/:id` | `GET` | Customer | Accessing another customer's ticket | `404 Not Found`| Tenant isolation: 404 anti-enumeration |
| **TC-TCK-06** | Tickets | `/api/v1/tickets` | `GET` | Agent | Triage queue query `?assigneeId=unassigned` | `200 OK` | All returned tickets have `assigneeId == null` |
| **TC-TCK-07** | Tickets | `/api/v1/tickets/:id` | `PATCH`| Agent | Agent assigns ticket to themselves | `200 OK` | `assigneeId == agent.id`, `status == "IN_PROGRESS"` |
| **TC-TCK-08** | Tickets | `/api/v1/tickets/:id` | `PATCH`| Customer | Customer updating status (RBAC failure) | `403 Forbidden`| Customers cannot update ticket status |
| **TC-TCK-09** | Tickets | `/api/v1/tickets/:id` | `DELETE`| Agent | RBAC failure: Agent deleting ticket | `403 Forbidden`| Only administrators can delete tickets |
| **TC-TCK-10** | Tickets | `/api/v1/tickets/:id` | `DELETE`| Admin | Delete ticket with existing comments | `400 Bad Request`| Cannot delete ticket with comments |
| **TC-TCK-11** | Tickets | `/api/v1/tickets/stats`| `GET` | Admin | Admin stats payload validation | `200 OK` | Contains `workloadByAgent` and `recentActivity` |
| **TC-COM-01** | Comments| `/api/v1/tickets/:ticketId/comments`| `POST` | Customer | Customer posts public comment | `201 Created`| `authorId == customer.id`, `isInternal == false` |
| **TC-COM-02** | Comments| `/api/v1/tickets/:ticketId/comments`| `POST` | Customer | Customer attempts internal comment | `403 Forbidden`| Customers cannot create internal comments |
| **TC-COM-03** | Comments| `/api/v1/tickets/:ticketId/comments`| `GET` | Customer | Customer lists comments (internal redacted)| `200 OK` | Zero comments with `isInternal == true` |
| **TC-AI-01**  | AI | `/api/v1/tickets/:id/ai/categorize` | `POST`| Customer | Customer attempting AI endpoint | `403 Forbidden`| Staff only endpoint |
| **TC-AI-02**  | AI | `/api/v1/tickets/:id/ai/suggest-reply`| `POST`| Agent | SSE streaming reply generation | `200 OK` (SSE)| `Content-Type: text/event-stream`, ends with `[DONE]` |

---

## 7. Testing Risks & Postman Execution Guidance

### 7.1 Risk 1: Aggressive Login Rate Limiting
* **Trigger:** Calling `POST /api/v1/auth/login` more than 5 times within 15 minutes from the same IP returns HTTP 429.
* **Mitigation for Postman:**
  1. Do not include login in recurring automated Postman runner pre-request scripts.
  2. Perform authentication once per test run, store the received `accessToken` in a Postman Environment Variable (`{{jwt_token}}`), and reuse it across requests.
  3. Set up separate test accounts for `admin`, `agent`, and `customer` to avoid shared IP exhaustion.

### 7.2 Risk 2: Stateful Deletion Constraints
* **Trigger:** Calling `DELETE /api/v1/tickets/:id` on a ticket that has comments will fail with 400 Bad Request.
* **Mitigation for Postman:**
  1. For deletion testing, chain a `POST /api/v1/tickets` request first to generate a fresh, un-commented ticket.
  2. Capture the created ticket ID in a collection variable (`pm.collectionVariables.set("delete_target_id", res.data.id)`).
  3. Issue the `DELETE` request against that specific ID.

### 7.3 Risk 3: AI Rate Limiting & Gemini Quota Consumption
* **Trigger:** The AI endpoints allow a maximum of 10 requests per minute per authenticated user and make live network calls to the Gemini API.
* **Mitigation for Postman:**
  1. Ensure `GEMINI_API_KEY` is present in the server's `.env`.
  2. Add pacing/delays (minimum 6.5s between AI requests) if running Postman automated collection runs.
  3. Recognize that `suggest-reply` uses Server-Sent Events (SSE). Use Postman's EventStream / WebSocket request tab or disable response streaming buffering.

### 7.4 Risk 4: Anti-Enumeration 404 Assertions
* **Trigger:** QA engineers accustomed to `403 Forbidden` on access violations may fail tests when SupportDesk returns `404 Not Found`.
* **Mitigation for Postman:**
  * Specifically assert `pm.response.to.have.status(404)` for cross-customer ticket access and comments access tests.

---

## 8. Verification & Read-Only Audit Sign-Off

### 8.1 Files Inspected During Audit
* **Route Registrations:**
  * `apps/api/src/app.ts`
  * `apps/api/src/routes/index.ts`
  * `apps/api/src/routes/health.routes.ts`
  * `apps/api/src/routes/docs.routes.ts`
  * `apps/api/src/routes/auth.routes.ts`
  * `apps/api/src/routes/users.routes.ts`
  * `apps/api/src/routes/tickets.routes.ts`
  * `apps/api/src/routes/comments.routes.ts`
  * `apps/api/src/routes/ai.routes.ts`
  * `apps/api/src/routes/audit.routes.ts`
* **Controllers & Services:**
  * `apps/api/src/controllers/auth.controller.ts` & `services/auth.service.ts`
  * `apps/api/src/controllers/users.controller.ts` & `services/users.service.ts`
  * `apps/api/src/controllers/tickets.controller.ts` & `services/tickets.service.ts`
  * `apps/api/src/controllers/comments.controller.ts` & `services/comments.service.ts`
  * `apps/api/src/controllers/ai.controller.ts` & `ai/ai.service.ts`
* **Validation & Security Middlewares:**
  * `apps/api/src/schemas/auth.schema.ts`
  * `apps/api/src/schemas/user.schema.ts`
  * `apps/api/src/schemas/ticket.schema.ts`
  * `apps/api/src/schemas/comment.schema.ts`
  * `apps/api/src/ai/schemas/ai.schema.ts`
  * `apps/api/src/middleware/auth.middleware.ts`
  * `apps/api/src/middleware/validateRequest.ts`
  * `apps/api/src/middleware/rateLimiter.ts`
  * `apps/api/src/middleware/errorHandler.ts`
  * `apps/api/src/config/cors.ts`
  * `apps/api/src/config/redis.ts`
* **Database & Documentation:**
  * `apps/api/prisma/schema.prisma`
  * `apps/api/src/docs/openapi.ts`
* **Automated Tests:**
  * `apps/api/tests/docs.spec.ts`
  * `apps/api/tests/health.logging.spec.ts`
  * `apps/api/tests/users-management.spec.ts`
  * `apps/api/tests/role-workflows.spec.ts`
  * `apps/api/tests/perimeter-security.test.ts`
  * `apps/api/tests/ai.feature.spec.ts`

### 8.2 Deliverable Created
* `docs/qa/day-19-api-inventory.md`

### 8.3 Source Code Integrity Statement
All audit activities were performed in strict read-only inspection mode. **Zero application code, database schema migrations, environment configurations, or existing tests were modified.**
