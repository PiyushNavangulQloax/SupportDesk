# SupportDesk — Day 20: Automated API Testing & Week 4 Review

**Scheduled Date:** 1 December 2026
**Project:** SupportDesk Monorepo
**Week:** 4 — Software Testing, QA and Automation
**Branch:** `feat/day-21-redis-health-logging`
**Newman Suite Status:** **39 Executed Requests, 125/125 Assertions Passed (0 Failures, 0 Skipped)**

---

## 1. Objective

Convert the Day 19 manual Postman API collection ([`docs/qa/postman/SupportDesk-API-Collection.json`](../qa/postman/SupportDesk-API-Collection.json)) into a deterministic, automated API regression suite using Postman JavaScript test scripts, sanitized environment variables, end-to-end request chaining, Newman CLI execution, and HTML Extra Reporter artifacts — while verifying all behavior against the actual SupportDesk Express backend (`apps/api`).

---

## 2. Testing Tools

| Tool / Package | Version / Location | Purpose |
| :--- | :--- | :--- |
| **Postman Collection v2.1.0** | `docs/qa/postman/SupportDesk-API-Collection.json` | Defines all 38 requests across 7 functional folders with pre-request and test scripts |
| **Postman Environment JSON** | `docs/qa/postman/SupportDesk-Local-Environment.json` | Holds configurable runtime variables without hardcoded credentials or tokens |
| **Newman CLI** | `newman@6.2.3` (global CLI) | Headless CLI collection runner executing requests and JS assertions sequentially |
| **Newman HTML Extra Reporter** | `newman-reporter-htmlextra` (global plugin) | Generates sanitized, inspectable HTML dashboards (`reports/day-20/newman-report.html`) |
| **Backend Runtime** | `apps/api` (Express 5 + Prisma + PostgreSQL 16 + Redis 7.2) | Target REST API under test on `http://localhost:3000` |

*Note on dependency placement*: Because the monorepo root has no `package.json`, `newman` and `newman-reporter-htmlextra` were installed globally (`npm install -g newman newman-reporter-htmlextra`) rather than modifying `apps/api/package.json` or `apps/api/package-lock.json`.

---

## 3. Collection Structure

The existing Day 19 collection was audited (see [`docs/qa/day-20-collection-audit.md`](../qa/day-20-collection-audit.md)) and upgraded in-place rather than replaced:

| Folder | Requests | Scope Covered |
| :--- | :---: | :--- |
| `1. Authentication` | 7 | Customer registration, Customer/Admin/Agent logins, missing required field (`400`), invalid credentials (`401`), unauthenticated access (`401`) |
| `2. Users` | 8 | Admin user list (`200`), create (`201`), get by ID (`200`), update profile (`200`), deactivate status (`200`), Customer RBAC block (`403`), invalid UUID (`400`), missing fields (`400`) |
| `3. Tickets` | 10 | Create ticket (`201`), get by ID (`200`), update priority (`200`), persistence check (`200`), tenant-isolated list (`200`), customer stats (`200`), invalid payload (`400`), Customer status change forbidden (`403`), invalid UUID (`400`), Admin disposable delete cleanup (`200`) |
| `4. Comments` | 5 | Create public comment (`201`), list comments + internal secrecy check (`200`), Customer internal note forbidden (`403`), empty body (`400`), invalid ticket UUID (`400`) |
| `5. AI Assistant` | 2 | Staff SSE suggest-reply stream (`200` `text/event-stream`), staff auto-categorize & priority JSON (`200`) |
| `6. Audit Logs` | 1 | Admin audit log pagination & actor details (`200`) |
| `7. Health & Documentation` | 5 | `GET /health` (`200`), `/health/live` (`200`), `/health/ready` (`200`), `/docs/openapi.json` (`200`), `/docs/` (`200`) |
| **Total** | **38** | **All 23 backend endpoints + 14 negative/persistence scenarios (+1 pre-request disposable ticket creation = 39 HTTP requests executed)** |

