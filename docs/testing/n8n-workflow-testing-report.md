# SupportDesk — Day 28 n8n Workflow Testing & Validation Report

**Date:** 2026-12-29
**Environment:** Local Docker Compose (`supportdesk-api` on `http://localhost:5001`, `supportdesk-db` PostgreSQL 16 on `127.0.0.1:5434`, `supportdesk-redis` on `127.0.0.1:6379`, `supportdesk-n8n` `n8nio/n8n:3.7.4` on `http://127.0.0.1:5678`)
**Branch at Audit:** `feat/day-28-e2e-testing`

---

## 1. Executive Summary

All five SupportDesk n8n workflows were audited against their committed JSON exports and tested against the running local stack (n8n, SupportDesk API, PostgreSQL, and Redis):

| Workflow | Live ID | Committed JSON | Status | Key Outcome |
|---|---|---|---|---|
| Workflow 1 (`SupportDesk - Webhook API Integration`) | `gkwuOCen405Y7Gom` | `automation/n8n/workflows/supportdesk-webhook-api-integration.json` | Tested (Live + Automated) | Validated P3/P1 routing, invalid payload rejection (`P9`), Telegram delivery (`ok: true`), and `[SD] Notify` (`MOCK_SENT_TEST_CHANNEL`). Confirmed **no webhook idempotency**. |
| Workflow 2 (`[SD] 02 Daily digest`) | `IBEeF2FKfBXums1d` | `automation/n8n/02-daily-digest.json` | Tested (Live + Automated) | Verified live API pagination & KPI aggregation (`Total=52`, then `Total=61` after synthetic tickets) and `[SD] Notify` dispatch (`MOCK_SENT_TEST_CHANNEL`). |
| Workflow 3 (`[SD] 03 SLA escalation`) | `sdSlaEscalD27001` | `automation/n8n/03-sla-escalation.json` | Tested (Live + Automated + DB) | Verified P1/P2 escalation routing, skip of non-escalated priorities, and internal API comments (`isInternal: true`). Confirmed live workflow has **no PostgreSQL node** writing to `escalation_events` (DB claim/retry verified via `verify-day27-sla.mjs`). |
| `[SD] Notify` | `sdNotifyWfD27001` | `automation/n8n/sd-notify.json` | Tested (Live + Automated) | Verified approved test-channel allowlist (`MOCK_SENT_TEST_CHANNEL`) and rejection of unapproved channels (`REJECTED_INVALID_INPUT`). |
| `[SD] Error Handler` | `sdErrorHdrD27001` | `automation/n8n/sd-error-handler.json` | Tested (Live Trigger + Automated) | Verified `ErrorTrigger` firing on failed execution (`114` -> `115`) and secret/JWT/password/stack-trace sanitization in `Format Sanitized Error Alert`. |

**Mock vs. Real Delivery Distinction:**
- **`[SD] Notify` (`sdNotifyWfD27001`)** performs **mock delivery** (`deliveryStatus: "MOCK_SENT_TEST_CHANNEL"`) to approved test channels (`lead-test-destination`, `team-test-channel`, `error-test-channel`, `digest-test-channel`, `telegram-test-chat`) without sending external emails or Slack messages.
- **Workflow 1 (`gkwuOCen405Y7Gom`)** Telegram nodes (`Send a text message`, `Send a text message1`) performed **real Telegram Bot API calls** using the existing `Telegram account` credential and returned `{ ok: true }`.

---

## 2. Initial Inspection & Infrastructure Health

- **SupportDesk API `/health`:** `200 OK` (`database.status: "up"`, `redis.status: "up"`).
- **n8n `/healthz`:** `200 OK` (`{"status":"ok"}`).
- **Live vs. Repo JSON Parity:** All 8 workflows in `supportdesk-n8n` matched their committed JSON files (`repoMatch: true`).
- **Credentials Verified (names/IDs only, no secrets printed):**
  - `mrev2qy0TwfgYVHx` (`Telegram account`, `telegramApi`)
  - `V1IKMESrc3Cj1XTQ` (`Bearer Auth account`, `httpBearerAuth`)
  - `sdAgentJwtD26Cred1` (`SupportDesk Agent JWT`, `httpBearerAuth`)
