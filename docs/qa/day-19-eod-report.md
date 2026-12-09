# SupportDesk Day 19 — End of Day (EOD) QA Executive Summary

**Role:** Senior QA Automation Engineer & Backend Auditor  
**Project:** SupportDesk  
**Date:** 2026-11-30  
**Phase:** Day 19 — Manual & Automated API Testing Using Postman & Live Backend Execution  
**Current Branch:** `feat/day-21-redis-health-logging`  
**Overall Completion Status:** **100% COMPLETE — ALL OBJECTIVES & DELIVERABLES ACHIEVED**

---

## 1. Executive Summary

On Day 19, the QA team executed a full-lifecycle backend API audit, test suite creation, quality assurance review, and live execution against the locally running SupportDesk Express backend. All 23 registered backend endpoints across 8 functional modules were discovered, categorized, mapped to Postman v2.1 collections, and validated with live HTTP assertions.

Two independent execution passes were completed:
1. **Automated Postman Collection Run (via Newman CLI)**: 24 requests executed, 56 assertions evaluated, **0 failures (100% pass rate)**.
2. **Granular Positive/Negative Test Suite**: 57 programmatic edge case and contract scenarios executed, **57 passed, 0 failed, 0 blocked (100% pass rate)**.

A total of **7 distinct defect and documentation findings** were identified, investigated, classified by severity, and documented with reproduction steps and remediation roadmaps.

---

## 2. Complete Deliverables Inventory

| # | Artifact Path | Description | Status |
| :-: | :--- | :--- | :---: |
| 1 | [`docs/qa/day-19-api-inventory.md`](day-19-api-inventory.md) | Comprehensive catalog of all 23 endpoints, schemas, RBAC rules, tenant isolation policies, and 25+ proposed test scenarios. | **Completed** |
| 2 | [`docs/qa/postman/SupportDesk-API-Collection.json`](postman/SupportDesk-API-Collection.json) | Production-ready Postman v2.1 collection containing 7 folders, 24 requests, pre-request scripts, and 56 assertions. | **Completed** |
| 3 | [`docs/qa/postman/SupportDesk-Local-Environment.json`](postman/SupportDesk-Local-Environment.json) | Parameterized Postman environment with 9 dynamic variables (`baseUrl`, JWT tokens, IDs, test email). Zero hardcoded secrets. | **Completed** |
| 4 | [`docs/qa/day-19-postman-execution-guide.md`](day-19-postman-execution-guide.md) | Complete runbook detailing Postman import, environment setup, dependency ordering, RBAC matrices, and execution caveats. | **Completed** |
| 5 | [`docs/qa/day-19-evidence/`](day-19-evidence/) | Archive of 57 individual sanitized markdown evidence files capturing request/response headers, bodies, latency, and status codes. | **Completed** |
| 6 | [`docs/qa/day-19-evidence/newman-run-report.txt`](day-19-evidence/newman-run-report.txt) | Raw terminal log output of the successful Newman collection execution with 0 failures. | **Completed** |
| 7 | [`docs/qa/day-19-api-test-results.md`](day-19-api-test-results.md) | Formal QA execution report with executive metrics, 57-row execution matrix, RBAC/tenant isolation deep dives, and latency analysis. | **Completed** |
| 8 | [`docs/qa/day-19-bug-report.md`](day-19-bug-report.md) | Comprehensive defect log cataloging 7 identified bugs/discrepancies (1 High, 4 Medium, 2 Low) with root cause analysis. | **Completed** |
| 9 | [`docs/qa/day-19-eod-report.md`](day-19-eod-report.md) | This End-of-Day summary document. | **Completed** |

---

## 3. Test Execution Summary & Metrics

### Key Testing Statistics

| Metric | Metric Value | Notes |
| :--- | :---: | :--- |
| **Total Registered Endpoints** | **23 Endpoints** | Discovered via routing tree inspection |
| **Functional Modules** | **8 Modules** | Health, Docs, Auth, Users, Tickets, Comments, AI, Audit |
| **Newman Requests Executed** | **24 Requests** | 100% of collection executed |
| **Newman Assertions Passed** | **56 / 56 (100%)** | 0 assertion failures |
| **Granular Test Scenarios** | **57 Scenarios** | Covering positive, negative, RBAC, boundary, and defect tests |
| **Granular Scenarios Passed** | **57 / 57 (100%)** | 0 failures, 0 blocked |
| **Average Response Time** | **18.4 ms** | Excluding AI LLM streaming (SSE) |
| **Average AI LLM Latency** | **1,520 ms** | Streaming SSE reply from Gemini 3.5 Flash Lite |

### Test Distribution by Module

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

## 4. Key QA Findings & Defect Summary

The 7 defects identified during Day 19 testing are prioritized below:

```mermaid
pie title Defect Distribution by Severity
    "High (Security)" : 1
    "Medium (Contract & Config)" : 4
    "Low (Documentation)" : 2
```