---

## 4. Assertion Strategy

Across the 38 requests, **125 meaningful `pm.test()` assertions** were implemented across five categories:

1. **HTTP Status Validation**: Verifies exact status codes per controller contract (`200`, `201`, `400`, `401`, `403`). Health checks strictly require `200 OK` (never treating `503` as healthy).
2. **Response Time**: Enforces `< 2000ms` across all standard REST endpoints (and `< 10000ms` for external Gemini AI calls in Folder 5).
3. **Response Body & Schema Validation**: Asserts `pm.response.to.be.json`, validates the standard `{ data, error, meta }` envelope from `apps/api/src/utils/response.ts`, validates UUID formats with `UUID_REGEX`, enforces `TicketStatus` (`OPEN`, `IN_PROGRESS`, `WAITING_ON_CUSTOMER`, `RESOLVED`, `CLOSED`) and `TicketPriority` (`P1`–`P4`) enums, verifies `UserRecord` omits `passwordHash`, and verifies `CommentRecord` types (`isInternal` boolean, `author` object).
4. **Authentication & RBAC Validation**: Confirms `accessToken` is a non-empty string (`length > 0`), verifies unauthenticated calls return `401 UNAUTHORIZED`, and confirms role boundaries return `403 FORBIDDEN`.
5. **Negative Testing**: Tests missing required fields, malformed UUID params, invalid priority enums, blank comment bodies, invalid credentials (`401`), and forbidden Customer privilege escalations (`403`).

---

## 5. Authentication Handling

- **Dynamic Customer Registration**: `Register Customer Account` runs a pre-request script generating unique `testEmail` and `testPassword` values (`Date.now()`) at runtime so every execution registers a clean `CUSTOMER` without static credentials.
- **Role Session Extraction**: `Login User (Customer)`, `Login Admin`, and `Login Agent` parse `jsonData.data.accessToken`, assert it is a non-empty string, and store `accessToken`, `customerToken`, `adminToken`, `agentToken`, `customerUserId`, and `userId` in the Postman environment.
- **Rate-Limit Budget**: `POST /api/v1/auth/login` uses `loginRateLimiter` (`apps/api/src/middleware/rateLimiter.ts`, max **5 attempts per 15 minutes per IP** before Zod validation). The collection executes exactly **4** `/login` requests per full run (Customer, Admin, Agent, Negative 401), remaining strictly under the 5-request ceiling for a clean single run.

---

## 6. Environment Variables

Defined in [`docs/qa/postman/SupportDesk-Local-Environment.json`](../qa/postman/SupportDesk-Local-Environment.json) following the established camelCase naming convention:

| Variable | Type | Purpose | Committed Value |
| :--- | :--- | :--- | :--- |
| `baseUrl` | `default` | Target API base URL | `http://localhost:3000` |
| `accessToken` | `secret` | Active Bearer token | `""` (populated at runtime) |
| `customerToken` | `secret` | Customer JWT token | `""` (populated at runtime) |
| `adminToken` | `secret` | Admin JWT token | `""` (populated at runtime) |
| `agentToken` | `secret` | Agent JWT token | `""` (populated at runtime) |
| `userId` | `default` | Captured user UUID | `""` (populated at runtime) |
| `customerUserId` | `default` | Registered customer UUID | `""` (populated at runtime) |
| `ticketId` | `default` | Chained ticket UUID | `""` (populated at runtime) |
| `commentId` | `default` | Chained comment UUID | `""` (populated at runtime) |
| `testEmail` / `testPassword` | `default` / `secret` | Dynamic customer registration creds | `""` (generated in pre-request) |
| `adminEmail` / `adminPassword` | `default` / `secret` | Runtime Admin login creds | `""` (passed via `--env-var` or Current Value) |
| `agentEmail` / `agentPassword` | `default` / `secret` | Runtime Agent login creds | `""` (passed via `--env-var` or Current Value) |