- **Initial Activation Finding:** All 8 workflows were initially `active = false`. Because n8n requires sub-workflows (`executeWorkflowTrigger`) and error workflows (`errorTrigger`) to be published/active to execute (`OperationalError: Workflow is not active and cannot be executed` observed on execution `106`), `sdNotifyWfD27001` (`[SD] Notify`) and `sdErrorHdrD27001` (`[SD] Error Handler`) were published via `n8n publish:workflow`. All schedule-triggered workflows (`IBEeF2FKfBXums1d`, `sdSlaEscalD27001`) remained **inactive** (`active = false`).

---

## 3. Live Execution Evidence (Sanitized)

| Exec ID | Workflow ID | Mode | Status | Notes |
|---|---|---|---|---|
| `104` | `sdNotifyWfD27001` | `cli` | `success` | Direct CLI execution of `[SD] Notify` (`Validate & Dispatch Notification`). |
| `105` | `day28TmpDigest01` | `cli` | `error` | Test-driver config error (`executeWorkflowTrigger` v1.1 required `inputSource: "passthrough"`). |
| `106` | `day28TmpDigest01` | `cli` | `error` | Reached `Call [SD] Notify` (`Total=52`), failed because `sdNotifyWfD27001` was inactive. |
| `107` | `day28TmpDigest01` | `cli` | `success` | Full Daily Digest run (`Total=52`), called sub-execution `108`. |
| `108` | `sdNotifyWfD27001` | `integrated` | `success` | `digest-test-channel` -> `MOCK_SENT_TEST_CHANNEL`. |
| `109` | `day28TmpSla01` | `cli` | `success` | SLA check filtered 15 items from page 1, escalated P1 (`110`) & P2 (`111`), skipped 7 non-escalated items, posted internal comments on `00000002-...-0001` & `00000002-...-0002`. |
| `110` | `sdNotifyWfD27001` | `integrated` | `success` | SLA P1 notification sub-execution. |
| `111` | `sdNotifyWfD27001` | `integrated` | `success` | SLA P2 notification sub-execution. |
| `112` | `day28TmpNotifyReject01` | `cli` | `success` | Unapproved recipient test driver. |
| `113` | `sdNotifyWfD27001` | `integrated` | `success` | Returned `success: false`, `deliveryStatus: "REJECTED_INVALID_INPUT"` for `unauthorized-external-channel`. |
| `114` | `day28ErrorTest01` | `cli` | `error` | Intentional connection failure to `http://127.0.0.1:59999/api/v1/fail?token=[REDACTED]`. |
| `115` | `sdErrorHdrD27001` | `error` | `running` | Triggered automatically by execution `114` (`mode: error`). |
| `116` | `day28TmpWf1` | `cli` | `success` | WF1 test driver: 4 payloads (P3 `e26a0fee-...`, P1 `073b76f2-...`, invalid `P9`, duplicate P1 `073b76f2-...`); 3 passed validation; Telegram `ok: true`; sub-executions `117`, `118`. |
| `117` | `sdNotifyWfD27001` | `integrated` | `success` | WF1 Urgent P1 `[SD] Notify` dispatch. |
| `118` | `sdNotifyWfD27001` | `integrated` | `success` | WF1 Standard P3 `[SD] Notify` dispatch. |
| `119` | `day28TmpDigest01` | `cli` | `success` | Post-E2E Daily Digest run (`Total=61`), called sub-execution `120`. |
| `120` | `sdNotifyWfD27001` | `integrated` | `success` | `digest-test-channel` -> `MOCK_SENT_TEST_CHANNEL` (`Total=61`). |

---

## 4. Synthetic Tickets & End-to-End Business Journey Evidence

