# SupportDesk Day 19 — Comprehensive Defect & Discrepancy Report

**Role:** Senior QA Automation Engineer & Backend Security Auditor  
**Project:** SupportDesk  
**Execution Date:** 2026-11-30  
**Environment:** Local Development (`http://localhost:3000`), Node.js v20, PostgreSQL 16, Redis 7.2  
**Git Branch:** `feat/day-21-redis-health-logging`  
**Total Defects Identified:** 7 Defects (1 High / Security, 4 Medium, 2 Low)

---

## 1. Defect Summary Table

| Defect ID | Severity | Module | Title / Summary | Status | Evidence Link |
| :--- | :---: | :--- | :--- | :---: | :--- |
| **BUG-19-01** | `MEDIUM` | Authentication | OpenAPI Spec Mismatch on `POST /api/v1/auth/register` (`name` required vs optional) | Confirmed | [`ev-auth-02-register-missing-name.md`](day-19-evidence/ev-auth-02-register-missing-name.md) |
| **BUG-19-02** | `LOW` | Tickets | OpenAPI Spec Mismatch on `GET /api/v1/tickets` (`assigneeId` accepts string `"unassigned"`) | Confirmed | [`ev-tck-06-list-unassigned.md`](day-19-evidence/ev-tck-06-list-unassigned.md) |
| **BUG-19-03** | `MEDIUM` | Documentation | 17 of 23 Endpoints Missing from OpenAPI 3.0.3 Specification | Confirmed | [`ev-doc-01-openapi.md`](day-19-evidence/ev-doc-01-openapi.md) |
| **BUG-19-04** | `MEDIUM` | Security / Infra | In-Memory Rate Limiting Fallback on Server Boot in Non-Production Mode | Confirmed | [`ev-auth-10-login-rate-limit.md`](day-19-evidence/ev-auth-10-login-rate-limit.md) |
| **BUG-19-05** | `MEDIUM` | Users | Deterministic Seed UUIDs Rejected by `userIdParamSchema` (`z.string().uuid()`) | Confirmed | [`ev-usr-10-seed-uuid-defect.md`](day-19-evidence/ev-usr-10-seed-uuid-defect.md) |
| **BUG-19-06** | `HIGH` | Security / Auth | Deactivated User Existing JWT Token Retains API Access Until Expiry | Confirmed | [`ev-usr-14-deactivated-jwt-validity.md`](day-19-evidence/ev-usr-14-deactivated-jwt-validity.md) |
| **BUG-19-07** | `LOW` | Tickets | Undocumented HTTP 400 Foreign-Key Guard on `DELETE /api/v1/tickets/:id` | Confirmed | [`ev-tck-13-delete-relation-guard.md`](day-19-evidence/ev-tck-13-delete-relation-guard.md) |

---

## 2. Detailed Bug Reports

### BUG-19-01: OpenAPI Spec Mismatch on `POST /api/v1/auth/register`
* **Module:** Authentication
* **Severity:** Medium
* **Target Endpoint:** `POST /api/v1/auth/register`
* **File References:** 
  - `apps/api/src/schemas/auth.schema.ts` (Lines 11-16)
  - `apps/api/src/docs/swagger.ts` (Paths component for `/api/v1/auth/register`)
* **Description:**
  In the OpenAPI specification (`/docs/openapi.json`), the `RegisterRequest` schema defines `name` as optional (only `email` and `password` are listed under `required`). However, the runtime validation schema in `auth.schema.ts` enforces `name: z.string().trim().min(2, "Name must be at least 2 characters")` without `.optional()`.
* **Steps to Reproduce:**
  1. Send `POST /api/v1/auth/register` with payload:
     ```json
     {
       "email": "test.user@example.com",
       "password": "SecurePassword123!"
     }
     ```
  2. Observe the HTTP response code and body.
* **Expected Result:**
  If following OpenAPI documentation, registration succeeds with 201 Created (or auto-populates a default username).
* **Actual Result:**
  Returns `HTTP 400 Bad Request` with `VALIDATION_ERROR`:
  ```json
  {
    "data": null,
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Invalid request data",
      "details": [
        {
          "path": "name",
          "message": "Required"
        }
      ]
    },
    "meta": {}
  }
  ```
