# SupportDesk — Day 23: Postman Staging Guide

> **Execution Status:** **NOT EXECUTED AGAINST STAGING** — No staging server or AWS environment exists yet (`$0` AWS promotional credit / billing approval pending). Only JSON syntax and variable alignment were validated locally.

---

## 1. Staging Environment File

Created sanitized staging environment file:
- **Path:** `postman/SupportDesk-Staging.postman_environment.json`
- **Name:** `SupportDesk - Staging Environment`
- **Base URL placeholder:** `https://staging-api.example.com`
- **Secret Hygiene:** All tokens (`accessToken`, `customerToken`, `customerBToken`, `agentToken`, `adminToken`) and credentials (`testPassword`, `adminPassword`, `agentPassword`) are empty strings (`""`) of type `secret` where appropriate. Zero real credentials or JWTs are committed.

---

## 2. Collection Coverage & Alignment

SupportDesk currently maintains two Postman collections in the repository:

1. **`postman/SupportDesk-API.postman_collection.json` (`SupportDesk REST API` — 28 requests)**
   - Covers:
     - `1. Health & Documentation` (`GET /health`, `/docs/`, `/docs/openapi.json`)
     - `2. Authentication & Perimeter Security` (Register/Login Customer A & B, Login Agent, Login Admin, `401` Unauthorized)
     - `3. Ticket Operations & Ownership Isolation` (Create, List, Get by ID, Update, `403` RBAC, `404` anti-enumeration)
     - `4. Advanced Querying (Agent / Admin)` (Pagination, Status/Priority filters, Search, Sorting, `400` validation)
     - `5. Comments API & Visibility Boundaries` (Public comments, `403` internal note boundary, Agent internal note, `404` anti-enumeration)
   - Uses variables: `{{baseUrl}}`, `{{customerToken}}`, `{{customerBToken}}`, `{{agentToken}}`, `{{ticketId}}`, `{{customerBTicketId}}` (all present in `SupportDesk-Staging.postman_environment.json`).

2. **`docs/qa/postman/SupportDesk API Testing – Day 20 Automated Suite/` (7-folder Day 20 suite — 38 requests / 125 assertions)**
   - Covers all **6 functional API domains** plus Health & Docs:
     - `1. Authentication`
     - `2. Users` (`GET /users`, `POST /users`, `GET /users/:id`, `PATCH /users/:id`, `PATCH /users/:id/status`, RBAC & validation errors)
     - `3. Tickets`
     - `4. Comments`
     - `5. AI Assistant` (`POST .../ai/suggest-reply`, `POST .../ai/categorize`)
     - `6. Audit Logs`
     - `7. Health & Documentation`
   - Uses variables: `{{baseUrl}}`, `{{accessToken}}`, `{{adminToken}}`, `{{agentToken}}`, `{{customerToken}}`, `{{userId}}`, `{{customerUserId}}`, `{{ticketId}}`, `{{commentId}}`, `{{testEmail}}`, `{{testPassword}}`, `{{adminEmail}}`, `{{adminPassword}}`, `{{agentEmail}}`, `{{agentPassword}}` (all included in `SupportDesk-Staging.postman_environment.json`).

---

## 3. Staging-Specific Execution Instructions (Once Staging Exists)

1. **Before running against staging:**
   - Replace `baseUrl` in Postman Current Value (or via `--env-var "baseUrl=https://<APPROVED_STAGING_DOMAIN>"`) — do **not** commit real internal URLs or credentials to Git.
   - Supply `adminEmail`, `adminPassword`, `agentEmail`, `agentPassword` via runtime Current Values or Newman `--env-var` flags.
   - **Note on Rate Limiting:** In staging/production (`NODE_ENV=production`), `loginRateLimiter` is strictly locked to **5 login attempts per 15 minutes per IP** (behind Nginx `trust proxy = 1`). Allow a 15-minute cooldown between repeated multi-login collection runs, or run 1 iteration per window.
2. **Validating JSON locally (without sending network requests):**
   ```bash
   node -e "JSON.parse(require('fs').readFileSync('postman/SupportDesk-Staging.postman_environment.json','utf8')); console.log('VALID_JSON');"
   ```
3. **Executing via Newman (only after staging deployment is live):**
   ```bash
   newman run postman/SupportDesk-API.postman_collection.json \
     -e postman/SupportDesk-Staging.postman_environment.json \
     --env-var "baseUrl=https://<APPROVED_STAGING_DOMAIN>" \
     --reporters cli,htmlextra \
     --reporter-htmlextra-skipSensitiveData
   ```
