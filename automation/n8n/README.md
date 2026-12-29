# SupportDesk — n8n Workflow Automation (Day 25)

Local, self-hosted **n8n Community Edition (`3.7.4`)** setup and exported workflow definitions for SupportDesk ticket triage, webhook alerting, API connectivity verification, and downstream failure handling.

> **Security notice**: Never commit `.env`, JWTs, Telegram bot tokens, personal Telegram chat IDs, passwords, or `N8N_ENCRYPTION_KEY` values to Git. All exported workflows in `workflows/` are sanitized and saved in an inactive state (`"active": false`).

---

## 1. Architecture & Purpose

```
SupportDesk / cURL / Upstream Event
            │
            ▼  POST /webhook-test/<path>  (or /webhook/<path> when activated)
┌────────────────────────────────────────────────────────────────┐
│  supportdesk-n8n  (n8nio/n8n:3.7.4, 127.0.0.1:5678)            │
│                                                                │
│  1. Extract & normalize fields (Edit Fields)                   │
│  2. Validate payload (ticketId, title, priority ∈ P1..P4)      │
│     ├─ Invalid → Respond HTTP 400 JSON                         │
│     └─ Valid   → Priority routing (If)                         │
│                   ├─ P1 / P2 → Urgent alert → Telegram → 200   │
│                   └─ P3 / P4 → Standard alert → Telegram → 200 │
│                                                                │
│  API / Failure Test Workflows                                  │
│  └─ GET http://host.docker.internal:5001/api/v1/...            │
└────────────────────────────────────────────────────────────────┘
            │
            ▼  Docker named volume: supportdesk_n8n_data
      /home/node/.n8n
```

- Runs strictly **locally** in its own Docker Compose file (`automation/n8n/docker-compose.yml`), isolated from the main SupportDesk Compose stack (`postgres`, `redis`, `api`, `web`).
- Zero paid cloud resources or n8n Cloud dependencies.
- All workflows communicate with the local SupportDesk API via `http://host.docker.internal:5001/api/v1/...` (Docker Desktop host gateway, because `supportdesk-n8n` runs on the separate `n8n_default` bridge network).

---

## 2. Local Docker Setup & Startup

### Prerequisites
- Docker Desktop running locally.
- Port `5678` free on `127.0.0.1`.
- SupportDesk API running at `http://localhost:5001` (for API connectivity and downstream failure workflows).

### Environment Configuration
Create a **gitignored** root `.env` file (see root `.env.example` for placeholders):

```bash
# Generate a random 64-character hex encryption key without printing it to logs
umask 077
{ printf "N8N_PORT=5678\nGENERIC_TIMEZONE=Asia/Kolkata\nN8N_ENCRYPTION_KEY="; openssl rand -hex 32; } >> .env
```

Required variables:
| Variable | Default / Example | Purpose |
|---|---|---|
| `N8N_PORT` | `5678` | Host port bound to `127.0.0.1` |
| `GENERIC_TIMEZONE` | `Asia/Kolkata` | Sets both `GENERIC_TIMEZONE` and `TZ` inside the container |
| `N8N_ENCRYPTION_KEY` | *(random 32+ char hex)* | Encrypts n8n credentials stored in `/home/node/.n8n` |

### Start / Stop / Inspect Commands
Run from the repository root (`SupportDesk/`):

```bash
# Start only n8n (does not affect SupportDesk api/web/postgres/redis)
docker compose --env-file .env -f automation/n8n/docker-compose.yml up -d

# Check status and health
docker compose --env-file .env -f automation/n8n/docker-compose.yml ps

# View logs
docker compose --env-file .env -f automation/n8n/docker-compose.yml logs --tail=100 n8n

# Verify version
docker exec supportdesk-n8n n8n --version

# Restart (preserves persistent volume)
docker compose --env-file .env -f automation/n8n/docker-compose.yml restart n8n

# Stop (do NOT pass -v unless you intentionally want to wipe all n8n data)
docker compose --env-file .env -f automation/n8n/docker-compose.yml down
```