* **Impact:**
  API client SDK generators and third-party consumers building requests according to OpenAPI fail during user registration.
* **Remediation:**
  Update `apps/api/src/docs/swagger.ts` to add `"name"` to the `required` properties array in `RegisterRequest`.

---

### BUG-19-02: OpenAPI Spec Mismatch on `GET /api/v1/tickets` (`assigneeId=unassigned`)
* **Module:** Tickets
* **Severity:** Low
* **Target Endpoint:** `GET /api/v1/tickets`
* **File References:**
  - `apps/api/src/schemas/ticket.schema.ts` (Lines 42-48)
  - `apps/api/src/docs/swagger.ts`
* **Description:**
  The OpenAPI specification documents `assigneeId` parameter strictly with `type: string, format: uuid`. However, the backend implementation explicitly supports filtering unassigned tickets using the literal string `assigneeId=unassigned`:
  ```typescript
  assigneeId: z.union([z.string().regex(UUID_REGEX), z.literal("unassigned")]).optional()
  ```
* **Steps to Reproduce:**
  1. Authenticate as staff member (`AGENT` or `ADMIN`).
  2. Send request `GET /api/v1/tickets?assigneeId=unassigned`.
* **Expected Result (per OpenAPI):**
  Request would fail client-side schema validation because `"unassigned"` is not an RFC UUID.
* **Actual Result:**
  Request returns `HTTP 200 OK` and returns all tickets where `assigneeId === null`.
* **Impact:**
  Client SDKs with strict UUID type validation cannot invoke the `"unassigned"` filter.
* **Remediation:**
  Update the OpenAPI parameter definition to use `oneOf` or `anyOf`:
  ```yaml
  schema:
    oneOf:
      - type: string
        format: uuid
      - type: string
        enum: [unassigned]
  ```

---

### BUG-19-03: 17 of 23 Endpoints Missing from OpenAPI 3.0.3 Specification
* **Module:** Documentation / API Exposure
* **Severity:** Medium
* **Target Endpoint:** `GET /docs/openapi.json`
* **File References:**
  - `apps/api/src/docs/swagger.ts`
* **Description:**
  A comprehensive route inspection revealed that 23 distinct REST endpoints are registered in the Express routing tree, but only 6 endpoints (Authentication and basic Ticket CRUD) are documented in the OpenAPI specification.
  The following 17 endpoints are completely missing from OpenAPI:
  1. `GET /api/v1/tickets/stats`
  2. `GET /api/v1/users`
  3. `POST /api/v1/users`
  4. `GET /api/v1/users/:id`
  5. `PATCH /api/v1/users/:id`
  6. `PATCH /api/v1/users/:id/status`
  7. `GET /api/v1/tickets/:ticketId/comments`
  8. `POST /api/v1/tickets/:ticketId/comments`
  9. `POST /api/v1/tickets/:id/ai/suggest-reply`
  10. `POST /api/v1/tickets/:id/ai/categorize`
  11. `GET /api/v1/audit-logs`
  12. `GET /health`
  13. `GET /health/live`
  14. `GET /health/ready`
  15. `GET /docs/openapi.json`
  16. `GET /docs/`
  17. `DELETE /api/v1/tickets/:id` (documented without 400 guard)
* **Impact:**
  External integrators and frontend engineers using the Swagger UI portal cannot see, test, or generate types for core platform capabilities (User Administration, Comments, AI Assistant, Audit Trails, Health Probes).
* **Remediation:**
  Complete Swagger documentation for all 8 modules by adding JSDoc annotations or swagger schema definitions to `apps/api/src/docs/swagger.ts`.

---

### BUG-19-04: In-Memory Rate Limiting Fallback on Server Boot in Non-Production Mode
* **Module:** Security / Infrastructure
* **Severity:** Medium
* **Target Endpoint:** `POST /api/v1/auth/login`
* **File References:**
  - `apps/api/src/config/redis.ts` (Lines 147-172)
  - `apps/api/src/middleware/rateLimiter.ts` (Lines 10-35)
