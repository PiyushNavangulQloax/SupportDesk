# SupportDesk — Day 28 Full-Stack Functional & End-to-End Test Report

**Date:** 2026-12-29  
**Branch:** `feat/day-28-e2e-testing`  
**Environment:** Local Docker (`supportdesk-api`, `supportdesk-web`, `supportdesk-db`, `supportdesk-redis`, `supportdesk-n8n`, `supportdesk-postgres`) — all 6 containers **healthy**.

---

## 1. Executive Test Summary

| Category | Total | Passed | Failed | Blocked / Not Run | Notes |
|---|---:|---:|---:|---:|---|
| **Authentication** (live API + unit) | 8 live | 8 | 0 | 0 | Missing/invalid/malformed JWT → `401`; RBAC → `403`; `passwordHash` never returned |
| **Tickets** (live API lifecycle) | 8 live | 8 | 0 | 0 | Create + DB verify, validation `400`, assign + queue parity across 2 agents, `RESOLVED→OPEN→CLOSED`, filters & pagination |
| **Comments** (live API visibility) | 4 live | 4 | 0 | 0 | Internal/public creation, `CUSTOMER` blocked from viewing/creating internal notes (`403`) |
| **AI** (`ai.guardrails` + `ai.evaluation` + `ai.feature` + `gemini.client`) | 103 unit | 103 | 0 | 0 | 59 guardrail + 7 eval harness + 23 AI feature + 14 Gemini client tests (`npm run test:jest`); live Gemini eval not executed |
| **n8n** (Day 26 + Day 27 suites) | 18 | 18 | 0 | 0 | Day 27 `10/10 PASS` (incl. live PG idempotency), Day 26 `8/8 PASS`; `[SD] Notify` CLI execution `success` |
| **Security & Isolation** (live API + Node tests) | 6 live + 72 Node | 78 | 0 | 0 | IDOR `404` anti-enum, SQLi safe, Helmet headers, `AGENT` delete `403`, JWT/CORS/RBAC suites |
| **Database & Redis** (live probes) | 3 live | 3 | 0 | 0 | `/health` `db=up (0ms)`, `redis=up (0ms)`, `redis-cli ping → PONG`, `escalation_events` UNIQUE constraint verified |
| **Frontend** (Vitest + RTL) | 206 | 206 | 0 | 0 | 14 test files, `tsc --noEmit` 0 errors; **Playwright** browser E2E not installed in repo |

**Note on DB-only Jest integration specs**: `integration.spec.ts`, `role-workflows.spec.ts`, and `users-management.spec.ts` require a separate migrated `supportdesk_test` database and were not executed against the dev DB to preserve existing development data.

---

## 2. Live E2E Suite Results (`apps/api/tests/day28-e2e-live.mjs`)

Executed against `http://localhost:5001/api/v1`, `supportdesk-db`, and `supportdesk-redis` with full synthetic cleanup (`2` comments and `1` ticket deleted in `finally{}`).

- **Authentication**:
  - `AUTH-01` Valid login returns JWT without `passwordHash` — **PASS**
  - `AUTH-02` Missing JWT → `HTTP 401` — **PASS**
  - `AUTH-03` Invalid JWT signature → `HTTP 401` — **PASS**
  - `AUTH-04` Malformed `Authorization` header → `HTTP 401` — **PASS**
  - `AUTH-05` `AGENT` accessing `GET /users` → `HTTP 403` — **PASS**
  - `AUTH-06` `CUSTOMER` accessing `GET /users` → `HTTP 403` — **PASS**
  - `AUTH-07` `CUSTOMER` calling `POST /tickets/:id/ai/suggest-reply` → `HTTP 403` — **PASS**
  - `AUTH-08` `CUSTOMER` calling `POST /tickets/:id/ai/categorize` → `HTTP 403` — **PASS**
- **Tickets**:
  - `TKT-01` Create valid ticket + DB persistence verified (`count=1`) — **PASS**
  - `TKT-02` Missing required fields → `HTTP 400` — **PASS**
  - `TKT-03` Invalid priority `P99` → `HTTP 400` — **PASS**
  - `TKT-04` Invalid UUID → `HTTP 400` — **PASS**
  - `TKT-05` Assign to `agent1` + appears in `agent1` assigned queue — **PASS**
  - `TKT-06` Both agents see exact same shared ticket list (`52` identical tickets) — **PASS**
  - `TKT-07` Lifecycle transitions `RESOLVED → OPEN → CLOSED` — **PASS**
  - `TKT-08` Combined `search`, `status`, `priority`, and pagination — **PASS**
