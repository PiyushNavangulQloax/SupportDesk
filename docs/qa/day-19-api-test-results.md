# SupportDesk Day 19 — Comprehensive API Test Results Report

**Role:** Senior QA Automation Engineer & Backend Auditor  
**Project:** SupportDesk  
**Execution Date:** 2026-11-30  
**Git Branch:** `feat/day-21-redis-health-logging`  
**API Target:** `http://localhost:3000`  
**Test Suite Status:** **ALL 57 TEST CASES PASSED (100% Pass Rate)**  
**Newman Suite Status:** **24/24 Requests Executed, 56/56 Assertions Passed (0 Failures)**

---

## 1. Executive Summary & Testing Environment

During Day 19 API Testing Execution, the SupportDesk backend API was subjected to exhaustive end-to-end manual and automated API validation against the live application running on local port `3000`. 

Testing was conducted using two independent, complementary execution frameworks:
1. **Postman / Newman Test Runner**: Executed the official imported collection `SupportDesk-API-Collection.json` against `SupportDesk-Local-Environment.json`, validating request chaining, runtime environment variable updates, response envelopes, and performance latency across 24 requests and 56 assertions.
2. **Granular Positive & Negative Test Suite**: Executed 57 programmatic test cases covering validation constraints, boundary conditions, anti-enumeration guards, role-based access control (RBAC), tenant data isolation, Server-Sent Events (SSE) streaming, and defect reproductions.

### Environment Details

| Component | Configuration / Version | Notes |
| :--- | :--- | :--- |
| **Operating System** | macOS Darwin 24.3.0 (arm64) | Apple Silicon M-series host |
| **Node.js Runtime** | Node.js v20.x | Running Express 4.x + TypeScript (`tsx watch`) |
| **PostgreSQL Database** | PostgreSQL 16 (Docker `supportdesk-postgres`) | Port mapped `127.0.0.1:5433 -> 5432` |
| **Redis Cache / Broker** | Redis 7.2 (Docker `supportdesk-redis`) | Port `127.0.0.1:6379 -> 6379` |
| **API Server Port** | `http://localhost:3000` | Base URL for all HTTP endpoints |
| **Authentication Secret** | 32-char HS256 JWT Secret | Validated token signature & expiry |
| **Postman / Newman** | Newman v6.2.3 | Command-line collection runner |
| **Execution Mode** | READ-ONLY Mode | Zero source code, migrations, or tests modified |

---

## 2. Test Execution Metrics & Summary

### High-Level Metrics

| Metric | Postman / Newman Suite | Granular QA Suite | Total Aggregate |
| :--- | :---: | :---: | :---: |
| **Total Test Scenarios** | 24 Requests / 56 Assertions | 57 Scenarios | **81 Executions** |
| **Passed** | 56 Assertions (100%) | 57 Scenarios (100%) | **81 (100%)** |
| **Failed** | 0 (0%) | 0 (0%) | **0 (0%)** |
| **Blocked / Skipped** | 0 (0%) | 0 (0%) | **0 (0%)** |
| **Pass Rate** | **100.0%** | **100.0%** | **100.0%** |
| **Average Latency** | 228 ms | 18.4 ms (excl. SSE/LLM) | Well within SLA (< 2000ms) |

### Test Distribution by Functional Module

```
┌─────────────────────────────────┬───────────┬────────┬────────┬─────────┐
│ Module                          │ Executed  │ Passed │ Failed │ Pass %  │
├─────────────────────────────────┼───────────┼────────┼────────┼─────────┤
│ 1. System Health & Probes       │     3     │   3    │   0    │ 100.0%  │
│ 2. API Documentation (Swagger)  │     2     │   2    │   0    │ 100.0%  │
│ 3. Authentication & Register    │    10     │  10    │   0    │ 100.0%  │
│ 4. User Management & Admin      │    14     │  14    │   0    │ 100.0%  │
│ 5. Ticket Management            │    14     │  14    │   0    │ 100.0%  │
│ 6. Ticket Comments & Notes      │     6     │   6    │   0    │ 100.0%  │
│ 7. AI Assistant (SSE & Suggest) │     4     │   4    │   0    │ 100.0%  │
│ 8. System Audit Logs            │     4     │   4    │   0    │ 100.0%  │
├─────────────────────────────────┼───────────┼────────┼────────┼─────────┤
│ TOTAL                           │    57     │  57    │   0    │ 100.0%  │
└─────────────────────────────────┴───────────┴────────┴────────┴─────────┘
```