* **Description:**
  In `apps/api/src/config/redis.ts`, the distributed rate limiting store factory checks:
  ```typescript
  if (env.NODE_ENV === "production" || process.env.ENABLE_REDIS_RATE_LIMIT === "true") { ... }
  if (redisClient && redisClient.status === "ready") { ... }
  return undefined; // Falls back to memory store
  ```
  When the application starts up, `loginRateLimiter` is instantiated at module evaluation time (`import { loginRateLimiter } from ...`), which occurs *before* `redisClient` connects and transitions to `"ready"`. Because `ENABLE_REDIS_RATE_LIMIT` is not set by default in development, `createDistributedRateLimitStore` returns `undefined`, defaulting to `express-rate-limit`'s in-memory store.
* **Impact:**
  - Rate limiting is process-bound. Restarting the server resets all login attempt counters.
  - In clustered development or local containerized deployments without the flag, rate limits are not shared across workers.
* **Remediation:**
  Initialize the rate limiter store lazily upon first request, or await Redis readiness in `server.ts` before mounting rate-limited routes.

---

### BUG-19-05: Deterministic Seed UUIDs Rejected by `userIdParamSchema` (`z.string().uuid()`)
* **Module:** Users
* **Severity:** Medium
* **Target Endpoint:** `GET /api/v1/users/:id`, `PATCH /api/v1/users/:id`, `PATCH /api/v1/users/:id/status`
* **File References:**
  - `apps/api/src/schemas/user.schema.ts` (Lines 34-40)
  - `apps/api/src/schemas/ticket.schema.ts` (Lines 10-18)
* **Description:**
  In `apps/api/src/schemas/user.schema.ts`, `userIdParamSchema` uses Zod's native `.uuid()` validator:
  ```typescript
  export const userIdParamSchema = z.object({
    id: z.string().uuid({ message: "Invalid user ID format: must be a valid UUID" }),
  });
  ```
  Zod's `.uuid()` strictly enforces RFC 4122 UUID v1, v3, v4, or v5 format (checking the version nibble). Consequently, deterministic seed UUIDs used by the database seeder (such as `00000001-0000-0000-0000-000000000008` for the admin user) fail validation with `400 Bad Request`.
  In contrast, `ticket.schema.ts` uses `UUID_REGEX`:
  ```typescript
  const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  ```
* **Steps to Reproduce:**
  1. Authenticate as Admin.
  2. Send request: `GET /api/v1/users/00000001-0000-0000-0000-000000000008`.
* **Expected Result:**
  Returns HTTP 200 with the seeded Admin user record.
* **Actual Result:**
  Returns `HTTP 400 Bad Request`:
  ```json
  {
    "data": null,
    "error": {
      "code": "VALIDATION_ERROR",
      "message": "Invalid request data",
      "details": [
        {
          "path": "id",
          "message": "Invalid user ID format: must be a valid UUID"
        }
      ]
    },
    "meta": {}
  }
  ```
* **Impact:**
  Seeded administrative and agent users cannot be inspected or managed via `/api/v1/users/:id` REST endpoints, breaking integration test fixtures that rely on deterministic IDs.
* **Remediation:**
  Change `user.schema.ts` to use `UUID_REGEX` consistent with `ticket.schema.ts`:
  ```typescript
  id: z.string().regex(UUID_REGEX, "Invalid user ID format: must be a valid UUID")
  ```

---

### BUG-19-06: Deactivated User Existing JWT Token Retains API Access (Missing Active Check in Middleware)
* **Module:** Authentication & Security
* **Severity:** HIGH (Security Vulnerability)
* **Target Endpoint:** All Authenticated Endpoints (`/api/v1/tickets`, `/api/v1/comments`, `/api/v1/users`, etc.)
* **File References:**
  - `apps/api/src/middleware/auth.middleware.ts` (Lines 13-43)
  - `apps/api/src/routes/auth.routes.ts` (Line 42)
* **Description:**
  When a user logs in, `auth.routes.ts` checks `if (!user.isActive) throw new UnauthorizedError("Account is deactivated")`.
  However, the `authenticate` middleware in `auth.middleware.ts` only performs stateless cryptographic verification of the JWT:
  ```typescript
  const payload = verifyToken(token);
  req.user = {
    id: payload.userId,
    email: payload.email,
    role: payload.role,
  };
  next();
  ```
  `authenticate` does **not** check whether the user has been deactivated in the database, nor does it query a Redis-backed token revocation blocklist.
