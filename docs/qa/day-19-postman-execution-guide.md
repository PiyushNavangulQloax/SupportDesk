# SupportDesk Day 19 — Postman Collection Execution Guide

**Role:** Senior QA Automation Engineer  
**Project:** SupportDesk  
**Target Environments:** Local Development (`http://localhost:3000`), Docker Staging (`http://api:3000`)  
**Companion Artifacts:**
* Postman Collection: `docs/qa/postman/SupportDesk-API-Collection.json`
* Postman Environment: `docs/qa/postman/SupportDesk-Local-Environment.json`
* API Inventory: `docs/qa/day-19-api-inventory.md`

---

## 1. Overview & Import Instructions

The SupportDesk Postman Collection v2.1.0 covers all 23 backend API endpoints organized into 7 functional folders with end-to-end automated assertions, response envelope validation, and dynamic variable propagation.

### 1.1 Importing into Postman
1. Launch **Postman** (Desktop application recommended for Server-Sent Events inspection).
2. Click **Import** in the upper-left navigation bar.
3. Select or drag-and-drop the two artifact files:
   * `docs/qa/postman/SupportDesk-API-Collection.json`
   * `docs/qa/postman/SupportDesk-Local-Environment.json`
4. Confirm the import:
   * Collection Name: **SupportDesk API Testing – Day 19**
   * Environment Name: **SupportDesk Local Environment**
5. In the top-right environment selector dropdown, select **SupportDesk Local Environment**.

---

## 2. Environment Configuration

The environment file defines 9 dynamic runtime variables. No credentials, tokens, or passwords are hardcoded.

| Variable | Initial Value | Current Value / Scope | Description |
| :--- | :--- | :--- | :--- |
| `baseUrl` | `http://localhost:3000` | Static / Configurable | Root URL of the SupportDesk Express API |
| `testEmail` | `customer.test@example.com` | Configurable | Reusable email for public registration tests |
| `accessToken` | `""` | Dynamic (Runtime) | Active JWT Bearer token inherited across requests |
| `customerToken` | `""` | Dynamic (Runtime) | JWT token of verified Customer user |
| `agentToken` | `""` | Dynamic (Runtime) | JWT token of verified Support Agent user |
| `adminToken` | `""` | Dynamic (Runtime) | JWT token of verified Administrator user |
| `userId` | `""` | Dynamic (Runtime) | UUID of created or queried user |
| `ticketId` | `""` | Dynamic (Runtime) | UUID of created ticket for chained operations |
| `commentId` | `""` | Dynamic (Runtime) | UUID of created comment on ticket |

> [!TIP]
> The collection runner and test scripts automatically populate `accessToken`, `userId`, `ticketId`, and `commentId` as tests run. If testing with specific pre-seeded accounts, you can paste pre-generated JWT tokens directly into `adminToken` or `agentToken`.

---

## 3. Required Test Accounts & Role Hierarchy

SupportDesk uses a strict Role-Based Access Control (RBAC) hierarchy with 3 roles:

```mermaid
graph TD
    ADMIN["ADMIN (Full Privileges)"]
    AGENT["AGENT (Staff Support)"]
    CUSTOMER["CUSTOMER (Self-Service)"]

    ADMIN -->|Manage Users & Audit| USERS["/api/v1/users & /api/v1/audit-logs"]
    ADMIN -->|Delete Tickets| DEL["DELETE /api/v1/tickets/:id"]
    ADMIN -->|AI Assist & Triage| AI["/api/v1/tickets/:id/ai/*"]
    AGENT -->|AI Assist & Triage| AI
    ADMIN -->|View All & Internal Notes| ALL_TICKETS["All Tickets & Comments"]
    AGENT -->|View All & Internal Notes| ALL_TICKETS
    CUSTOMER -->|Tenant-Isolated Access| OWN_TICKETS["Own Tickets & Public Comments Only"]
```

### Obtaining Role Tokens Safely:
1. **CUSTOMER Token:** Execute `POST /api/v1/auth/register` (Folder `1. Authentication`). Public registrations automatically receive the `CUSTOMER` role. The script saves the token to `customerToken` and `accessToken`.
2. **AGENT Token:** Log in as an existing agent account via `POST /api/v1/auth/login`, or provision an agent via `POST /api/v1/users` using an Admin token.
3. **ADMIN Token:** Log in with seeded admin credentials via `POST /api/v1/auth/login` and copy the resulting `accessToken` into `adminToken`.

---

## 4. Safe Execution Order & Data Dependencies

To ensure variables (`ticketId`, `commentId`, `userId`, `accessToken`) propagate seamlessly, execute requests in the following sequence:

### Phase 1: Health & System Baseline (Public)
1. `GET /health` — Verify PostgreSQL and Redis are online.
2. `GET /health/live` — Verify process responsiveness.
3. `GET /health/ready` — Verify orchestrator readiness.
4. `GET /docs/openapi.json` — Inspect raw OpenAPI specification.
5. `GET /docs/` — Inspect interactive Swagger UI.

