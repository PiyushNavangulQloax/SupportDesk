# SupportDesk Day 20 — Phase 1: Repository & Day 19 Postman Collection Audit

**Scheduled Date:** 1 December 2026
**Project:** SupportDesk
**Auditor Role:** Senior QA Automation Engineer & Backend Testing Specialist

---

## 1. Repository & Git Context

| Git Inspection Item | Observed Value |
| :--- | :--- |
| **Remote Repository URL** | `https://github.com/PiyushNavangulQloax/SupportDesk.git` |
| **Current Branch** | `feat/day-21-redis-health-logging` |
| **Latest Commit** | `3f126a8` — `feat(api): integrate redis distributed rate limiting, structured logging, and dependency health checks` |
| **Open PR Context** | PR `#24` (`feat/day-21-redis-health-logging`), plus open PRs `#16`, `#17`, `#20`, `#21`, `#22`, `#23` |
| **Working Tree Status** | Contains prior uncommitted feature work (`apps/api/`, `apps/web/`, `docs/qa/`, `supportdesk_messy_express_demo.js`) |

---

## 2. Discovered Postman Artifacts

| File Path | Origin | Scope | Decision |
| :--- | :--- | :--- | :--- |
| [`docs/qa/postman/SupportDesk-API-Collection.json`](postman/SupportDesk-API-Collection.json) | Day 19 | 23 endpoints across 7 folders (Auth, Users, Tickets, Comments, AI Assistant, Audit Logs, Health & Docs) | **REUSE & UPGRADE** (Canonical collection) |
| [`docs/qa/postman/SupportDesk-Local-Environment.json`](postman/SupportDesk-Local-Environment.json) | Day 19 | 9 environment variables (`baseUrl=http://localhost:3000`, tokens, dynamic IDs) | **REUSE & SANITIZE/EXTEND** |
| [`postman/SupportDesk-API.postman_collection.json`](../../postman/SupportDesk-API.postman_collection.json) | Day 11 | Legacy collection (28 requests, pre-Users/AI/Audit/Health, `localhost:5001`) | Preserve untouched (legacy reference) |
| [`postman/SupportDesk-Local.postman_environment.json`](../../postman/SupportDesk-Local.postman_environment.json) | Day 11 | Legacy environment (`baseUrl=http://localhost:5001`) | Preserve untouched (legacy reference) |

**Replacement Decision:** Do **not** replace `docs/qa/postman/SupportDesk-API-Collection.json`. The Day 19 collection already follows Postman v2.1.0 schema, covers all 23 registered Express routes verified against `apps/api/src/routes/`, and has working base request chaining. Upgrading it in-place avoids duplicate/parallel testing setups while addressing automation gaps.

---

## 3. Backend Contract Verification Summary

Verified against `apps/api/src/routes/index.ts`, `auth.routes.ts`, `users.routes.ts`, `tickets.routes.ts`, `comments.routes.ts`, controllers, Zod schemas, and services:

- **Response Envelope (`apps/api/src/utils/response.ts`)**: All JSON endpoints return `{ data, error, meta }`. Error responses return `{ data: null, error: { code, message, details? }, meta }`.
- **Auth (`POST /api/v1/auth/register`, `POST /api/v1/auth/login`)**: Returns `{ data: { user, accessToken }, error: null, meta: {} }`. `loginRateLimiter` runs before Zod validation (max 5 attempts per 15 min per IP).
- **Users (`/api/v1/users`)**: Strictly `ADMIN`-only (`authenticate` + `authorize(UserRole.ADMIN)`). `GET /` returns `data: UserRecord[]` and `meta: { page, limit, total, totalPages }`. `POST /` returns `201`. `userIdParamSchema` strictly requires RFC 4122 UUID (`z.string().uuid()`), rejecting deterministic seed IDs like `00000001-...` (known defect BUG-19-05).
- **Tickets (`/api/v1/tickets`)**: Protected by `authenticate`. `GET /` returns `data: TicketRecord[]` and `meta: { pagination: { page, limit, total, totalPages } }`. Customers are scoped to `createdById === user.id`, cannot set `assigneeId` on create (`403`), cannot set `status`/`assigneeId` on update (`403`), and receive `404` on unowned tickets. `DELETE /:id` is `ADMIN`-only and rejects deletion with `400` if comments or attachments exist.
- **Comments (`/api/v1/tickets/:ticketId/comments`)**: `GET /` and `POST /` only (no `DELETE` endpoint exists). Customers cannot create (`403`) or see (`isInternal: false` filtered) internal staff notes. Cross-customer access returns `404`.

