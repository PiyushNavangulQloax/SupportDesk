# SupportDesk — Day 24: Deploy to Staging Standard Operating Procedure (SOP)

**Document Version:** 1.0
**Last Updated:** 2026-12-09
**Target Platform:** Render Staging (replaces AWS due to `$0` promotional credit / billing constraints)
**CD Workflow:** `.github/workflows/cd.yml` (`SupportDesk CD (Render Staging)`)

> **Verification Status Notice:**
> - **Verified:** `.github/workflows/cd.yml` YAML & job graph, `apps/api/Dockerfile` build/Prisma ESM fix (`6ef967e`), `User.isActive` migration (`06f16dc`), manual Render deployment of `SupportDesk` (`https://supportdesk-homy.onrender.com`) & `supportdesk-web` (`https://supportdesk-web-k5uc.onrender.com`), `/health` (`database: up`, `redis: up`), and local JSON validation of `postman/SupportDesk-Staging-Smoke.postman_collection.json`.
> - **Pending Verification (Requires Execution After Approval/Setup):** Automated `cd.yml` execution on `main`, GitHub Secrets population, live Newman execution of `SupportDesk-Staging-Smoke.postman_collection.json`, and Render Dashboard rollback drill.

---

## 1. Purpose and Scope

This SOP defines the repeatable procedure for deploying SupportDesk from `main` to Render staging using GitHub Actions (`.github/workflows/cd.yml`), verifying health and database migrations, executing Newman smoke tests, troubleshooting failures, and rolling back safely.

---

## 2. SupportDesk Render Deployment Architecture

```mermaid
flowchart LR
    Main["GitHub main branch (push / workflow_dispatch)"] -->|"Validate Job"| Build["Typecheck + Build + API Docker Check"]
    Build -->|"Render REST API"| API["Render Web Service: SupportDesk (Docker)"]
    Build -->|"Render REST API"| Web["Render Static Site: supportdesk-web"]
    API -->|"Prisma 7 (AUTO_MIGRATE=true)"| DB["Render PostgreSQL: supportdesk-db"]
    API -->|"ioredis (RedisStore)"| Redis["Render Key Value: supportdesk-redis"]
    API -->|"/health (200) & Web / (200)"| Smoke["Newman Smoke Tests"]
```

---

## 3. Existing Render Services and Responsibilities

| Service Name | Render Type | Region / Plan | Public URL | Responsibility |
| :--- | :--- | :--- | :--- | :--- |
| **`SupportDesk`** | Web Service (Docker) | Oregon / Free | `https://supportdesk-homy.onrender.com` | Runs `apps/api/Dockerfile` on port `5000`; executes `prisma migrate deploy` on boot and serves `/api/v1/*`, `/health`, `/docs` |
| **`supportdesk-web`** | Static Site | Global / Free | `https://supportdesk-web-k5uc.onrender.com` | Serves `apps/web/dist` with SPA rewrite `/* -> /index.html` and build-time `VITE_API_BASE_URL` |
| **`supportdesk-db`** | Render PostgreSQL 16 | Oregon / Free | Internal only (`dpg-...-a`) | Primary relational store for users, tickets, comments, tags, attachments, audit logs |
| **`supportdesk-redis`** | Render Key Value | Oregon / Free | Internal only (`redis://red-...:6379`) | Distributed `loginRateLimiter` store and `/health` dependency (`allkeys-lru`) |

---

## 4. GitHub Actions CD Workflow Explanation (`.github/workflows/cd.yml`)

- **Triggers:** `push` to `main` and manual `workflow_dispatch`.
- **Concurrency:** `group: cd-render-staging`, `cancel-in-progress: false` (prevents aborting an active deployment mid-migration).
- **Permissions:** Least-privilege `contents: read` at workflow and job levels.
- **Jobs:**
  1. `validate`: Installs dependencies (`apps/api` with `--legacy-peer-deps` + placeholder `DATABASE_URL`, `apps/web` with `npm ci`), runs `npx prisma generate`, runs backend & frontend `typecheck` and `build`, and verifies `docker build -t supportdesk-api:cd ./apps/api`. *(No Jest/Vitest/Newman/Supertest runs here.)*
  2. `deploy-render` (`needs: validate`): Verifies required secrets, triggers & polls backend deploy until `live`, verifies `GET /health` (`database=up`, `redis=up`), triggers & polls frontend deploy until `live`, and verifies `GET /` (`200`).
  3. `smoke-tests` (`needs: deploy-render`): Installs `newman`, executes `postman/SupportDesk-Staging-Smoke.postman_collection.json` against `postman/SupportDesk-Staging.postman_environment.json`, and publishes pass/fail metrics to `$GITHUB_STEP_SUMMARY`.