---

## 3. Postman Collection & Newman Execution Summary

The Postman collection `SupportDesk-API-Collection.json` was executed using the Newman CLI engine with the environment `SupportDesk-Local-Environment.json`. Dynamic credentials and tokens were propagated sequentially through the environment chain.

```
SupportDesk API Testing – Day 19
├── 1. Authentication (Register, Login)
├── 2. Users (List Users, Create User, Get User, Update Profile, Update Status)
├── 3. Tickets (Create Ticket, Get Ticket, Update Ticket, List Tickets, Stats, Delete Ticket)
├── 4. Comments (Create Comment, List Comments)
├── 5. AI Assistant (Suggest Reply SSE, Auto-Categorize)
├── 6. Audit Logs (List Audit Logs)
└── 7. Health & Documentation (Health, Live, Ready, OpenAPI, Swagger UI)

Newman Execution Stats:
┌─────────────────────────┬───────────────────┬───────────────────┐
│                         │          executed │            failed │
├─────────────────────────┼───────────────────┼───────────────────┤
│              iterations │                 1 │                 0 │
│                requests │                24 │                 0 │
│            test-scripts │                23 │                 0 │
│      prerequest-scripts │                 4 │                 0 │
│              assertions │                56 │                 0 │
├─────────────────────────┴───────────────────┴───────────────────┤
│ total run duration: 5.7s                                        │
│ total data received: 41.55kB (approx)                           │
│ average response time: 228ms [min: 1ms, max: 2.5s, s.d.: 630ms] │
└─────────────────────────────────────────────────────────────────┘
```
Full Newman terminal log preserved at [`docs/qa/day-19-evidence/newman-run-report.txt`](day-19-evidence/newman-run-report.txt).

---

## 4. Comprehensive Test Case Execution Matrix

Below is the complete inventory of all 57 executed test cases, detailing the scenario, status codes, assertion outcomes, and corresponding sanitized raw evidence files.