### Persistent Storage & Runtime Configuration
| Setting | Value |
|---|---|
| Image | `n8nio/n8n:3.7.4` (pinned Community Edition release) |
| Container name | `supportdesk-n8n` |
| Access URL | `http://localhost:5678` |
| Health endpoint | `http://localhost:5678/healthz` (`{"status":"ok"}`) |
| Host binding | `127.0.0.1:5678:5678` (localhost only — not publicly exposed) |
| Named volume | `supportdesk_n8n_data` (`local`, `rw`) |
| Container mount | `/home/node/.n8n` |
| Timezone | `Asia/Kolkata` (`GENERIC_TIMEZONE` and `TZ`) |
| Restart policy | `unless-stopped` |
| Diagnostics | Disabled (`N8N_DIAGNOSTICS_ENABLED=false`, `N8N_PERSONALIZATION_ENABLED=false`) |

---

## 3. Exported Workflows

All 4 saved workflows are exported into [`workflows/`](./workflows/) in inactive state (`"active": false`), with personal owner metadata, internal credential IDs, and Telegram chat IDs sanitized to placeholders.

| File | Workflow Name | Nodes | Purpose |
|---|---|---|---|
| [`supportdesk-basic-workflow.json`](./workflows/supportdesk-basic-workflow.json) | `SupportDesk - Basic Workflow` | 3 | Manual trigger smoke test with dynamic `Edit Fields` defaults (`SD-1001`, `Login issue`, `P1`, `Test Customer`) and `If` priority check (`priority === "P1"`). |
| [`supportdesk-webhook-api-integration.json`](./workflows/supportdesk-webhook-api-integration.json) | `SupportDesk - Webhook API Integration` | 11 | Full `POST` webhook → field extraction → payload validation → priority routing (`P1`/`P2` urgent vs `P3`/`P4` standard) → Telegram notification → HTTP `200`/`400` response. |
| [`supportdesk-api-connectivity-test.json`](./workflows/supportdesk-api-connectivity-test.json) | `SupportDesk - API Connectivity Test` | 2 | Manual trigger calling authenticated read-only `GET http://host.docker.internal:5001/api/v1/tickets` using an n8n `Bearer Auth` credential. |
| [`supportdesk-downstream-failure-test.json`](./workflows/supportdesk-downstream-failure-test.json) | `SupportDesk - Downstream Failure Test` | 3 | Calls non-existent route `GET http://host.docker.internal:5001/api/v1/downstream-failure-test` with `onError: continueRegularOutput` and captures structured error fields (`failureDetected`, `httpStatus`, `errorMessage`, `workflowName`). |

### Importing Workflows into a Fresh n8n Instance
1. Open `http://localhost:5678`.
2. Go to **Workflows → Add Workflow → ⋯ → Import from File**.
3. Select the JSON file from `automation/n8n/workflows/`.
4. Re-link your local credentials (see Sections 5 & 6 below) and replace `YOUR_TELEGRAM_CHAT_ID` on the two Telegram nodes.
5. Save the workflow (keep inactive during manual testing).

---

## 4. Webhook Workflow Execution Flow & Validation

Workflow: **`SupportDesk - Webhook API Integration`**

- **Trigger**: `Webhook` (`POST`, path `d227d4a4-416f-474a-a806-fdad231bbe8a`, `responseMode: responseNode`)
- **Field Extraction** (`Edit Fields`): Reads `ticketId`, `title`, `priority`, `customer`, and `status` from `$json.body`.
- **Payload Validation** (`Validate Ticket Payload` — `AND`):
  - `ticketId` is not empty (string)
  - `title` is not empty (string)
  - `['P1', 'P2', 'P3', 'P4'].includes($json.priority)` is `true`
  - On **false** → `Respond to Webhook` returns **HTTP `400`**:
    ```json
    {
      "success": false,
      "error": "Invalid ticket payload",
      "message": "ticketId, title, or priority is missing or invalid."
    }
    ```
- **Priority Routing** (`If` — `OR`):
  - **`P1` or `P2`** (true branch) → `Edit Fields1` formats `CRITICAL SUPPORT TICKET` message → `Send a text message` (Telegram) → `Respond to Webhook1` returns **HTTP `200`** (`"Urgent ticket notification sent"`).
  - **`P3` or `P4`** (false branch) → `Edit Fields2` formats `STANDARD SUPPORT TICKET` message → `Send a text message1` (Telegram) → `Respond to Webhook2` returns **HTTP `200`** (`"Standard ticket notification sent"`).