### Synthetic Test Tickets Created via `POST /api/v1/tickets`
- `e26a0fee-e2c3-4a96-ae5b-448b75aed2fa` — `[DAY28-SYNTH] WF1 Normal P3 Ticket` (`P3`, `OPEN`)
- `073b76f2-00c2-46b7-8176-d5b4ea5b8c71` — `[DAY28-SYNTH] WF1 Urgent P1 Ticket` (`P1`, `OPEN`)
- `bdc165eb-6df6-4682-960e-57f8bde9c634` — `[DAY28-SYNTH] SLA Overdue Unassigned P1` (`P1`, `OPEN`, past `slaDueAt`)
- `ef44f0f1-f7a1-4959-bef8-063c1e3da40b` — `[DAY28-SYNTH] SLA Overdue Unassigned P2` (`P2`, `OPEN`, past `slaDueAt`)
- `b698b86b-9e26-46c0-89f5-935db75adf53` — `[DAY28-SYNTH] SLA Overdue Unassigned P3` (`P3`, `OPEN`, past `slaDueAt`)
- `e956e1dd-cac7-48b4-8ac7-2baa8ddaa749` — `[DAY28-SYNTH] SLA Future Unassigned P1` (`P1`, `OPEN`, future `slaDueAt`)
- `479c2c27-95ca-47b3-92d2-58d9791e15aa` — `[DAY28-SYNTH] SLA Overdue Assigned P1` (`P1`, `OPEN`, assigned)
- `eedf568b-b80a-4081-b15a-eb3ddacf7b03` — `[DAY28-SYNTH] SLA Overdue Resolved P1` (`P1`, `RESOLVED`)
- `4b5b1288-8ddd-418c-ad38-0e03ff54a059` — `[DAY28-E2E] Critical Login Outage` (`P1`, `OPEN` -> `IN_PROGRESS` -> `RESOLVED`)

### End-to-End Business Journey (`4b5b1288-8ddd-418c-ad38-0e03ff54a059`)
1. Created via SupportDesk API (`P1`, `OPEN`, unassigned).
2. Assigned to agent `00000001-0000-0000-0000-000000000009` and transitioned to `IN_PROGRESS` via `PATCH /api/v1/tickets/:id`.
3. Added internal agent note (`8ae6850e-7a5f-4586-bda6-5f6966ad1529`, `isInternal: true`) and public customer reply (`2e5abd23-b900-4694-a852-5fe0a448aa48`, `isInternal: false`).
4. Transitioned ticket to `RESOLVED`.
5. Verified PostgreSQL `tickets` table row: `status = resolved`, `priority = P1`, `has_assignee = true`.
6. Executed Daily Digest (`119` -> `120`) and verified updated total (`Total=61`).

---

## 5. Findings & Architectural Gaps Observed

1. **Workflow 1 Naming & Webhook Idempotency:** There is no workflow named `[SD] 01 New Ticket Alert`; `gkwuOCen405Y7Gom` (`SupportDesk - Webhook API Integration`) serves as Workflow 1. It has **no duplicate-webhook prevention**, so submitting the same `ticketId` twice triggers Telegram and `[SD] Notify` twice (observed in execution `116`).
2. **Workflow 3 (`sdSlaEscalD27001`) Single-Page Fetch & Missing Postgres Node:**
   - `Fetch Tickets Page` only fetches page 1 (without pagination loop), so newly created overdue tickets on page 2 (`bdc165eb-...`, `ef44f0f1-...`) were not reached when 50+ tickets existed.
   - `sdSlaEscalD27001` does not contain a PostgreSQL node writing to `escalation_events` inside n8n (`escalation_events` count remained `0` after execution `109`). Atomic claim, duplicate prevention, and comment-only partial-failure recovery were verified against `escalation_events` via `verify-day27-sla.mjs` (`10/10 PASS`).
3. **Sub-Workflow & Error Workflow Activation Requirement:** `sdNotifyWfD27001` and `sdErrorHdrD27001` must remain published/active (`active: true`) in n8n v3.7.4 for `ExecuteWorkflow` and `errorWorkflow` hooks to run.

---

## 6. Automated Verification Results

| Command | Result |
|---|---|
| `node automation/n8n/tests/verify-daily-digest.mjs` | `8/8 PASS` |
| `RUN_DB_TESTS=1 node automation/n8n/tests/verify-day27-sla.mjs` | `10/10 PASS` |
| `RUN_DB_TESTS=1 RUN_LIVE_TESTS=1 node automation/n8n/tests/day28-workflow-verification.mjs` | `13/13 PASS` |