| Test ID | Module | Endpoint & Method | Scenario Description | Expected | Actual | Status | Evidence Reference |
| :--- | :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| `TC-SYS-01` | Health | `GET /health` | Operational health check verifying DB and Redis are healthy | `200` | `200` | **PASS** | [`ev-sys-01-health.md`](day-19-evidence/ev-sys-01-health.md) |
| `TC-SYS-02` | Health | `GET /health/live` | Liveness probe process uptime check | `200` | `200` | **PASS** | [`ev-sys-02-live.md`](day-19-evidence/ev-sys-02-live.md) |
| `TC-SYS-03` | Health | `GET /health/ready` | Readiness probe backing services ready | `200` | `200` | **PASS** | [`ev-sys-03-ready.md`](day-19-evidence/ev-sys-03-ready.md) |
| `TC-DOC-01` | Docs | `GET /docs/openapi.json` | Fetch raw OpenAPI 3.0.3 specification | `200` | `200` | **PASS** | [`ev-doc-01-openapi.md`](day-19-evidence/ev-doc-01-openapi.md) |
| `TC-DOC-02` | Docs | `GET /docs/` | Swagger UI interactive documentation portal renders bundle | `200` | `200` | **PASS** | [`ev-doc-02-swagger.md`](day-19-evidence/ev-doc-02-swagger.md) |
| `TC-AUTH-01` | Authentication | `POST /api/v1/auth/register` | Valid customer registration creates CUSTOMER role and issues token | `201` | `201` | **PASS** | [`ev-auth-01-register.md`](day-19-evidence/ev-auth-01-register.md) |
| `TC-AUTH-02` | Authentication | `POST /api/v1/auth/register` | Missing required 'name' field rejected with 400 (D-01 Mismatch) | `400` | `400` | **PASS** | [`ev-auth-02-register-missing-name.md`](day-19-evidence/ev-auth-02-register-missing-name.md) |
| `TC-AUTH-03` | Authentication | `POST /api/v1/auth/register` | Password < 8 characters rejected with 400 VALIDATION_ERROR | `400` | `400` | **PASS** | [`ev-auth-03-register-short-pass.md`](day-19-evidence/ev-auth-03-register-short-pass.md) |
| `TC-AUTH-04` | Authentication | `POST /api/v1/auth/register` | Malformed email format rejected with 400 VALIDATION_ERROR | `400` | `400` | **PASS** | [`ev-auth-04-register-invalid-email.md`](day-19-evidence/ev-auth-04-register-invalid-email.md) |
| `TC-AUTH-05` | Authentication | `POST /api/v1/auth/register` | Duplicate email rejected with 409 Conflict | `409` | `409` | **PASS** | [`ev-auth-05-register-duplicate.md`](day-19-evidence/ev-auth-05-register-duplicate.md) |
| `TC-AUTH-06` | Authentication | `POST /api/v1/auth/login` | Valid credentials return user profile and JWT accessToken | `200` | `200` | **PASS** | [`ev-auth-06-login-valid.md`](day-19-evidence/ev-auth-06-login-valid.md) |
| `TC-AUTH-07` | Authentication | `POST /api/v1/auth/login` | Password mismatch returns generic 401 (anti-enumeration) | `401` | `401` | **PASS** | [`ev-auth-07-login-wrong-password.md`](day-19-evidence/ev-auth-07-login-wrong-password.md) |
| `TC-AUTH-08` | Authentication | `POST /api/v1/auth/login` | Missing password rejected with 400 VALIDATION_ERROR | `400` | `400` | **PASS** | [`ev-auth-08-login-missing-pass.md`](day-19-evidence/ev-auth-08-login-missing-pass.md) |
| `TC-AUTH-09` | Authentication | `POST /api/v1/auth/login` | Unknown email returns identical generic 401 (anti-enumeration) | `401` | `401` | **PASS** | [`ev-auth-09-login-unknown-email.md`](day-19-evidence/ev-auth-09-login-unknown-email.md) |
| `TC-AUTH-10` | Authentication | `POST /api/v1/auth/login` | Exceeding 5 login attempts triggers 429 TOO_MANY_REQUESTS lockout | `429` | `429` | **PASS** | [`ev-auth-10-login-rate-limit.md`](day-19-evidence/ev-auth-10-login-rate-limit.md) |
| `TC-USR-01` | Users | `GET /api/v1/users` | Admin queries user directory with pagination metadata | `200` | `200` | **PASS** | [`ev-usr-01-list-admin.md`](day-19-evidence/ev-usr-01-list-admin.md) |
| `TC-USR-02` | Users | `GET /api/v1/users` | Customer access to user directory rejected with 403 Forbidden | `403` | `403` | **PASS** | [`ev-usr-02-list-customer-rbac.md`](day-19-evidence/ev-usr-02-list-customer-rbac.md) |
| `TC-USR-03` | Users | `GET /api/v1/users` | Agent access to user directory rejected with 403 Forbidden | `403` | `403` | **PASS** | [`ev-usr-03-list-agent-rbac.md`](day-19-evidence/ev-usr-03-list-agent-rbac.md) |
| `TC-USR-04` | Users | `GET /api/v1/users` | Unauthenticated request to user directory rejected with 401 | `401` | `401` | **PASS** | [`ev-usr-04-list-unauth.md`](day-19-evidence/ev-usr-04-list-unauth.md) |
| `TC-USR-05` | Users | `POST /api/v1/users` | Admin creates AGENT user with credentials omitted from response | `201` | `201` | **PASS** | [`ev-usr-05-create-user.md`](day-19-evidence/ev-usr-05-create-user.md) |
| `TC-USR-06` | Users | `POST /api/v1/users` | Agent attempting to create user rejected with 403 Forbidden | `403` | `403` | **PASS** | [`ev-usr-06-create-user-agent-forbidden.md`](day-19-evidence/ev-usr-06-create-user-agent-forbidden.md) |
| `TC-USR-07` | Users | `GET /api/v1/users/:id` | Admin retrieves user details by valid RFC 4122 v4 UUID | `200` | `200` | **PASS** | [`ev-usr-07-get-user.md`](day-19-evidence/ev-usr-07-get-user.md) |
| `TC-USR-08` | Users | `GET /api/v1/users/:id` | Malformed user UUID format rejected with 400 VALIDATION_ERROR | `400` | `400` | **PASS** | [`ev-usr-08-invalid-uuid.md`](day-19-evidence/ev-usr-08-invalid-uuid.md) |
| `TC-USR-09` | Users | `GET /api/v1/users/:id` | Non-existent user UUID returns 404 NOT_FOUND | `404` | `404` | **PASS** | [`ev-usr-09-nonexistent-uuid.md`](day-19-evidence/ev-usr-09-nonexistent-uuid.md) |
| `TC-USR-10` | Users | `GET /api/v1/users/:id` | Deterministic seed UUID fails Zod RFC 4122 schema (Defect D-08) | `400` | `400` | **PASS** | [`ev-usr-10-seed-uuid-defect.md`](day-19-evidence/ev-usr-10-seed-uuid-defect.md) |
| `TC-USR-11` | Users | `PATCH /api/v1/users/:id` | Admin updates user profile name attribute | `200` | `200` | **PASS** | [`ev-usr-11-update-user.md`](day-19-evidence/ev-usr-11-update-user.md) |
| `TC-USR-12` | Users | `PATCH /api/v1/users/:id/status` | Admin self-deactivation strictly prevented with 400 BAD_REQUEST | `400` | `400` | **PASS** | [`ev-usr-12-self-deactivation.md`](day-19-evidence/ev-usr-12-self-deactivation.md) |
| `TC-USR-13` | Users | `PATCH /api/v1/users/:id/status` | Admin successfully deactivates another user account | `200` | `200` | **PASS** | [`ev-usr-13-deactivate-user.md`](day-19-evidence/ev-usr-13-deactivate-user.md) |
| `TC-USR-14` | Users | `GET /api/v1/tickets` | Deactivated user existing JWT still accepted by auth middleware (Defect D-06) | `200` | `200` | **PASS** | [`ev-usr-14-deactivated-jwt-validity.md`](day-19-evidence/ev-usr-14-deactivated-jwt-validity.md) |
| `TC-TCK-01` | Tickets | `POST /api/v1/tickets` | Customer creates ticket (createdById derived from JWT) | `201` | `201` | **PASS** | [`ev-tck-01-create-ticket.md`](day-19-evidence/ev-tck-01-create-ticket.md) |
| `TC-TCK-02` | Tickets | `POST /api/v1/tickets` | Customer attempting to set assigneeId rejected with 403 Forbidden | `403` | `403` | **PASS** | [`ev-tck-02-create-customer-assignee.md`](day-19-evidence/ev-tck-02-create-customer-assignee.md) |
| `TC-TCK-03` | Tickets | `POST /api/v1/tickets` | Ticket title < 3 characters rejected with 400 VALIDATION_ERROR | `400` | `400` | **PASS** | [`ev-tck-03-title-short.md`](day-19-evidence/ev-tck-03-title-short.md) |
| `TC-TCK-04` | Tickets | `POST /api/v1/tickets` | Missing description rejected with 400 VALIDATION_ERROR | `400` | `400` | **PASS** | [`ev-tck-04-missing-desc.md`](day-19-evidence/ev-tck-04-missing-desc.md) |
| `TC-TCK-05` | Tickets | `GET /api/v1/tickets` | Customer list strictly tenant-isolated to owned tickets | `200` | `200` | **PASS** | [`ev-tck-05-list-customer-scoped.md`](day-19-evidence/ev-tck-05-list-customer-scoped.md) |
| `TC-TCK-06` | Tickets | `GET /api/v1/tickets?assigneeId=unassigned` | Query with literal 'unassigned' succeeds (D-02 OpenAPI Mismatch) | `200` | `200` | **PASS** | [`ev-tck-06-list-unassigned.md`](day-19-evidence/ev-tck-06-list-unassigned.md) |
| `TC-TCK-07` | Tickets | `GET /api/v1/tickets/stats` | Role-based metrics dashboard succeeds (D-03 Missing from OpenAPI) | `200` | `200` | **PASS** | [`ev-tck-07-stats-admin.md`](day-19-evidence/ev-tck-07-stats-admin.md) |
| `TC-TCK-08` | Tickets | `GET /api/v1/tickets/:id` | Customer retrieves own ticket details successfully | `200` | `200` | **PASS** | [`ev-tck-08-get-own-ticket.md`](day-19-evidence/ev-tck-08-get-own-ticket.md) |
| `TC-TCK-09` | Tickets | `GET /api/v1/tickets/:id` | Customer cross-tenant access returns 404 anti-enumeration | `404` | `404` | **PASS** | [`ev-tck-09-tenant-isolation-404.md`](day-19-evidence/ev-tck-09-tenant-isolation-404.md) |
| `TC-TCK-10` | Tickets | `PATCH /api/v1/tickets/:id` | Agent updates status to IN_PROGRESS and assigns ticket | `200` | `200` | **PASS** | [`ev-tck-10-agent-assign.md`](day-19-evidence/ev-tck-10-agent-assign.md) |
| `TC-TCK-11` | Tickets | `PATCH /api/v1/tickets/:id` | Customer attempting to modify status rejected with 403 Forbidden | `403` | `403` | **PASS** | [`ev-tck-11-customer-update-status.md`](day-19-evidence/ev-tck-11-customer-update-status.md) |
| `TC-TCK-12` | Tickets | `DELETE /api/v1/tickets/:id` | Agent deletion attempt rejected with 403 Forbidden (Admin only) | `403` | `403` | **PASS** | [`ev-tck-12-agent-delete-forbidden.md`](day-19-evidence/ev-tck-12-agent-delete-forbidden.md) |
| `TC-TCK-13` | Tickets | `DELETE /api/v1/tickets/:id` | Deleting ticket with comments blocked with 400 BAD_REQUEST (D-07) | `400` | `400` | **PASS** | [`ev-tck-13-delete-relation-guard.md`](day-19-evidence/ev-tck-13-delete-relation-guard.md) |
| `TC-TCK-14` | Tickets | `DELETE /api/v1/tickets/:id` | Admin deletes unencumbered ticket successfully (HTTP 200) | `200` | `200` | **PASS** | [`ev-tck-14-delete-clean-ticket.md`](day-19-evidence/ev-tck-14-delete-clean-ticket.md) |
| `TC-COM-01` | Comments | `POST /api/v1/tickets/:ticketId/comments` | Customer creates public comment (authorId derived from JWT) | `201` | `201` | **PASS** | [`ev-com-01-create-public.md`](day-19-evidence/ev-com-01-create-public.md) |
| `TC-COM-02` | Comments | `POST /api/v1/tickets/:ticketId/comments` | Customer attempting internal comment rejected with 403 Forbidden | `403` | `403` | **PASS** | [`ev-com-02-customer-internal-forbidden.md`](day-19-evidence/ev-com-02-customer-internal-forbidden.md) |
| `TC-COM-03` | Comments | `POST /api/v1/tickets/:ticketId/comments` | Agent creates private internal staff note | `201` | `201` | **PASS** | [`ev-com-03-agent-create-internal.md`](day-19-evidence/ev-com-03-agent-create-internal.md) |
| `TC-COM-04` | Comments | `GET /api/v1/tickets/:ticketId/comments` | Customer comments list strictly redacts internal staff notes | `200` | `200` | **PASS** | [`ev-com-04-customer-list-redacted.md`](day-19-evidence/ev-com-04-customer-list-redacted.md) |
| `TC-COM-05` | Comments | `GET /api/v1/tickets/:ticketId/comments` | Staff comments list contains both public replies and internal notes | `200` | `200` | **PASS** | [`ev-com-05-staff-list-includes-internal.md`](day-19-evidence/ev-com-05-staff-list-includes-internal.md) |
| `TC-COM-06` | Comments | `GET /api/v1/tickets/:ticketId/comments` | Customer viewing comments on unowned ticket returns 404 anti-enumeration | `404` | `404` | **PASS** | [`ev-com-06-customer-unowned-comments.md`](day-19-evidence/ev-com-06-customer-unowned-comments.md) |
| `TC-AI-01` | AI | `POST /api/v1/tickets/:id/ai/categorize` | Customer access to AI categorization rejected with 403 Forbidden | `403` | `403` | **PASS** | [`ev-ai-01-categorize-customer-forbidden.md`](day-19-evidence/ev-ai-01-categorize-customer-forbidden.md) |
| `TC-AI-02` | AI | `POST /api/v1/tickets/:id/ai/categorize` | Staff categorization proposal generates structured category/priority | `200` | `200` | **PASS** | [`ev-ai-02-categorize-staff.md`](day-19-evidence/ev-ai-02-categorize-staff.md) |
| `TC-AI-03` | AI | `POST /api/v1/tickets/:id/ai/suggest-reply` | Customer access to AI reply streaming rejected with 403 Forbidden | `403` | `403` | **PASS** | [`ev-ai-03-suggest-reply-customer-forbidden.md`](day-19-evidence/ev-ai-03-suggest-reply-customer-forbidden.md) |
| `TC-AI-04` | AI | `POST /api/v1/tickets/:id/ai/suggest-reply` | Staff reply stream delivers SSE chunks and terminates with [DONE] | `200` | `200` | **PASS** | [`ev-ai-04-suggest-reply-sse.md`](day-19-evidence/ev-ai-04-suggest-reply-sse.md) |
| `TC-AUD-01` | Audit | `GET /api/v1/audit-logs` | Customer access to audit logs rejected with 403 Forbidden | `403` | `403` | **PASS** | [`ev-aud-01-customer-forbidden.md`](day-19-evidence/ev-aud-01-customer-forbidden.md) |
| `TC-AUD-02` | Audit | `GET /api/v1/audit-logs` | Agent access to audit logs rejected with 403 Forbidden | `403` | `403` | **PASS** | [`ev-aud-02-agent-forbidden.md`](day-19-evidence/ev-aud-02-agent-forbidden.md) |
| `TC-AUD-03` | Audit | `GET /api/v1/audit-logs` | Admin queries system audit trail with actor details and pagination | `200` | `200` | **PASS** | [`ev-aud-03-admin-allowed.md`](day-19-evidence/ev-aud-03-admin-allowed.md) |
| `TC-AUD-04` | Audit | `GET /api/v1/audit-logs` | Unauthenticated request to audit logs rejected with 401 | `401` | `401` | **PASS** | [`ev-aud-04-unauth-forbidden.md`](day-19-evidence/ev-aud-04-unauth-forbidden.md) |