### Testing with cURL
In n8n, open **`SupportDesk - Webhook API Integration`**, click **Execute workflow** (to listen on the test URL), then run:

```bash
# 1. Valid P1 ticket (urgent path -> HTTP 200)
curl -i -X POST http://localhost:5678/webhook-test/d227d4a4-416f-474a-a806-fdad231bbe8a \
  -H "Content-Type: application/json" \
  -d '{"ticketId":"SD-1001","title":"Production login outage","priority":"P1","customer":"Test Customer","status":"OPEN"}'

# 2. Valid P2 ticket (urgent path -> HTTP 200)
curl -i -X POST http://localhost:5678/webhook-test/d227d4a4-416f-474a-a806-fdad231bbe8a \
  -H "Content-Type: application/json" \
  -d '{"ticketId":"SD-1002","title":"Billing portal 403 error","priority":"P2","customer":"Test Customer","status":"OPEN"}'

# 3. Valid P3 ticket (standard path -> HTTP 200)
curl -i -X POST http://localhost:5678/webhook-test/d227d4a4-416f-474a-a806-fdad231bbe8a \
  -H "Content-Type: application/json" \
  -d '{"ticketId":"SD-1003","title":"Minor UI alignment question","priority":"P3","customer":"Test Customer","status":"OPEN"}'

# 4. Invalid payload (validation failure -> HTTP 400)
curl -i -X POST http://localhost:5678/webhook-test/d227d4a4-416f-474a-a806-fdad231bbe8a \
  -H "Content-Type: application/json" \
  -d '{"ticketId":"","title":"","priority":"INVALID","customer":"Test Customer","status":"OPEN"}'
```

---

## 5. SupportDesk API Connectivity & JWT Credential Configuration

- **API Base URL from n8n container**: `http://host.docker.internal:5001/api/v1`
- **Read-only test endpoint**: `GET /api/v1/tickets`
- **Authentication**: `Authorization: Bearer <JWT>` (`HS256`, default expiry `1d` / 24 hours).
- **Rate limit**: `POST /api/v1/auth/login` allows **5 attempts per 15 minutes per IP** when the API runs in Docker (`NODE_ENV=production`). Reuse the stored Bearer credential instead of logging in on every execution.
- **Role visibility**: `AGENT` and `ADMIN` see all tickets; `CUSTOMER` sees only their own.

### Setup in n8n
1. Obtain a local development `AGENT` JWT via `POST http://localhost:5001/api/v1/auth/login` (see `apps/api/prisma/seed.ts` locally for seeded dev account details).
2. In n8n, open the `HTTP Request` node in **`SupportDesk - API Connectivity Test`**.
3. Set **Authentication** → **Generic Credential Type** → **Bearer Auth**.
4. Create a new credential (e.g. `Bearer Auth account`), paste the `data.accessToken` value, and click **Save**.
5. Execute the workflow and confirm `200 OK` with `{ "data": [...], "error": null, "meta": { "pagination": ... } }`.

---

## 6. Telegram Notification Configuration

1. Create a bot with `@BotFather` in Telegram and copy the bot token locally.
2. In n8n, create a **Telegram API** credential (`Telegram account`) and store the bot token inside n8n's encrypted credential store (never in workflow JSON or Git).
3. In both Telegram nodes (`Send a text message` and `Send a text message1`) inside **`SupportDesk - Webhook API Integration`**, replace `YOUR_TELEGRAM_CHAT_ID` with your own local numeric chat ID.

---

## 7. Downstream Failure Handling (HTTP 404 Simulation)

Workflow: **`SupportDesk - Downstream Failure Test`**

1. Calls `GET http://host.docker.internal:5001/api/v1/downstream-failure-test` (an intentionally non-existent API route returning `404`).
2. `HTTP Request` node uses:
   - `retryOnFail: false`
   - `onError: "continueRegularOutput"`
3. Downstream `Edit Fields` node (`includeOtherFields: true`) maps structured error output:
   - `failureDetected`: `"true"`
   - `httpStatus`: `={{ $json.details.httpCode }}` (expected: `404`)
   - `errorMessage`: `={{ $json.details.message }}`
   - `workflowName`: `"SupportDesk - Downstream Failure Test"`