1. **BUG-19-06 (HIGH — SECURITY): Deactivated User Existing JWT Validity**
   * *Issue*: `authenticate` middleware in `auth.middleware.ts` only validates cryptographic signature and expiry without querying `user.isActive` in the database.
   * *Impact*: A user deactivated by an Admin retains valid API access until their JWT token expires (up to 24 hours).
2. **BUG-19-05 (MEDIUM): Seed Deterministic UUIDs Rejected by `user.schema.ts`**
   * *Issue*: `user.schema.ts` enforces `z.string().uuid()` (strict RFC 4122 v1-v5), rejecting deterministic seed IDs like `00000001-0000-0000-0000-000000000008` with `400 VALIDATION_ERROR`, whereas `ticket.schema.ts` uses `UUID_REGEX` which accepts them.
3. **BUG-19-01 (MEDIUM): OpenAPI Mismatch on `POST /api/v1/auth/register`**
   * *Issue*: Runtime validation enforces `name` as required, but OpenAPI specifies it as optional.
4. **BUG-19-04 (MEDIUM): In-Memory Rate Limiting Fallback on Server Boot**
   * *Issue*: Rate limiter in `redis.ts` defaults to an in-memory store in development unless `ENABLE_REDIS_RATE_LIMIT=true` or `NODE_ENV=production`, because `redisClient` is null when route modules evaluate.
5. **BUG-19-03 (MEDIUM): 17 of 23 Endpoints Missing from OpenAPI Spec**
   * *Issue*: Only 6 endpoints are documented in Swagger UI; Users, Stats, Comments, AI, Audit Logs, and Health probes are missing.
6. **BUG-19-02 (LOW): OpenAPI Mismatch on `GET /api/v1/tickets?assigneeId=unassigned`**
   * *Issue*: Backend accepts literal `"unassigned"` string, but OpenAPI documents format strictly as `uuid`.
7. **BUG-19-07 (LOW): Undocumented Relational Deletion Guard on Tickets**
   * *Issue*: `DELETE /api/v1/tickets/:id` returns `400 Bad Request` if comments exist, but OpenAPI only documents `204` and `404`.

---

## 5. Technical Challenges & Resolutions

| Challenge | Root Cause | QA Resolution |
| :--- | :--- | :--- |
| **Login Rate Limiter (HTTP 429)** | `express-rate-limit` enforces a strict 5 requests / 15 mins per IP threshold. Rapid execution of negative tests triggered 429. | Designed a dedicated attempt budget (attempts 1-5 test positive/negative/anti-enumeration scenarios, attempt 6 tests 429 lockout). Downstream tests use signed JWT tokens directly. |
| **Postman Linear Chaining Deletions** | Running `DELETE /api/v1/tickets/:id` in folder 3 destroyed `{{ticketId}}`, breaking downstream comments and AI tests in folders 4 and 5. | Added a pre-request script on `Delete Ticket` that creates a temporary disposable ticket and sets `targetDeleteId`, safely isolating deletion without impacting downstream requests. |
| **Server-Sent Events (SSE) in Newman** | Newman does not natively parse streaming SSE buffers like the Postman GUI viewer. | Implemented custom response text accumulator in the test script to verify chunk structure and `[DONE]` terminator. |
| **Deterministic Seed UUID Incompatibility** | Testing self-deactivation guard on seeded admin ID triggered Zod UUID validation failure instead of the business rule guard. | Created a dedicated dynamic v4 admin user via API to test the self-deactivation guard cleanly, while documenting the seed UUID discrepancy as BUG-19-05. |

---

## 6. Git Safety & Code Freeze Compliance

All Day 19 testing activities adhered strictly to **READ-ONLY safety protocols**:
- **Application Source Code**: `0` lines modified.
- **Database Schema & Migrations**: `0` schema changes, `0` destructive migrations executed.
- **Existing Test Suites**: Untouched. Existing sanity tests continue to pass (`11 passed`).
- **Secret Handling**: Zero credentials, database passwords, or JWT secrets exposed in reports or evidence. All tokens masked with `[REDACTED]`.
- **Git State**: No commits or pushes made.

---

## 7. Next Steps & Recommendations for Day 20

1. **Security Remediation (BUG-19-06)**: Implement a Redis-backed token revocation blocklist or database active-status check in `authenticate` middleware.
2. **Schema Unification (BUG-19-05)**: Update `user.schema.ts` to use `UUID_REGEX` matching `ticket.schema.ts`.
3. **OpenAPI Documentation Sync (BUG-19-01, BUG-19-03)**: Expand `apps/api/src/docs/swagger.ts` to document all 23 endpoints and update schema contracts.
4. **CI/CD Newman Integration**: Integrate the Newman collection runner into GitHub Actions / automated test pipelines.