- **Comments**:
  - `CMT-01` Agent creates internal note & public reply (`HTTP 201`) — **PASS**
  - `CMT-02` Customer sees only public comments (`0` internal leaked) — **PASS**
  - `CMT-03` Customer cannot create internal note (`HTTP 403`) — **PASS**
  - `CMT-04` Empty comment rejected (`HTTP 400`) — **PASS**
- **Security & Isolation**:
  - `SEC-01` Customer B cannot read Customer A ticket (`HTTP 404` anti-enumeration) — **PASS**
  - `SEC-02` Customer B cannot update Customer A ticket (`HTTP 404`) — **PASS**
  - `SEC-03` Customer B cannot read Customer A comments (`HTTP 404`) — **PASS**
  - `SEC-04` SQL injection payload `' OR 1=1 --` safely returns `0` rows — **PASS**
  - `SEC-05` Helmet headers (`nosniff`, `SAMEORIGIN`, `X-Request-Id`) present — **PASS**
  - `SEC-06` `AGENT` cannot delete tickets (`HTTP 403`) — **PASS**
- **Database & Redis**:
  - `DB-01` `/health` reports `db=up (0ms)`, `redis=up (0ms)` — **PASS**
  - `DB-02` `redis-cli ping` → `PONG` — **PASS**
  - `DB-03` `escalation_events` `UNIQUE` constraint blocks duplicates (first run flagged `psql -qtAc` formatting mismatch `'' !== 'INSERT 0 0'`; fixed & re-verified `R1_NONEMPTY=36 R2_LEN=0`) — **PASS**

---

## 3. Defects Found & Actions Taken

| # | Severity | Area | Finding | Fix / Status |
|---|---|---|---|---|
| 1 | Medium | `apps/api` test invocation | Running `npx jest tests/ai.evaluation.spec.ts` directly (without `--experimental-vm-modules`) fails with `SyntaxError: Identifier '__dirname' has already been declared` | Verified **PASS (7/7)** via official `npm run test:jest -- tests/ai.evaluation.spec.ts`. Documented to always use `npm run test:jest`. |
| 2 | Low | `apps/api/tests/day28-e2e-live.mjs` | `DB-03` expected literal `'INSERT 0 0'`, but `psql -qtAc` suppresses command tags (`''`) | Fixed assertion to `assert.equal(r2, "")` and re-verified (`R1_NONEMPTY=36 R2_LEN=0`). |

*(Earlier same-session fixes already on parent branches: `supportdesk-db` port `5434` conflict resolved; `[SD] Notify` `inputSource: "passthrough"` fixed in PR #26 commit `a4353ff`; live WF1 & WF2 synced to `sdErrorHdrD27001` & `sdNotifyWfD27001`.)*

---

## 4. Regression Baseline Results

- `apps/api` `npm run typecheck`: **0 errors**
- `apps/api` Jest offline unit/AI suites (9 suites): **182 / 182 PASS**
- `apps/api` Node security/RBAC suites (22 suites, 5 files): **72 / 72 PASS**
- `apps/web` `npm run typecheck`: **0 errors**
- `apps/web` `npm test` (Vitest, 14 files): **206 / 206 PASS**
- `automation/n8n/tests/verify-day27-sla.mjs` (`RUN_DB_TESTS=1`): **10 / 10 PASS**
- `automation/n8n/tests/verify-daily-digest.mjs`: **8 / 8 PASS**

---

## 5. Remaining Limitations
- **Playwright** browser E2E runner is not installed in the repository; React UI journeys are covered by Vitest + React Testing Library (`206/206 PASS`).
- Separate migrated `supportdesk_test` database is needed to execute `integration.spec.ts`, `role-workflows.spec.ts`, and `users-management.spec.ts`.
- Live external provider evaluations (Gemini API, SMTP, Google Sheets) remain intentionally mocked/unconfigured.
- Recurring n8n schedules remain inactive (`active: false`) pending final approval.