---

## 5. GitHub Secrets Configuration *(Pending Repository Setup)*

Configure in **GitHub Repository → Settings → Secrets and variables → Actions**:

| Secret Name | Expected Value (Never Commit) |
| :--- | :--- |
| `RENDER_API_KEY` | Render API key (Bearer token for `api.render.com/v1`) |
| `RENDER_BACKEND_SERVICE_ID` | Render service ID for `SupportDesk` |
| `RENDER_FRONTEND_SERVICE_ID` | Render service ID for `supportdesk-web` |
| `STAGING_API_URL` | `https://supportdesk-homy.onrender.com` |
| `STAGING_WEB_URL` | `https://supportdesk-web-k5uc.onrender.com` |

---

## 6. Render API Deployment Process

`cd.yml` uses Render's REST API rather than fire-and-forget Deploy Hooks:
1. **Trigger:** `POST https://api.render.com/v1/services/${SERVICE_ID}/deploys` with `{"commitId":"${GITHUB_SHA}"}` → captures `.id`.
2. **Poll:** `GET https://api.render.com/v1/services/${SERVICE_ID}/deploys/${DEPLOY_ID}` every `15s`:
   - Backend timeout: `60 × 15s = 15 minutes`
   - Frontend timeout: `40 × 15s = 10 minutes`
   - Succeeds only on `status == "live"`; fails immediately on `build_failed`, `update_failed`, `pre_deploy_failed`, `canceled`, or `deactivated`.

---

## 7. Backend Deployment and Database Migrations

- Backend deploys **before** frontend and smoke tests.
- On container boot, `apps/api/docker-entrypoint.sh` checks `AUTO_MIGRATE=true` and `DATABASE_URL`, runs `npx prisma migrate deploy`, and then executes `node dist/server.js`.
- **Safeguard:** Do **not** run `prisma migrate deploy` or `prisma db push` independently inside GitHub Actions; keep `apps/api/prisma/migrations/` as the single migration source of truth.

---

## 8. Frontend Deployment

- `supportdesk-web` builds from repo root (blank Root Directory) using:
  `DATABASE_URL="postgresql://placeholder:placeholder@localhost:5432/placeholder" npm --prefix apps/api ci --legacy-peer-deps && npm --prefix apps/web ci && npm --prefix apps/web run build`
- Publishes `apps/web/dist` with `VITE_API_BASE_URL=https://supportdesk-homy.onrender.com/api/v1` and Rewrite rule `/* -> /index.html`.
- `SupportDesk` (`CORS_ORIGIN`) must remain set to `https://supportdesk-web-k5uc.onrender.com`.

---

## 9. Post-Deployment Health Verification

After `deploy-render` confirms `status == "live"`:
- Backend: `GET https://supportdesk-homy.onrender.com/health` must return HTTP `200` with `data.status === "ok"`, `data.checks.database.status === "up"`, and `data.checks.redis.status === "up"`.
- Frontend: `GET https://supportdesk-web-k5uc.onrender.com/` must return HTTP `200`.

---

## 10. Newman Smoke-Test Execution *(Pending Live Run)*

`cd.yml` runs (and developers can run manually only when approved):
```bash
newman run postman/SupportDesk-Staging-Smoke.postman_collection.json \
  -e postman/SupportDesk-Staging.postman_environment.json \
  --env-var "baseUrl=https://supportdesk-homy.onrender.com" \
  --env-var "webUrl=https://supportdesk-web-k5uc.onrender.com" \
  --reporters cli,json
```
Covers 7 requests (`GET /`, `GET /health`, `401` unauthenticated `/api/v1/tickets`, dynamic `POST /api/v1/auth/register`, `POST /api/v1/tickets`, `GET /api/v1/tickets/:id`, and 1 `POST /api/v1/auth/login`).