Zero passwords, JWT secrets, or real tokens are stored in Git.

---

## 7. Request Chaining

Implemented end-to-end automated chaining across Folders 1–4:

```mermaid
flowchart LR
    R1["1. Register & Login Customer"] -->|"sets customerToken, customerUserId"| U1["2. Admin Create & Get User (:id)"]
    U1 -->|"sets userId, verifies GET/PATCH"| T1["3. Create Support Ticket"]
    T1 -->|"sets ticketId"| T2["4. Get Ticket by ID ({{ticketId}})"]
    T2 --> T3["5. Update Ticket (P2 -> P1)"]
    T3 --> T4["6. Re-fetch & Verify Persistence"]
    T4 --> C1["7. Create Comment ({{ticketId}})"]
    C1 -->|"sets commentId"| C2["8. List Comments & Verify {{commentId}}"]
```

### Cleanup Investigation & Limitation
1. **Tickets (`DELETE /api/v1/tickets/:id`)**: Exists and is `ADMIN`-only (`tickets.routes.ts`). However, `tickets.service.ts` enforces a relational integrity guard rejecting deletion with `400 Bad Request` (`"Cannot delete ticket with existing comments or attachments"`) once comments exist. Therefore, the chained `{{ticketId}}` (which receives comments in Folder 4) cannot be deleted after Folder 4. Instead, `Delete Ticket (Admin Cleanup on Disposable Ticket)` uses a pre-request script to create an unencumbered disposable ticket (`targetDeleteId`) and deletes it cleanly (`200 OK`, `deleted: true`).
2. **Comments (`comments.routes.ts`)**: Exposes only `GET /` and `POST /` — **no `DELETE` comment endpoint exists** in the backend. No delete endpoint was invented; test comments persist in the local dev database.

---

## 8. Collection Runner Execution

- **Status:** **PASSED — Manual Postman Desktop GUI execution completed** (see **Section 17**: `SupportDesk REST API`, 1 iteration, 28 requests, **52/52** assertions passed, 0 failed, 0 errors, 0 skipped, `1.87s`; screenshot file `reports/day-20/postman-desktop-runner-success.png` is pending manual save in the repository).
- **Newman CLI Parity (`docs/qa/postman/SupportDesk-API-Collection.json`):** Executed all 38 requests (+1 pre-request disposable ticket = 39 HTTP calls) and all 125 assertions via Newman CLI v6.2.3 (`0` failures).

---

## 9. Newman Execution

Executed cleanly against the running local API (`http://localhost:3000` backed by Docker PostgreSQL 16 and Redis 7.2) with runtime credentials injected via `--env-var`:

```bash
newman run docs/qa/postman/SupportDesk-API-Collection.json \
  -e docs/qa/postman/SupportDesk-Local-Environment.json \
  --env-var "adminEmail=<ADMIN_EMAIL>" \
  --env-var "adminPassword=<ADMIN_PASSWORD>" \
  --env-var "agentEmail=<AGENT_EMAIL>" \
  --env-var "agentPassword=<AGENT_PASSWORD>" \
  --color off \
  -r cli,htmlextra \
  --reporter-htmlextra-export reports/day-20/newman-report.html \
  --reporter-htmlextra-skipSensitiveData \
  --reporter-htmlextra-title "SupportDesk API Automated Test Report - Day 20" \
  --reporter-htmlextra-browserTitle "SupportDesk Day 20 Newman Report"
```

*(Note: `--reporter-htmlextra-skipSensitiveData` strips all request/response headers and bodies from the exported HTML file so zero Bearer JWTs, passwords, or customer PII appear in reports.)*

---

## 10. HTML Report Location