---

## 8. Test Report

Only verified facts are recorded below. Runtime execution logs inside n8n's SQLite database could not be queried automatically from the container (`sqlite3` CLI is not installed in `n8nio/n8n:3.7.4`), so live end-to-end execution status is tracked honestly separately from static workflow inspection.

| # | Scenario | Static Workflow Config Check | Execution Status |
|---|---|---|---|
| 1 | P1 ticket → urgent Telegram notification | **Verified in export**: `If` (`priority == "P1" OR "P2"`) → `Edit Fields1` (`CRITICAL SUPPORT TICKET`) → `Send a text message` → `Respond to Webhook1` (HTTP `200`) | Manually executed per Day 25 setup; re-run recommended after importing sanitized export (`YOUR_TELEGRAM_CHAT_ID`) |
| 2 | P2 ticket → urgent routing | **Verified in export**: `If` uses `combinator: "or"` matching `"P1"` or `"P2"` to urgent branch | Routing rule verified in exported JSON; separate live cURL execution **Pending verification** if not yet run |
| 3 | P3/P4 ticket → standard Telegram notification | **Verified in export**: `Validate Ticket Payload` accepts `P3`/`P4`; `If` false branch → `Edit Fields2` (`STANDARD SUPPORT TICKET`) → `Send a text message1` → `Respond to Webhook2` (HTTP `200`) | Manually executed per Day 25 setup; re-run recommended after replacing `YOUR_TELEGRAM_CHAT_ID` |
| 4 | Invalid payload → HTTP `400` | **Verified in export**: `Validate Ticket Payload` false branch → `Respond to Webhook` with `responseCode: 400` and error JSON | Manually executed per Day 25 setup |
| 5 | Downstream API failure → HTTP `404` captured in structured error fields | **Verified in export**: `onError: "continueRegularOutput"`, `retryOnFail: false`, `Edit Fields` captures `failureDetected`, `httpStatus` (`$json.details.httpCode`), `errorMessage`, `workflowName` | Manually executed per Day 25 setup |

---

## 9. Security Precautions & Troubleshooting

### Security Precautions
- Keep `.env` untracked (enforced by `.gitignore`).
- Never hardcode JWTs, Telegram bot tokens, passwords, or chat IDs in workflow JSON or README files.
- Keep `127.0.0.1:5678:5678` localhost-bound in development; do not expose the editor to the public internet.
- If a JWT is ever exposed, rotate `JWT_SECRET` (SupportDesk uses stateless `HS256` tokens with no server-side revocation list) and recreate only the `api` container (`docker compose --env-file .env up -d --no-deps --force-recreate api`).
- Keep `supportdesk_n8n_data` intact — never lose or rotate `N8N_ENCRYPTION_KEY` without backing up credentials first.

### Troubleshooting
- **n8n cannot reach `localhost:5001`**: Inside Docker, `localhost` refers to the n8n container itself. Use `http://host.docker.internal:5001` instead.
- **HTTP `401` on `GET /api/v1/tickets`**: The JWT may be expired (default `1d`) or invalidated after a `JWT_SECRET` rotation. Re-authenticate via `POST /api/v1/auth/login` and update the n8n `Bearer Auth` credential.
- **HTTP `429` on `/api/v1/auth/login`**: Login rate limit (5 attempts / 15 minutes per IP) was hit. Wait 15 minutes and reuse the saved Bearer token credential.
- **Webhook test URL returns `404`**: Click **Execute workflow** in n8n before calling `/webhook-test/<path>`, or activate the workflow to use `/webhook/<path>`.
- **Non-blocking startup deprecation notices**: n8n `3.7.4` logs deprecations for `WEBHOOK_URL` (use `N8N_WEBHOOK_URL`) and internal task runner mode (use external task runners in production). Python 3 is not installed in the image (only affects internal Python task runners).


---

## Day 26 — `[SD] 02 Daily digest` (Automated Daily Ticket Digest)

### 1. Day 26 Objective
Automatically fetch all SupportDesk tickets via authenticated paginated API requests every morning at **09:00 `Asia/Kolkata`**, compute accurate operational KPIs, guard against duplicate runs, generate a report (local CSV fallback ready for Google Sheets), and produce a formatted HTML email digest (mock preview fallback ready for SMTP).

