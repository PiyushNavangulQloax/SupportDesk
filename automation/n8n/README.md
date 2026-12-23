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