- **HTML Extra Report:** [`reports/day-20/newman-report.html`](../../reports/day-20/newman-report.html) (431,284 bytes, inspected: `0` failed tests, `0` skipped tests, `125` passed assertions, `0` leaked JWTs or passwords)
- **CLI Output Log:** [`reports/day-20/newman-cli-output.txt`](../../reports/day-20/newman-cli-output.txt) (12,630 bytes, `0` leaked JWTs or passwords)

---

## 11. Test Execution Summary

| Metric | Result |
| :--- | :--- |
| **Total requests** | 39 executed (38 collection items + 1 pre-request disposable ticket creation) |
| **Total assertions** | 125 |
| **Passed assertions** | 125 (100%) |
| **Failed assertions** | 0 |
| **Skipped requests** | 0 |
| **Collection Runner status** | PASSED (`SupportDesk REST API`: 1 iteration, 28 requests, 52/52 assertions passed, 0 failed, 0 errors, 0 skipped, 1.87s — see Section 17) |
| **Newman status** | PASSED (`newman 6.2.3`, exit code `0`, 4s total duration, 92ms avg response time) |
| **HTML report generated** | YES (`reports/day-20/newman-report.html`, secret-sanitized) |

---

## 12. Failures and Investigation

### Day 20 Newman Final Run Failures
- **0 assertion failures** in the final Day 20 Newman validation run after upgrading scripts and executing against a clean server rate-limit window.

### Prior / Audit Findings & Classifications
1. **Health Probe `pm.test.fail()` Defect (Test Assertion Bug — Fixed in Day 20)**: Day 19 health scripts called `pm.test.fail(...)` on HTTP 503, which is not a valid Postman sandbox function (only `pm.expect.fail(...)` inside `pm.test(...)` is valid). Replaced with strict `pm.response.to.have.status(200)`.
2. **Collection Order & Duplicate User Email (Test Data Dependency — Fixed in Day 19/20)**: `Delete Ticket` previously ran before `Comments` using `{{ticketId}}`, causing downstream `404`s; `Create User` used a static email causing `409 Conflict` on re-runs. Resolved via dynamic timestamped pre-request variables (`newAgentEmail`, `targetDeleteId`).
3. **Deterministic Seed UUID Rejection on `/api/v1/users/:id` (Genuine API Defect — BUG-19-05)**: `apps/api/src/schemas/user.schema.ts` uses `z.string().uuid()`, rejecting deterministic seed UUIDs like `00000001-0000-0000-0000-000000000008` with `400 VALIDATION_ERROR`, whereas `ticket.schema.ts` uses `UUID_REGEX`. Because of this genuine API defect, `Get User by ID` in Folder 2 chains from a newly created v4-UUID user (`Create User`) rather than the seeded Admin's deterministic ID.
4. **Repeated Runs Triggering Login Rate Limiter (Infrastructure / Security Policy)**: Running the suite twice within 15 minutes against the same server process triggers HTTP `429 TOO_MANY_REQUESTS` on login attempt #6 (expected enforcement of `loginRateLimiter`). Restarting the local dev server resets the development in-memory rate-limit window between test iterations.

---

## 13. Known Limitations

1. **Desktop Postman Collection Runner**: Not executable directly from a headless CLI session; manual GUI run has been completed (Section 17), while saving `reports/day-20/postman-desktop-runner-success.png` inside the repository remains pending.
2. **Comment Cleanup**: No `DELETE /api/v1/tickets/:ticketId/comments/:commentId` endpoint exists, and tickets with comments cannot be deleted (`400 Bad Request` relation guard).
3. **Login Rate Limiting Across Rapid Re-Runs**: Maximum 5 `/api/v1/auth/login` calls per 15 minutes per IP; running the 4-login suite twice consecutively within 15 minutes triggers HTTP 429 on run 2.
4. **No `/api/v1/auth/me` Endpoint**: SupportDesk exposes user lookup only via `GET /api/v1/users/:id` (`ADMIN`-only), and `user.schema.ts` rejects deterministic seeded UUIDs.

---

## 14. Learning Outcomes