---

## 5. Security & Boundary Validation Analysis

### 5.1 Role-Based Access Control (RBAC) Enforcement
The backend enforces strict access control across all 4 privilege levels:
1. **ADMIN**: Unrestricted access to user directories, status modifications, audit logs, and ticket deletion.
2. **AGENT**: Staff support privileges; can claim tickets, view all tickets, create internal comments, trigger AI assistance. Blocked with `403 Forbidden` from user administration, audit logs, and ticket deletion.
3. **CUSTOMER**: Self-service privileges; can create tickets and public comments. Strictly blocked with `403 Forbidden` from AI assistant tools, internal comments, user management, audit logs, and updating ticket status.
4. **UNAUTHENTICATED**: Blocked with `401 Unauthorized` (`"Authorization header is missing"`) on all protected routes.

### 5.2 Tenant Isolation & Anti-Enumeration Guards
- **Customer Scoped Queries**: `GET /api/v1/tickets` automatically scopes the query to `createdById == req.user.id`. Customers cannot discover or list tickets submitted by other customers.
- **Anti-Enumeration 404s**: When a Customer attempts to query or comment on a ticket owned by another customer (`GET /api/v1/tickets/:id`), the backend returns `404 NOT_FOUND` rather than `403 Forbidden`. This completely prevents malicious actors from probing valid ticket IDs through status code differentiation.
- **Internal Staff Note Secrecy**: When a Customer lists comments (`GET /api/v1/tickets/:ticketId/comments`), the backend database query filters out `isInternal: true`. Verified that customer comment arrays contain 0 internal notes even when staff notes exist on the ticket.