### 2. Workflow File & Architecture
- Exported sanitized workflow: [`02-daily-digest.json`](./02-daily-digest.json) (`"active": false`, 19 nodes)
- Flow:
  1. `Schedule Trigger` (`0 9 * * *`, `Asia/Kolkata`)
  2. `Init Digest Run` (generates `runId`, `reportTimestamp`, `reportDate`, `apiBaseUrl`, `page=1`, `limit=100`, `maxPages=50`)
  3. `Fetch Tickets Page` (`GET {{ $json.apiBaseUrl }}/tickets?page={{ $json.page }}&limit={{ $json.limit }}&sortBy=createdAt&sortOrder=asc`, `httpBearerAuth` placeholder, `onError: stopWorkflow`)
  4. `Validate API Response` → false branch calls `Fail: Invalid API Response` (`Stop and Error`)
  5. `Pagination Collector` (accumulates pages, deduplicates across shifting pages, enforces `maxPages` loop guard, verifies completeness)
  6. `If More Pages` → loops back to `Fetch Tickets Page` until `page >= totalPages`
  7. `If Empty Dataset` → bypasses Split Out/Filter/Aggregate cleanly when `total === 0` so zero counts are returned without failure
  8. `Split Out Tickets` → `Filter Valid Tickets` (non-empty string `id`) → `Aggregate Tickets`
  9. `Calculate KPIs & Build Digest` (single commented JavaScript `Code` node)
  10. `Duplicate Run Check` → `If Duplicate Run` → `Skip Duplicate Run` (`noOp`)
  11. `Prepare Local CSV Row` (14 columns) → `Convert to CSV (Sheets Fallback)`
  12. `Mock Email Digest Output` (`deliveryStatus: "MOCK_NOT_SENT"`, recipient `test-digest@supportdesk.example`)
  13. `Record Completed Run ID` (marks `runId` processed **only after** report preparation succeeds; bounded history of 100 run IDs)

### 3. API Endpoint, Authentication & Pagination
- **Base URL from n8n container**: `http://host.docker.internal:5001/api/v1`
- **Endpoint**: `GET /api/v1/tickets` (returns `{ data: Ticket[], error: null, meta: { pagination: { page, limit, total, totalPages } } }`)
- **Authentication**: n8n **Bearer Auth** credential (`SupportDesk Agent JWT`, placeholder ID in export — never commit real tokens). Use an `AGENT` or `ADMIN` JWT so all tickets are visible.
- **Error Handling**: `onError: "stopWorkflow"` fails loudly on HTTP `401`, `403`, `404`, `429`, and `500` so no partial report or false success email is ever generated.
- **Pagination**: Starts at `page=1`, `limit=100` (API max allowed by `listTicketsQuerySchema`). Continues until `currentPage >= totalPages`, guards against infinite loops at `maxPages=50`, and throws if `total > 0` yet `0` tickets were collected.

### 4. KPI Definitions & Actual Prisma Schema
Actual PostgreSQL table (`apps/api/prisma/schema.prisma`):
- Table: `tickets` (`@@map("tickets")`)
- Columns: `id` (UUID), `status` (`ticket_status` enum), `priority` (`ticket_priority` enum), `"createdAt"` (`timestamptz`, **camelCase**)
- Status values in DB vs API JSON:
  - DB: `'open'`, `'in_progress'`, `'waiting_on_customer'`, `'resolved'`, `'closed'`
  - API JSON: `OPEN`, `IN_PROGRESS`, `WAITING_ON_CUSTOMER`, `RESOLVED`, `CLOSED`
  - The Code node normalizes status with `.trim().toLowerCase()`.
- **Oldest Open Ticket**: Evaluates **only** tickets with normalized status `'open'` and a finite parseable `createdAt`. Returns `{ id, createdAt, ageHours, ageDays }` relative to `reportTimestamp`, or `null` when no open tickets exist.
- **Note on `WAITING_ON_CUSTOMER`**: `statusCounts` and the HTML email explicitly include `waiting_on_customer`. The 14-column CSV matches the required Day 26 sheet spec (`Open`, `In Progress`, `Resolved`, `Closed`), so `Total Tickets` may exceed the sum of those 4 columns when `WAITING_ON_CUSTOMER` tickets exist.