---

## 11. Deployment Success Criteria

A staging deployment is considered successful **only** when:
1. `validate` passes all typechecks, production builds, and API Docker build.
2. Both Render services report `status == "live"` for the target `commitId`.
3. `GET /health` returns HTTP `200` (`database: up`, `redis: up`) and frontend `/` returns `200`.
4. All Newman smoke-test requests and assertions pass with `0` failures.

---

## 12. Troubleshooting Common Deployment Failures

| Symptom | Likely Cause | Resolution |
| :--- | :--- | :--- |
| `P1001` / `P1000` on startup | Wrong/localhost `DATABASE_URL` or quotes around secret | Copy clean Internal Database URL from `supportdesk-db` into `SupportDesk` → Environment |
| `P2022` column does not exist | Schema modified without creating a Prisma migration | Generate & commit forward migration under `apps/api/prisma/migrations/` |
| `ERR_MODULE_NOT_FOUND` `.ts` in `dist/` | `prisma generate` ran without `tsconfig.json` | Fixed in `6ef967e` (`COPY tsconfig.json` before `npm ci` in `apps/api/Dockerfile`) |
| `GET /health` returns `503` | Postgres or Redis unreachable / cold-starting | Check `REDIS_URL` (`red-...:6379`) and `supportdesk-db` status |
| Frontend `Unable to connect` | `CORS_ORIGIN` mismatch or missing `/api/v1` in `VITE_API_BASE_URL` | Match `CORS_ORIGIN` exactly to `https://supportdesk-web-k5uc.onrender.com` (no trailing `/`) |
| `404` on `/login` refresh | Missing SPA rewrite rule | Add `/* -> /index.html [Rewrite]` in `supportdesk-web` → Redirects/Rewrites |
| `429 TOO_MANY_REQUESTS` in smoke | >5 `/login` calls within 15m from same IP | Smoke suite uses 1 login + dynamic registration; wait 15m before re-running |

---

## 13. Rollback Procedure *(Requires Verification Drill)*

1. Open **Render Dashboard → `SupportDesk` → Deploys** (and `supportdesk-web` if frontend changed).
2. Locate the last known-good `live` deploy and click **Rollback to this deploy** (or trigger `POST /v1/services/${SERVICE_ID}/deploys` with the previous `commitId`).
3. Verify `GET /health` returns `200` (`database: up`, `redis: up`) and `GET /` returns `200`.
4. If a bad database migration was applied, restore `supportdesk-db` from backup/snapshot rather than running destructive resets.

---

## 14. Database Backup and Recovery Considerations

- Render Free PostgreSQL does **not** include long-term automated point-in-time recovery and has a 30-day free-tier database lifespan.
- Take manual `pg_dump` backups via External Database URL (`?sslmode=require`) before risky migrations or free-tier expiration, and never run destructive resets on staging/production data.

---

## 15. Security and Secret Management

- Store `RENDER_API_KEY`, service IDs, and URLs in GitHub Secrets; never commit `.env`, `.env.production`, database URLs, or passwords.
- Production `env.ts` enforces `JWT_SECRET >= 32` chars, rejects `CORS_ORIGIN=*`, and locks `loginRateLimiter` to `5` attempts/15 min (`trust proxy = 1` in `app.ts`).
- `cd.yml` runs with `permissions: contents: read` and never prints secret values.

---

## 16. Render Free-Plan Limitations and Possible Charges

- **Free Web Service (`SupportDesk`):** Spins down after 15 minutes of inactivity (`~30–60s` cold start); no SSH shell or zero-downtime deploys (upgrading to Starter is `$7/month`).
- **Free PostgreSQL (`supportdesk-db`):** Limited storage/connections and expires after 30 days unless upgraded to a paid plan.
- **Free Key Value (`supportdesk-redis`):** Limited RAM with `allkeys-lru` eviction (may evict rate-limit keys under load).
- **Static Site (`supportdesk-web`):** `$0/month` within free bandwidth limits.
- **Cost Control:** Existing services remain on Free plans; **do not** upgrade plans or create paid services without explicit approval.