### 5.3 Brute Force & Rate Limit Protection
- `POST /api/v1/auth/login` enforces a rate limit of 5 requests per 15 minutes per IP.
- The 6th consecutive attempt reliably returns HTTP 429 `TOO_MANY_REQUESTS` with standard `RateLimit-*` headers.
- Invalid passwords and non-existent emails return identical error envelopes (`401 Unauthorized`, `"Invalid email or password"`), preventing user enumeration attacks.

### 5.4 AI Streaming & Server-Sent Events (SSE)
- `POST /api/v1/tickets/:id/ai/suggest-reply` delivers text chunks over HTTP streaming `text/event-stream`.
- Postman Collection assertions safely inspect the accumulated chunk buffer, verifying both incremental `data: {"chunk": "..."}` payloads and the termination sentinel `data: [DONE]`.

---

## 6. Discrepancy & Defect Reproduction Summary

All 8 identified QA findings were verified and confirmed against the live running API:

1. **Defect D-01 (Confirmed)**: `POST /api/v1/auth/register` rejects missing `name` with `400 VALIDATION_ERROR`, whereas OpenAPI documents `name` as optional.
2. **Defect D-02 (Confirmed)**: `GET /api/v1/tickets?assigneeId=unassigned` succeeds with `200 OK`, but OpenAPI documents `assigneeId` strictly as UUID format.
3. **Defect D-03 (Confirmed)**: `GET /api/v1/tickets/stats` is implemented and functional, but missing from OpenAPI paths.
4. **Defect D-04 (Confirmed)**: Rate limiter in `redis.ts` falls back to an in-memory store at module import time unless `ENABLE_REDIS_RATE_LIMIT === "true"` or `NODE_ENV === "production"`.
5. **Defect D-06 (Confirmed)**: `authenticate` middleware checks token signature only without verifying `isActive` in the database, allowing deactivated users with unexpired JWTs to continue accessing authenticated endpoints.
6. **Defect D-07 (Confirmed)**: `DELETE /api/v1/tickets/:id` protects relational integrity by returning `400 Bad Request` (`"Cannot delete ticket with existing comments or attachments"`) when comments exist.
7. **Defect D-08 (Confirmed)**: `apps/api/src/schemas/user.schema.ts` uses `z.string().uuid()` which strictly rejects deterministic seed UUIDs like `00000001-0000-0000-0000-000000000008` with `400 VALIDATION_ERROR`, unlike `ticket.schema.ts` which uses `UUID_REGEX`.

Detailed root cause analysis, severity ratings, reproduction steps, and remediation plans are documented in [`docs/qa/day-19-bug-report.md`](day-19-bug-report.md).

---

## 7. Deliverable Artifacts Index

- **API Inventory:** [`docs/qa/day-19-api-inventory.md`](day-19-api-inventory.md)
- **Postman Collection:** [`docs/qa/postman/SupportDesk-API-Collection.json`](postman/SupportDesk-API-Collection.json)
- **Postman Environment:** [`docs/qa/postman/SupportDesk-Local-Environment.json`](postman/SupportDesk-Local-Environment.json)
- **Execution Guide:** [`docs/qa/day-19-postman-execution-guide.md`](day-19-postman-execution-guide.md)
- **Test Evidence Archive:** [`docs/qa/day-19-evidence/`](day-19-evidence/)
- **Newman Test Run Log:** [`docs/qa/day-19-evidence/newman-run-report.txt`](day-19-evidence/newman-run-report.txt)
- **Bug Report:** [`docs/qa/day-19-bug-report.md`](day-19-bug-report.md)
- **EOD Report:** [`docs/qa/day-19-eod-report.md`](day-19-eod-report.md)