### 5. Google Sheets & Email Status (Fallback Mode)
- **Google Sheets**: OAuth/service-account credentials are **not configured** in this environment. The workflow uses a **local CSV fallback** (`Prepare Local CSV Row` + `Convert to CSV (Sheets Fallback)`). Sample output: [`reports/sample-daily-digest.csv`](./reports/sample-daily-digest.csv).
  - To enable live Google Sheets later, replace `Convert to CSV (Sheets Fallback)` with a **Google Sheets → Append Row** node targeting a sheet with the 14 columns (`Run ID`, `Report Date`, `Timestamp`, `Total Tickets`, `Open`, `In Progress`, `Resolved`, `Closed`, `P1`, `P2`, `P3`, `P4`, `Oldest Ticket ID`, `Oldest Ticket Age`), keeping `Duplicate Run Check` upstream.
- **Email**: SMTP credentials are **not configured** in this environment. The workflow generates a **mock HTML email preview** (`deliveryStatus: "MOCK_NOT_SENT"`). Sample output: [`reports/sample-daily-digest-email.html`](./reports/sample-daily-digest-email.html). No emails were delivered.

### 6. Independent SQL Verification Queries
Full script: [`sql/verify-daily-digest.sql`](./sql/verify-daily-digest.sql)

```bash
docker exec -i supportdesk-db psql -U supportdesk_user -d supportdesk \
  < automation/n8n/sql/verify-daily-digest.sql
```

**Live Execution Result (2026-12-28 against `supportdesk-db`, `reportTimestamp = 2026-12-28T03:30:00.000Z`) — EXACT MATCH:**

| KPI | Live PostgreSQL SQL | Live API (`3` pages) + KPI Code Node | Match |
|---|---|---|---|
| `totalTickets` | `50` | `50` | ✅ |
| `open` | `12` | `12` | ✅ |
| `in_progress` | `10` | `10` | ✅ |
| `waiting_on_customer` | `8` | `8` | ✅ |
| `resolved` | `10` | `10` | ✅ |
| `closed` | `10` | `10` | ✅ |
| `P1` / `P2` / `P3` / `P4` | `5` / `11` / `24` / `10` | `5` / `11` / `24` / `10` | ✅ |
| `oldestOpenTicket.id` | `00000002-0000-0000-0000-000000000001` | `00000002-0000-0000-0000-000000000001` | ✅ |
| `oldestOpenTicket.createdAt` | `2026-11-20T05:13:40.611Z` | `2026-11-20T05:13:40.611Z` | ✅ |
| `ageHours` / `ageDays` | `910.27` / `37.93` | `910.27` / `37.93` | ✅ |

### 7. Automated & Live Verification Results
Executed directly against the exact JavaScript Code nodes inside `02-daily-digest.json`:

```bash
node automation/n8n/tests/verify-daily-digest.mjs
```

| # | Scenario | Result | Evidence |
|---|---|---|---|
| 1 | Normal mixed dataset (incl. `WAITING_ON_CUSTOMER`) | **PASS** | `total=6`, `open=2`, `in_progress=1`, `waiting_on_customer=1`, `resolved=1`, `closed=1`, `oldestOpen=T-001 (72h / 3d)` |
| 2 | Empty dataset | **PASS** | `total=0`, all counts `0`, `oldestOpen=null`, empty-state HTML rendered |
| 3 | No open tickets | **PASS** | `total=3`, `open=0`, `oldestOpen=null` |
| 4 | Multiple API pages (3 pages + cross-page dedupe) | **PASS** | Collected 5 unique tickets (`A..E`), transient buffer cleared |
| 5 | Pagination infinite-loop guard | **PASS** | Threw explicit error at page `51` (`> maxPages 50`) |
| 6 | API response validation / failure guard (`401`/`500`) | **PASS** | `httpNode.onError=stopWorkflow`, validates `data`, `error === null`, pagination metadata |
| 7 | Duplicate `runId` check & record-after-write | **PASS** | First run `isDuplicate=false`, recorded after success, retry `isDuplicate=true` |
| 8 | Missing fields & invalid creation date / unknown status | **PASS** | `unknownStatus=1`, `unknownPriority=2`, invalid date safely ignored |