### Phase 2: Authentication & Token Extraction (Public)
6. `POST /api/v1/auth/register` — Creates customer account, populates `{{accessToken}}`, `{{customerToken}}`, and `{{userId}}`.
7. `POST /api/v1/auth/login` — Authenticates user, captures tokens without exhausting IP rate limit.

### Phase 3: Core Ticketing Lifecycle (Customer & Staff)
8. `POST /api/v1/tickets` — Creates new ticket, captures `{{ticketId}}`.
9. `GET /api/v1/tickets` — Lists tickets (verifies customer tenant isolation).
10. `GET /api/v1/tickets/stats` — Queries role-scoped metric dashboard.
11. `GET /api/v1/tickets/:id` — Retrieves ticket by ID using `{{ticketId}}`.
12. `PATCH /api/v1/tickets/:id` — Updates ticket attributes.

### Phase 4: Comments & Internal Notes
13. `POST /api/v1/tickets/:ticketId/comments` — Adds comment to `{{ticketId}}`, captures `{{commentId}}`.
14. `GET /api/v1/tickets/:ticketId/comments` — Lists comments, verifies internal notes are hidden from customers.

### Phase 5: Staff AI Assistant Features (Agent / Admin)
*Switch `accessToken` to `{{agentToken}}` or `{{adminToken}}`.*
15. `POST /api/v1/tickets/:id/ai/suggest-reply` — Tests SSE reply streaming.
16. `POST /api/v1/tickets/:id/ai/categorize` — Tests JSON triage proposal.

### Phase 6: Admin Governance & Auditing (Admin Only)
*Switch `accessToken` to `{{adminToken}}`.*
17. `GET /api/v1/users` — Lists users, verifies `passwordHash` omission.
18. `POST /api/v1/users` — Provisions new user.
19. `GET /api/v1/users/:id` — Queries single user profile.
20. `PATCH /api/v1/users/:id` — Updates user profile/role.
21. `PATCH /api/v1/users/:id/status` — Verifies account status toggle.
22. `GET /api/v1/audit-logs` — Inspects audit trail.

### Phase 7: Destructive & Boundary Verification (Optional / Standalone)
23. `DELETE /api/v1/tickets/:id` — Deletes ticket. (See Section 6 for relational guard rules).

---

## 5. Technical Nuances & Known Limitations

### 5.1 Login Rate Limiting (5 requests per 15 minutes per IP)
* **Behavior:** `POST /api/v1/auth/login` enforces `max: 5` attempts per 15-minute window per IP. Exceeding this returns `429 Too Many Requests`.
* **Testing Rule:** Do **not** place `login` inside a pre-request script or run it on every collection iteration. Authenticate once, store the tokens in the environment, and reuse them.
* **Script Guard:** The collection's pre-request script logs a warning if `accessToken` is already present. The test script handles HTTP 429 cleanly with diagnostic warnings.

### 5.2 Server-Sent Events (SSE) Streaming
* **Endpoint:** `POST /api/v1/tickets/:id/ai/suggest-reply`
* **Limitation in Postman:** Standard Postman HTTP collection runners buffer incoming streamed HTTP responses until the connection terminates. Postman's JavaScript test runner does not process chunks mid-flight.
* **Testing Rule:** The test script does not call `pm.response.json()` (which would crash on raw SSE stream text). Instead, it reads `pm.response.text()`, verifies the presence of `data: ` chunks and the `[DONE]` delimiter, and parses the final JSON completion chunk (`{"done": true, ...}`).

### 5.3 Customer Tenant Isolation: HTTP 404 Anti-Enumeration
* **Behavior:** In `GET /api/v1/tickets/:id`, `PATCH /api/v1/tickets/:id`, and comment routes, when a Customer requests a ticket owned by someone else, SupportDesk returns **`404 Not Found`** instead of `403 Forbidden`.
* **Rationale:** Returning 403 would reveal that a ticket with that UUID exists. 404 prevents resource enumeration and ID harvesting.
* **Testing Rule:** In cross-customer negative tests, assert `pm.response.to.have.status(404)`.

### 5.4 Internal Comments Secrecy
* **Behavior:** Comments with `isInternal: true` are private staff notes.
* **Testing Rule:** In `GET /api/v1/tickets/:ticketId/comments`, the test script asserts that when running with a Customer token, `jsonData.data.filter(c => c.isInternal === true).length === 0`.

### 5.5 Ticket Deletion Relational Integrity
* **Behavior:** `DELETE /api/v1/tickets/:id` fails with `400 Bad Request` (`"Cannot delete ticket with existing comments or attachments"`) if relations exist.
* **Testing Rule:** Do not blindly execute DELETE on tickets with comments. The test script explicitly checks:
  * If HTTP 200: asserts `data.deleted === true`.
  * If HTTP 400: asserts `error.code === "BAD_REQUEST"` and verifies foreign-key guard message.
  * Rejects any other unexpected status code.