* **Steps to Reproduce:**
  1. Admin creates and logs in an agent user (`agent@supportdesk.internal`), obtaining an access token.
  2. Admin deactivates the agent account via `PATCH /api/v1/users/:id/status` (`isActive: false`).
  3. Deactivated agent sends `GET /api/v1/tickets` using the pre-existing access token.
* **Expected Result:**
  Returns `HTTP 401 Unauthorized` or `HTTP 403 Forbidden` (`"Account is deactivated"`).
* **Actual Result:**
  Returns `HTTP 200 OK`! The deactivated agent can continue reading tickets, creating comments, and accessing staff resources until the JWT expires (up to 24 hours).
* **Impact:**
  Immediate employee termination or compromised account lockouts are ineffective against active sessions until token expiry.
* **Remediation:**
  Implement one of the following remediation patterns:
  1. **Redis Token Blocklist**: When an account is deactivated, publish its `userId` or token `jti` to a Redis revocation set with a TTL matching JWT lifetime, and check this set in `authenticate`.
  2. **Active Status Verification**: Query `prisma.user.findUnique({ where: { id: payload.userId }, select: { isActive: true } })` in `authenticate` (with short 60s Redis caching).

---

### BUG-19-07: Undocumented HTTP 400 Foreign-Key Guard on `DELETE /api/v1/tickets/:id`
* **Module:** Tickets
* **Severity:** Low
* **Target Endpoint:** `DELETE /api/v1/tickets/:id`
* **File References:**
  - `apps/api/src/controllers/ticket.controller.ts`
  - `apps/api/src/services/ticket.service.ts`
  - `apps/api/src/docs/swagger.ts`
* **Description:**
  The `ticket.service.ts` implementation enforces a relational integrity business rule:
  ```typescript
  if (ticket.comments.length > 0 || ticket.attachments.length > 0) {
    throw new BadRequestError("Cannot delete ticket with existing comments or attachments");
  }
  ```
  While this business rule is intentional and necessary for audit compliance, the OpenAPI specification lists only `204 No Content` (or `200 OK`) and `404 Not Found` for the DELETE operation, omitting the expected `400 Bad Request` condition.
* **Steps to Reproduce:**
  1. Create a ticket.
  2. Add a comment to the ticket.
  3. Send `DELETE /api/v1/tickets/:id` as Administrator.
* **Expected Result (per OpenAPI):**
  Undocumented behavior.
* **Actual Result:**
  Returns `HTTP 400 Bad Request`:
  ```json
  {
    "data": null,
    "error": {
      "code": "BAD_REQUEST",
      "message": "Cannot delete ticket with existing comments or attachments"
    },
    "meta": {}
  }
  ```
* **Impact:**
  API consumers may interpret HTTP 400 as a client malformation error rather than a documented relational constraint violation.
* **Remediation:**
  Add HTTP 400 response documentation to `DELETE /api/v1/tickets/:id` in `apps/api/src/docs/swagger.ts`.

---

## 3. Recommended Remediation Roadmap

```mermaid
flowchart TD
    subgraph P1["Priority 1: Security Critical"]
        BUG06["BUG-19-06: Add Deactivated Token Revocation in Auth Middleware"]
    end
    subgraph P2["Priority 2: API Contract & Integrity"]
        BUG05["BUG-19-05: Unify UUID Regex in user.schema.ts"]
        BUG01["BUG-19-01: Correct RegisterRequest Schema in OpenAPI"]
        BUG04["BUG-19-04: Lazy Init Redis Rate Limiter Store"]
    end
    subgraph P3["Priority 3: Documentation & Polish"]
        BUG03["BUG-19-03: Register Missing 17 Endpoints in Swagger"]
        BUG02["BUG-19-02: Document assigneeId=unassigned Union in OpenAPI"]
        BUG07["BUG-19-07: Document DELETE 400 Guard in OpenAPI"]
    end

    BUG06 --> BUG05 --> BUG01 --> BUG04 --> BUG03 --> BUG02 --> BUG07
```