**Offline Code-Node Suite: 8/8 PASS.**
**Live Docker/API/SQL Verification: PASS** (Docker Desktop `29.8.2` running; all 6 SupportDesk containers healthy; `supportdesk-n8n` reaches `http://host.docker.internal:5001/health`; unauthenticated `GET /api/v1/tickets` returns `401`; 3-page authenticated pagination across 50 tickets matches PostgreSQL SQL 100%; `[SD] 02 Daily digest` imported into `supportdesk-n8n` as ID `IBEeF2FKfBXums1d`, kept inactive).

### 8. Known Limitations & Remaining Manual Steps
- Open **`[SD] 02 Daily digest`** (`IBEeF2FKfBXums1d`) in the n8n UI (`http://localhost:5678`), select your existing encrypted **Bearer Auth** credential on the `Fetch Tickets Page` node (replacing the `REPLACE_WITH_LOCAL_CREDENTIAL_ID` placeholder), and run one manual canvas execution to confirm green nodes end-to-end before considering activation.
- Google Sheets and SMTP integrations remain in safe fallback mode (local CSV / mock HTML preview `MOCK_NOT_SENT`) until authorized credentials are provisioned.


---

## Day 27 — n8n Reliability & Automated SLA Escalation

### 1. Day 27 Objectives
Implement automated, idempotent, retry-safe SLA escalation and centralized error handling across all three SupportDesk n8n workflows using free local n8n Community Edition (`3.7.4`).

### 2. Workflows Created / Updated (all `"active": false` until approved)

| Workflow | ID | File | Purpose |
|---|---|---|---|
| **`[SD] 03 SLA escalation`** | `sdSlaEscalD27001` | [`03-sla-escalation.json`](./03-sla-escalation.json) | Runs every 15 min (`*/15 * * * *`, `Asia/Kolkata`). Detects unresolved, unassigned, overdue tickets; routes `P1` → `lead-test-destination` and `P2` → `team-test-channel` via **Switch** node; calls `[SD] Notify`; posts internal `escalated` comment (`isInternal: true`). |
| **`[SD] Notify`** | `sdNotifyWfD27001` | [`sd-notify.json`](./sd-notify.json) | Reusable sub-workflow validating `recipient` (strict approved test allowlist), `notificationType`, `message`, `sourceWorkflow`, optional `ticketId`. Redacts secrets before mock dispatch. |
| **`[SD] Error Handler`** | `sdErrorHdrD27001` | [`sd-error-handler.json`](./sd-error-handler.json) | `Error Trigger` workflow wired as `settings.errorWorkflow` on Workflows 1, 2, and 3. Sanitizes tokens/emails/passwords and dispatches via `[SD] Notify` (`error-test-channel`). |
| **`SupportDesk - Webhook API Integration`** *(updated)* | `gkwuOCen405Y7Gom` | [`workflows/supportdesk-webhook-api-integration.json`](./workflows/supportdesk-webhook-api-integration.json) | Wired to call `[SD] Notify` on both urgent & standard paths and linked to `[SD] Error Handler`. |
| **`[SD] 02 Daily digest`** *(updated)* | `IBEeF2FKfBXums1d` | [`02-daily-digest.json`](./02-daily-digest.json) | Wired to call `[SD] Notify` (`digest-test-channel`) before `Record Completed Run ID` and linked to `[SD] Error Handler`. |

### 3. SLA Policy & Deadline Calculation
- **Primary source**: Reuses actual `ticket.slaDueAt` whenever present (`slaSource: "TICKET_SLA_DUE_AT"`).
- **Test-only fallback** (documented, does **not** alter production business rules — seeded tickets currently have `slaDueAt = NULL`):
  - `P1`: `createdAt + 2h`
  - `P2`: `createdAt + 8h`
  - `P3`: `createdAt + 24h`
  - `P4`: `createdAt + 72h`
  - Marked explicitly as `slaSource: "TEST_POLICY_FALLBACK"`.
- **Eligibility**: Unresolved (`status` not in `resolved`/`closed`) **AND** unassigned (`assigneeId == null`) **AND** overdue (`deadline < reportTimestamp`).
- **Priority routing (`Switch` node)**: `P1` → `lead-test-destination`, `P2` → `team-test-channel`, `P3`/`P4`/other → skipped.
- **Privacy**: Notifications emit only `ticketId`, `priority`, `slaDeadline`, `overdueDuration`, and `escalationReason` — zero customer names, emails, or ticket descriptions.