---

## 4. Day 19 Collection Audit Table

| Component | Existing | Verified | Required Changes |
| :--- | :--- | :--- | :--- |
| **Authentication** | 2 positive requests (`Register Customer Account`, `Login User`) with token extraction and rate-limit fallback check. | Verified endpoints, payloads, and `{ data: { user, accessToken } }` envelope against `auth.controller.ts` & `auth.service.ts`. | 1. Standardize response time assertion to `< 2000ms` (currently `3000ms` on register).<br>2. Add `pm.response.to.be.json` and non-empty string assertions for `accessToken` (`length > 0`).<br>3. Parameterize password via `{{testPassword}}` (never hardcoded in env export; generated dynamically on register).<br>4. Add optional/chaining Admin & Agent login support (staying `<= 4` `/login` calls per run) and negative test requests (missing fields `400`, invalid credentials `401`, unauthenticated protected request `401`). |
| **Users** | 5 positive requests (`List`, `Create`, `Get by ID`, `Update Profile`, `Update Status`) using `{{adminToken}}` and `{{userId}}`. | Verified all 5 routes, `ADMIN`-only RBAC, `{ page, limit, total, totalPages }` pagination meta on `GET /`, and `UserRecord` properties against `users.controller.ts`. | 1. Add `pm.response.to.be.json` and `< 2000ms` response time assertions to all 5 requests.<br>2. Validate `id`, `name`, `email`, `role`, `isActive`, `createdAt` types and UUID format.<br>3. Assert `GET /users/:id` returns matching `{{userId}}` and `Update User Profile` preserves target ID.<br>4. Add negative tests: non-admin RBAC (`403`), invalid user UUID (`400`), missing required fields (`400`). |
| **Tickets** | 6 positive requests (`Create`, `Get by ID`, `Update`, `List`, `Stats`, `Delete`) with `{{ticketId}}` chaining and pre-request disposable `targetDeleteId` for `DELETE`. | Verified all 6 routes, `meta.pagination` shape on `GET /`, role-scoped `stats`, `P1-P4` priorities, `OPEN..CLOSED` statuses, and `ADMIN`-only `DELETE` + relation guard (`400`). | 1. Add `pm.response.to.be.json` and `< 2000ms` response time assertions across all 6 requests.<br>2. Verify UUID validity, status/priority enum membership, and `createdById === {{userId}}` where applicable.<br>3. Add explicit verification step confirming updated ticket fields persist on retrieval.<br>4. Add negative tests: missing required fields (`400`), invalid priority/title (`400`), unauthorized customer status/assignee update (`403`), invalid ticket ID (`400`). |
| **Comments** | 2 positive requests (`Create Comment`, `List Comments`) with `{{ticketId}}`, `{{commentId}}` capture, and customer internal-note leak check. | Verified both routes, `201`/`200` status codes, `CommentRecord` fields (`id`, `ticketId`, `authorId`, `body`, `isInternal`, `author`), and absence of `DELETE` comment endpoint. | 1. Add `pm.response.to.be.json` and `< 2000ms` response time assertions.<br>2. Verify created `{{commentId}}` appears in `List Comments` response and matches `{{ticketId}}` and `body`.<br>3. Validate property types (`boolean`, `string`) and `author` sub-object fields.<br>4. Add negative tests: customer posting internal comment (`403`), empty comment body (`400`), invalid ticket UUID (`400`). |
| **Environment** | `SupportDesk-Local-Environment.json` with 9 camelCase variables (`baseUrl`, `accessToken`, `adminToken`, `agentToken`, `customerToken`, `userId`, `ticketId`, `commentId`, `testEmail`). | Verified variable naming conventions (`camelCase` consistent across Day 11 & Day 19) and absence of hardcoded tokens/secrets. | 1. Keep established camelCase variable names (`baseUrl`, `accessToken`, `ticketId`, `userId`, `commentId`) and document mapping clearly.<br>2. Add sanitized empty placeholders (`type: "secret"`) for `testPassword`, `adminEmail`, `adminPassword`, `agentEmail`, `agentPassword` so credentials are never hardcoded in collection bodies or exported files.<br>3. Reset `testEmail` to placeholder/empty in the sanitized exported JSON. |

*Additional existing folders verified*: **5. AI Assistant** (2 requests), **6. Audit Logs** (1 request), and **7. Health & Documentation** (5 requests) match backend routes and will have JSON/response-time assertions harmonized where appropriate (noting SSE `text/event-stream` and Swagger `text/html` content types).