- Transitioned from ad-hoc manual endpoint checks to a repeatable, assertion-driven automated Postman/Newman regression suite covering positive, negative, RBAC, latency, and schema contracts.
- Implemented secure credential hygiene using runtime `--env-var` injection, dynamic pre-request data generation, and `--reporter-htmlextra-skipSensitiveData`.
- Distinguished test script/data-dependency issues (`409` duplicate email, `pm.test.fail`, execution order) from genuine backend defects (`BUG-19-05` UUID validation inconsistency) and intentional security controls (`429` login rate limiting, `404` anti-enumeration).

---

## 15. Week 4 Review Questions (Applied to SupportDesk)

1. **What is manual API testing?**
   Sending individual HTTP requests by hand (e.g., clicking Send in Postman or running `curl`) and visually inspecting the status code, headers, and JSON body against expectations, as performed during Day 19 discovery.
2. **What is automated API testing?**
   Executing a predefined suite of API requests programmatically with JavaScript assertions (`pm.test()`) and CLI runners (Newman, Jest/Supertest) that automatically verify status codes, response times, schemas, and workflows without manual inspection.
3. **What is the difference between manual and automated API testing?**
   Manual testing excels at exploratory auditing and discovering undocumented edge cases (such as finding `GET /api/v1/tickets/stats` missing from Swagger), whereas automated testing excels at fast, repeatable regression verification across every build/PR (`125` assertions in `4s`).
4. **What is a Postman assertion?**
   A pass/fail check inside `pm.test("description", fn)` using ChaiBDD `pm.expect(...)` or `pm.response.to...` (for example, asserting `pm.expect(t.status).to.eql("OPEN")` or `pm.response.responseTime < 2000`).
5. **What is a pre-request script?**
   A JavaScript hook executed *before* an HTTP request is sent. In SupportDesk, pre-request scripts generate unique dynamic emails/passwords (`testEmail`, `testPassword`, `newAgentEmail`) and create a disposable ticket (`targetDeleteId`) via `pm.sendRequest()` before `DELETE /api/v1/tickets/:id`.
6. **What is a Postman test script?**
   A JavaScript hook executed *after* the HTTP response arrives that runs `pm.test()` assertions and updates environment variables (such as extracting `accessToken`, `userId`, `ticketId`, and `commentId` from `pm.response.json().data`).
7. **What are environment variables?**
   Key-value placeholders (`{{baseUrl}}`, `{{customerToken}}`, `{{ticketId}}`) stored outside the collection so the same collection runs against local (`localhost:3000`), staging, or CI servers without editing request definitions or committing secrets.
8. **How does request chaining work?**
   Extracting a dynamic value from one response via `pm.environment.set(...)` (e.g., saving `data.id` as `ticketId` on `POST /api/v1/tickets`) and referencing `{{ticketId}}` in subsequent requests (`GET`, `PATCH`, `POST .../comments`, `GET .../comments`).
9. **What is Newman?**
   Postman's official open-source Node.js command-line collection runner (`newman run ...`) that executes exported Postman collections and environments in terminals and CI/CD pipelines.
10. **What is the difference between Collection Runner and Newman?**
    Collection Runner is the interactive GUI runner built into the Postman Desktop app, while Newman is a headless CLI tool built on the same Postman runtime designed for terminal execution, automation scripts, and CI pipelines like GitHub Actions.
11. **What is HTML Extra Reporter?**
    A community Newman reporter (`newman-reporter-htmlextra`) that produces an interactive, searchable HTML summary dashboard (`reports/day-20/newman-report.html`) with pass/fail charts, timings, folder breakdowns, and `--reporter-htmlextra-skipSensitiveData` redaction support.
12. **How do you identify an API defect?**
    Compare actual live HTTP behavior against the documented contract, Zod schemas, controller/service code, and security requirements — for example, observing `GET /api/v1/users/00000001-0000-0000-0000-000000000008` failing with `400 VALIDATION_ERROR` because `user.schema.ts` uses `z.string().uuid()` instead of `UUID_REGEX`.