### 4. Durable PostgreSQL Idempotency
SQL migration: [`sql/day27-escalation-events.sql`](./sql/day27-escalation-events.sql) (applied to `supportdesk-db`).

- Table: `escalation_events`
- Logical unique key: **`UNIQUE (ticket_id, escalation_event_type)`** + `UNIQUE (idempotency_key)`
- Atomic claim pattern:
  ```sql
  INSERT INTO escalation_events (...) VALUES (...)
  ON CONFLICT (ticket_id, escalation_event_type) DO NOTHING
  RETURNING *;
  ```
- Tracks **`notification_status`** (`PENDING`, `SENT`, `FAILED`, `AMBIGUOUS`) independently from **`comment_status`** (`PENDING`, `CREATED`, `FAILED`, `SKIPPED`), with partial index `idx_escalation_events_pending_comment` to retry failed internal comments **without** resending notifications.
- **Delivery guarantee limitation**: Uses at-least-once / ambiguous-delivery semantics (if a network timeout occurs after the provider accepts a notification but before the response returns, the status should be recorded as `AMBIGUOUS`). It does **not** claim mathematically guaranteed exactly-once delivery.

### 5. Retry & Error Handling Policy
- **Bounded retries**: `retryOnFail: true`, `maxTries: 3`, `waitBetweenTries: 2000` (2s) on `Fetch Tickets Page` and `Post Internal Escalated Comment`.
- **Fail fast**: `onError: "stopWorkflow"` on `Fetch Tickets Page` so `401`/`403`/`400`/`422`/malformed responses trigger `[SD] Error Handler` cleanly without generating false escalations or partial state.
- **No customer replies**: Escalation comments strictly set `isInternal: true`.

### 6. Day 27 Test Matrix Results (`RUN_DB_TESTS=1 node automation/n8n/tests/verify-day27-sla.mjs`)

| ID | Test Scenario | Result | Evidence |
|---|---|---|---|
| T1 | Overdue unassigned P1 | **PASS** | Routes to `lead-test-destination`, `overdue=180m`, zero PII |
| T2 | Overdue unassigned P2 | **PASS** | Routes to `team-test-channel`, `overdue=120m`, `TEST_POLICY_FALLBACK` |
| T3 | Non-overdue ticket | **PASS** | `candidates=0` |
| T4 | Assigned ticket | **PASS** | `candidates=0` |
| T5 | Resolved & closed tickets | **PASS** | `candidates=0` |
| T6 | Unapproved recipient rejection | **PASS** | `[SD] Notify` returns `REJECTED_INVALID_INPUT` |
| T7 | Retry policy & internal comment | **PASS** | `maxTries=3`, `onError=stopWorkflow`, `isInternal: true` |
| T8 | WF1–WF3 integration check | **PASS** | All 3 wired to `sdNotifyWfD27001` & `sdErrorHdrD27001` |
| T9 | Error Handler secret redaction | **PASS** | Bearer JWT, password, token, and email redacted |
| T10 | Live PostgreSQL atomic idempotency | **PASS** | Atomic claim succeeded once, duplicate blocked (`INSERT 0 0`), comment-only retry verified, test row cleaned up |

**Day 27 Suite: 10/10 PASS.**  
**Day 26 Regression (`verify-daily-digest.mjs`): 8/8 PASS.**  
**Live 51-ticket API SLA evaluation**: `overdueUnassigned=11` (`P1: 2`, `P2: 4`, `P3: 4`, `P4: 1`) — matches PostgreSQL `GROUP BY` query 100%.

### 7. Known Limitations
- `[SD] Notify` currently runs in safe local mock mode (`MOCK_SENT_TEST_CHANNEL`) because live SMTP / Google Sheets credentials are not provisioned.
- All workflows remain `"active": false` until final scheduling approval and manual local credential linking (`SupportDesk Agent JWT` on `03-sla-escalation.json` in the n8n UI).
- Live n8n canvas `Error Trigger` firing requires activating the workflow or triggering via n8n UI (workflows intentionally kept inactive here).