---

## 6. Cleanup & Teardown Instructions

1. **Test Accounts:** Users created during `POST /api/v1/auth/register` and `POST /api/v1/users` have `isActive: true`. If needed, an Admin can deactivate them via `PATCH /api/v1/users/:id/status` (`{"isActive": false}`).
2. **Ephemeral Tickets:** If you wish to test a clean HTTP 200 deletion:
   * Create a fresh ticket via `POST /api/v1/tickets`.
   * **Do not** add any comments or attachments to it.
   * Immediately execute `DELETE /api/v1/tickets/:id` against that ticket ID with an `adminToken`.
3. **Resetting Environment:** Click **Reset** in Postman's environment manager to clear runtime tokens (`accessToken`, `ticketId`, `commentId`, `userId`) back to empty strings before running another clean pass.

---

## 7. Master Endpoint & Status Code Reference

| # | Method | Path | Role Requirement | Expected Status | Response Type | Key Script Action |
| :-: | :---: | :--- | :--- | :-: | :--- | :--- |
| 1 | `POST` | `/api/v1/auth/register` | Public | `201 Created` | JSON Envelope | Extracts `accessToken` & `userId` |
| 2 | `POST` | `/api/v1/auth/login` | Public (Rate-limited) | `200 OK` | JSON Envelope | Extracts `accessToken` by role |
| 3 | `GET` | `/api/v1/users` | `ADMIN` only | `200 OK` | JSON Array + Meta | Verifies `passwordHash` omitted |
| 4 | `POST` | `/api/v1/users` | `ADMIN` only | `201 Created` | JSON Envelope | Extracts `userId` |
| 5 | `GET` | `/api/v1/users/:id` | `ADMIN` only | `200 OK` | JSON Envelope | Asserts ID match |
| 6 | `PATCH`| `/api/v1/users/:id` | `ADMIN` only | `200 OK` | JSON Envelope | Asserts updated name/role |
| 7 | `PATCH`| `/api/v1/users/:id/status` | `ADMIN` only | `200 OK` | JSON Envelope | Asserts `isActive` boolean |
| 8 | `GET` | `/api/v1/tickets` | All Roles (Scoped) | `200 OK` | JSON Array + Meta | Verifies pagination & filters |
| 9 | `GET` | `/api/v1/tickets/stats` | All Roles (Custom) | `200 OK` | JSON Envelope | Asserts role-specific counts |
| 10 | `GET` | `/api/v1/tickets/:id` | All Roles (Scoped) | `200 OK` (404 unowned) | JSON Envelope | Verifies ticket relations |
| 11 | `POST` | `/api/v1/tickets` | All Roles | `201 Created` | JSON Envelope | Extracts `ticketId` |
| 12 | `PATCH`| `/api/v1/tickets/:id` | All Roles (Restricted)| `200 OK` | JSON Envelope | Asserts priority update |
| 13 | `DELETE`| `/api/v1/tickets/:id` | `ADMIN` only | `200 OK` / `400 Bad Req`| JSON Envelope | Handles relation guard |
| 14 | `GET` | `/api/v1/tickets/:ticketId/comments` | All Roles (Scoped) | `200 OK` | JSON Array | Verifies internal note redaction |
| 15 | `POST` | `/api/v1/tickets/:ticketId/comments` | All Roles (Restricted)| `201 Created` | JSON Envelope | Extracts `commentId` |
| 16 | `POST` | `/api/v1/tickets/:id/ai/suggest-reply` | Staff (`AGENT`/`ADMIN`) | `200 OK` | `text/event-stream` | Parses SSE chunks & `[DONE]` |
| 17 | `POST` | `/api/v1/tickets/:id/ai/categorize` | Staff (`AGENT`/`ADMIN`) | `200 OK` | JSON Envelope | Verifies category/priority proposal |
| 18 | `GET` | `/api/v1/audit-logs` | `ADMIN` only | `200 OK` | JSON Array + Meta | Verifies audit entry schema |
| 19 | `GET` | `/health` | Public | `200 OK` | JSON Envelope | Asserts PostgreSQL & Redis `up` |
| 20 | `GET` | `/health/live` | Public | `200 OK` | JSON Envelope | Asserts `uptime` > 0 |
| 21 | `GET` | `/health/ready` | Public | `200 OK` | JSON Envelope | Asserts service `ready` |
| 22 | `GET` | `/docs/openapi.json` | Public | `200 OK` | JSON Spec | Asserts `openapi: "3.0.3"` |
| 23 | `GET` | `/docs/` | Public | `200 OK` / `301` | HTML Document | Asserts `swagger-ui` in HTML |