13. **How do you distinguish an API defect from a test-script failure?**
    Inspect the raw request/response and backend source code: if the backend returns the right payload (`409 Conflict` because a test reused a hardcoded email, or `404` because an earlier `DELETE` removed `{{ticketId}}`), it is a **test-script/data dependency** issue; if the backend violates its own business or schema contract, it is an **API defect**.
14. **Why should credentials never be committed?**
    Committed tokens, passwords, or `.env` secrets remain permanently in Git history, exposing databases, JWT signing keys (`JWT_SECRET`), Gemini API keys, and admin/staff accounts to anyone with repository read access.
15. **What is regression testing?**
    Re-running previously passing automated tests (such as SupportDesk's 38-request Newman suite plus `npm --prefix apps/api run test`) after code changes or bug fixes to ensure existing functionality (auth, RBAC, tenant isolation, ticket CRUD, comments, health checks) did not break.

---

## 16. Postman Desktop Runner Failure Diagnosis & Remediation (`SupportDesk REST API`)

Following the Day 20 Postman Desktop execution of [`postman/SupportDesk-API.postman_collection.json`](../../postman/SupportDesk-API.postman_collection.json) (`SupportDesk REST API`, 28 requests / 50 assertions) against `SupportDesk - Local Environment` (`http://localhost:5001`), the run originally reported **43 passed, 7 failed, 3 script errors**.

### 16.1 Exact Root Causes Identified
1. **`Health Check` Schema Drift (1 assertion failure):** Expected flat `json.status` / `json.timestamp`, whereas `GET /health` returns `{ data: { status: "ok", timestamp, ... }, error: null, meta: {} }`.
2. **`401 Unauthorized (No Token)` Envelope Mismatch (1 assertion failure):** Expected `json.success === false`, whereas SupportDesk's `errorResponse()` helper returns `{ data: null, error: { code: "UNAUTHORIZED", message }, meta: {} }`.
3. **Login Rate Limiter Saturation Across Repeated Runs (4 assertion failures):** `POST /api/v1/auth/login` limits localhost `127.0.0.1` to 5 requests per 15 minutes. Running 4 logins (`Jane`, `Bob`, `Priya`, `Sofia`) twice within 15 minutes caused `Login Customer B (Bob)`, `Login Agent (Priya)`, and `Login Admin (Sofia)` to receive HTTP `429 TOO_MANY_REQUESTS`.
4. **Unsafe JSON Property Access (3 `TypeError`s + 1 cascade assertion failure):** Auth scripts accessed `json.data.accessToken` and `json.data.user.role` unconditionally before checking `pm.response.code === 200` and object existence, throwing `Cannot read properties of null` on `429` responses.

### 16.2 Fixes Implemented
- **Controlled Non-Production Test Rate-Limit Config ([`apps/api/src/config/env.ts`](../../apps/api/src/config/env.ts), [`apps/api/src/middleware/rateLimiter.ts`](../../apps/api/src/middleware/rateLimiter.ts)):** Added optional `AUTH_RATE_LIMIT_MAX` (default `5`), strictly locked to `5` when `NODE_ENV === "production"` (`env.NODE_ENV === "production" ? 5 : env.AUTH_RATE_LIMIT_MAX`). Local test runs can launch with `AUTH_RATE_LIMIT_MAX=50` without weakening production security or changing default unit-test behavior.
- **Collection Scripts & Null-Safety ([`postman/SupportDesk-API.postman_collection.json`](../../postman/SupportDesk-API.postman_collection.json)):**
  - Updated `Health Check` (`json.data.status`, `json.data.timestamp`, `json.error === null`) and `401 Unauthorized (No Token)` (`json.data === null`, `json.error.code === "UNAUTHORIZED"`).
  - Added pre-request stale-token purging (`pm.environment.unset(...)`) before logins and JWT expiry checks on session start so stale tokens are never reused.
  - Wrapped `pm.response.json()` in `try/catch` and validated `pm.response.code` + `json.data` / `json.data.user` before property reads across all 28 requests, saving tokens only on valid `200`/`201` responses.

### 16.3 Verified Test Evidence (Post-Fix)
- **Backend Typecheck (`npm --prefix apps/api run typecheck`):** Passed (`0` errors).
- **Backend Node Security & Unit Suites (`npm --prefix apps/api run test:node`):** `128` passed, `0` failed (including `perimeter-security.test.ts` rate limiter checks).
- **Backend Jest Health & Integration Suites (`NODE_ENV=test npm --prefix apps/api run test:jest -- tests/health.logging.spec.ts tests/integration.spec.ts`):** `38` passed, `0` failed.
- **Newman Single-Iteration Run (`postman/SupportDesk-API.postman_collection.json` against `AUTH_RATE_LIMIT_MAX=50` on port `5001`):** `28` requests, `52` assertions, **`52` passed, `0` failed, `0` script errors, `0` skipped (`1496ms`, `43ms` avg)**.
- **Newman Multi-Iteration Run (`--iteration-count 2`):** `56` requests (8 consecutive logins), **`104/104` assertions passed, `0` failed, `0` errors (`2.9s`)**.
- **Sanitized Reports:** [`reports/day-20/newman-rest-api-cli.txt`](../../reports/day-20/newman-rest-api-cli.txt) and [`reports/day-20/newman-rest-api-report.html`](../../reports/day-20/newman-rest-api-report.html) (`0` leaked JWTs or passwords).

### 16.4 Remaining Limitations
- **Postman Desktop Screenshot File Placement:** Interactive Postman Desktop GUI Collection Runner verification has been completed (see Section 17: 28 requests, **52/52** assertions passed, `1.87s`). Saving the manually captured screenshot to `reports/day-20/postman-desktop-runner-success.png` remains pending, and running multiple consecutive iterations within 15 minutes requires launching the non-production backend with `AUTH_RATE_LIMIT_MAX=50 npm --prefix apps/api run dev`.

---

## 17. Postman Desktop Collection Runner — Final Sign-off

- **Status:** **PASSED — COMPLETED** (Postman Collection Runner acceptance criterion completed)
- **Execution Date & Time:** 2026-12-01 13:13 IST
- **Backend Target Status:** Verified running at `http://localhost:5001` (`PID 12058`, `AUTH_RATE_LIMIT_MAX=50`, `GET /health` returned `200 OK` with `database: up`, `redis: up`)
- **Collection Name:** `SupportDesk REST API` ([`postman/SupportDesk-API.postman_collection.json`](../../postman/SupportDesk-API.postman_collection.json))
- **Environment Name:** `SupportDesk - Local Environment` ([`postman/SupportDesk-Local.postman_environment.json`](../../postman/SupportDesk-Local.postman_environment.json), `baseUrl=http://localhost:5001`)
- **Iterations:** `1`
- **Number of Requests:** `28`
- **Total Assertions:** `52`
- **Passed:** `52` (`100%`)
- **Failed:** `0`
- **Errors:** `0`
- **Skipped:** `0`
- **Duration:** `1.87 seconds`
- **Screenshot Evidence Path:** `reports/day-20/postman-desktop-runner-success.png` *(pending manual file placement in repository — user-verified screenshot exists locally outside repo path and must be saved to `reports/day-20/postman-desktop-runner-success.png` manually)*
- **Remaining Limitations:**
  - `reports/day-20/postman-desktop-runner-success.png` is not yet stored on disk inside the repository; once saved manually, no further Desktop Runner action is required.
  - Consecutive Desktop Collection Runner executions within 15 minutes require launching the non-production backend with `AUTH_RATE_LIMIT_MAX=50` (production remains strictly locked at `5`).
