# SupportDesk — Day 24: Week 4 Review & Retrospective

**Review Date:** 2026-12-09
**Branch:** `feat/day-21-redis-health-logging` (`HEAD` at `06f16dc`)
**Focus:** Software Testing, QA Automation, Docker Containerization, CI/CD, and Render Staging

---

## 1. Week 4 Summary (Days 19–24)

| Day | Topic | Status |
| :--- | :--- | :--- |
| **Day 19** | Manual API Testing using Postman | **Completed** — Audited 23+ endpoints, documented inventory, bug reports, and evidence |
| **Day 20** | Automated API Testing using Newman | **Completed** — Added JS assertions, chaining, sanitized local environment, Newman CLI & HTML Extra reports, plus Postman Desktop sign-off |
| **Day 21** | GitHub Actions CI Pipeline | **Completed** — Refined `.github/workflows/ci.yml` (`build-and-typecheck` + `docker-verification`) and fixed `apps/web/Dockerfile` (`prisma-gen` stage) |
| **Day 22** | Docker Containerization | **Completed** — Audited monorepo Docker architecture, resolved port `5000` → `5001` macOS Control Center conflict, aligned `SettingsPage` to `PostgreSQL 16 (Prisma 7)` |
| **Day 23** | AWS Readiness Audit & Cost Assessment | **Completed (Local & Audit Only)** — Hardened `docker-compose.prod.yml`, Nginx `/api/` + HTTPS template, Express `trust proxy = 1`; audited AWS account (`$0` credit, `$1.00` zero-spend budget) and deferred AWS provisioning |
| **Day 24** | Render Continuous Deployment | **Implemented (Verification Pending)** — Audited staging services, created `.github/workflows/cd.yml`, `postman/SupportDesk-Staging-Smoke.postman_collection.json`, SOP, and Week 4 Review; GitHub Secrets setup, `main` merge, and live Newman CD run remain pending |

---

## 2. Technical Accomplishments

- **API Testing & Automated Assertions:** Built deterministic Postman/Newman suites covering status codes, response times, `{ data, error, meta }` schemas, RBAC boundaries, and dynamic token/ID chaining.
- **CI Workflow (`.github/workflows/ci.yml`):** Least-privilege `contents: read`, Node `22` dual-lockfile caching, backend/frontend typechecks & builds, and Docker image verification.
- **Docker Configuration:** Multi-stage non-root `apps/api/Dockerfile` (with Prisma `.js` ESM import fix), 3-stage `apps/web/Dockerfile` (`prisma-gen` + `builder` + `nginx:1.27-alpine`), localhost-bound dev Compose, and zero-public-DB-port `docker-compose.prod.yml`.
- **Render Architecture:** Reused existing Free-tier Render services (`SupportDesk` Docker API, `supportdesk-web` Static Site, `supportdesk-db` Postgres 16, `supportdesk-redis` Key Value) verified manually end-to-end.
- **GitHub Actions CD Workflow (`.github/workflows/cd.yml`):** Automated `validate` → `deploy-render` (Render REST API trigger + `live` status polling + `/health` check) → `smoke-tests` pipeline with `cancel-in-progress: false`.
- **Postman Staging Smoke Collection:** Lightweight 7-request `v2.1.0` suite (`postman/SupportDesk-Staging-Smoke.postman_collection.json`) using dynamic registration emails and 1 login call to respect production rate limits.

---

## 3. Challenges and Difficulties

1. **AWS Free-Credit & Billing Limitations:** AWS account `779846801686` had `$0` promotional credits, an active `$1.00` `My Zero-Spend Budget`, and no confirmed 12-month EC2/RDS Free Tier quotas, blocking cloud provisioning on AWS.
2. **Switch to Render:** Pivoted staging deployment to Render's Free tier. Required adapting frontend deployment from `apps/web/Dockerfile` (whose `nginx.conf` targets Docker Compose DNS `http://api:5000`) to a Render Static Site (`apps/web/dist`) with SPA rewrite rules and matching `CORS_ORIGIN`.
3. **Redis Compatibility Verification:** Verified `ioredis` + `rate-limit-redis` work against Render Key Value (`GET /health` `redis: up 4ms` and `POST /api/v1/auth/login`), while noting `allkeys-lru` eviction risk on Free tier.
4. **Persistent Database & Free-Plan Limitations:** Render Free Web Services sleep after 15 minutes (`~30–60s` cold start) and Free PostgreSQL expires after 30 days. Also caught and fixed a missing Prisma migration (`User.isActive`, `06f16dc`) and `apps/api/Dockerfile` Prisma `.ts`/`.js` ESM resolution bug (`6ef967e`).
5. **Branch Alignment:** Development occurred on `feat/day-21-redis-health-logging`, whereas `cd.yml` triggers on `main`; merging to `main` and aligning Render's tracked branch remain required before automated CD runs.
6. **Deployment Automation & Rollback Concerns:** Plain Deploy Hooks are fire-and-forget and can cause `/health` polling to hit an old container. Using Render's REST API deploy ID polling solves this, while DB rollbacks still require careful snapshot/backup discipline.
7. **Smoke-Test Data Creation:** Registering a smoke user and creating a ticket writes real records into `supportdesk-db` on every CD run (because no `DELETE /users` or comment-cleanup endpoint exists for self-cleanup).

---

## 4. Technical Assessment Questions (15 Q&A)

1. **What is the difference between CI and CD?**
   CI (Continuous Integration, `.github/workflows/ci.yml`) validates every push/PR via typechecks, builds, and Docker image checks; CD (Continuous Deployment, `.github/workflows/cd.yml`) automatically deploys validated commits on `main` to Render staging and runs post-deploy smoke tests.
2. **How does GitHub Actions orchestrate jobs and secrets?**
   Workflows define `jobs` linked with `needs:` (`validate` → `deploy-render` → `smoke-tests`) and inject sensitive values via `${{ secrets.* }}` environment variables without exposing them in logs or code.
3. **Why does SupportDesk use multi-stage Dockerfiles?**
   `apps/api/Dockerfile` compiles TypeScript in `builder` and copies only `dist/`, production `node_modules`, and Prisma artifacts into a non-root `node:22-alpine` `runner`; `apps/web/Dockerfile` builds static assets in `builder` and serves only `dist/` via `nginx:1.27-alpine`.
4. **Why did we deploy `supportdesk-web` as a Render Static Site instead of using `apps/web/Dockerfile`?**
   `apps/web/nginx.conf` proxies `/api/` to `http://api:5000` (Docker Compose DNS). On Render, a Static Site serves `apps/web/dist` globally for `$0/month` with a `/* -> /index.html` rewrite and calls `VITE_API_BASE_URL` directly.
5. **What is Newman and how does it fit into CD?**
   Newman is Postman's CLI runner (`newman run ...`). In `cd.yml`'s `smoke-tests` job, it executes `SupportDesk-Staging-Smoke.postman_collection.json` headlessly and exports a JSON report for `$GITHUB_STEP_SUMMARY`.
6. **Why create a separate staging smoke collection instead of running the full Day 20 collection in CD?**
   The full collection uses static emails and 4 logins (risking `409 Conflict` and `429` rate limits on repeated runs), whereas `SupportDesk-Staging-Smoke` tests core availability, DB/Redis health, auth, and ticket CRUD using dynamic emails and 1 login.
7. **Why use the Render REST API instead of a plain Deploy Hook in `cd.yml`?**
   `POST /v1/services/{id}/deploys` returns a `deploy.id` so `cd.yml` can poll `GET .../deploys/{deployId}` until `status === "live"` (or fail on `build_failed`), preventing smoke tests from hitting an old container.
8. **What does `GET /health` verify vs. `GET /health/live`?**
   `/health` actively tests PostgreSQL (`SELECT 1`) and Redis (`PING`), returning `200` only when both are `up` (`503` otherwise); `/health/live` only checks whether the Node process is responsive.
9. **How are environment variables and secrets kept safe across local, CI, and Render?**
   `.env*` files are `.gitignore`d and `.dockerignore`d, placeholders live in `.env.example` / `.env.production.example`, CI uses dummy `DATABASE_URL` values for `prisma generate`, and production secrets live only in Render and GitHub Secrets.
10. **How are Prisma database migrations handled during deployment?**
    `apps/api/docker-entrypoint.sh` runs `npx prisma migrate deploy` on startup when `AUTO_MIGRATE=true`, so migrations apply automatically during the backend deploy before `node dist/server.js` starts.
11. **Why is Redis required in production on SupportDesk?**
    `apps/api/src/config/redis.ts` enforces `RedisStore` for `loginRateLimiter` when `NODE_ENV=production`, and `GET /health` requires Redis `PING` to return `up`.
12. **How do you roll back a bad Render deployment?**
    Use Render Dashboard **Deploys → Rollback to this deploy** (or redeploy a prior `commitId` via Render API) and restore a database backup if an incompatible migration was applied.
13. **What are the key Render Free-plan limitations affecting SupportDesk?**
    15-minute idle spin-down (`~30–60s` cold starts), 30-day Free PostgreSQL expiration, `allkeys-lru` RAM limits on Free Key Value, and no SSH shell or zero-downtime deploys.
14. **How do you troubleshoot a failed deployment on Render?**
    Check Render deploy build logs first (Docker/tsc errors), then runtime logs (`P1000`/`P1001`/`P2022` DB errors, `REDIS_URL`, `PORT`), then browser/CORS headers (`CORS_ORIGIN`, `VITE_API_BASE_URL`) and `/health`.
15. **What is smoke testing and what does it guarantee?**
    Smoke testing is a fast post-deployment sanity check verifying critical end-to-end paths (frontend load, `/health`, DB & Redis connectivity, auth, ticket create/read) so broken releases are caught immediately.

---

## 5. Weekly Retrospective

- **What went well:** Transitioned cleanly from manual Postman checks to automated Newman suites, repaired CI & Docker edge cases (`prisma-gen`, Prisma `.js` ESM imports, `User.isActive` migration, port `5001` conflict), and deployed SupportDesk live on Render.
- **What was challenging:** Navigating AWS `$0` credit billing constraints, Docker Compose vs. Render networking differences, and production `prisma migrate deploy` drift.
- **What was learned:** Always verify `prisma/migrations/` alongside `schema.prisma`, include `tsconfig.json` before `prisma generate` in Dockerfiles, and separate fire-and-forget deploy hooks from API-polled deploy pipelines.
- **Pending tasks:**
  1. Configure the 5 GitHub Secrets (`RENDER_API_KEY`, `RENDER_BACKEND_SERVICE_ID`, `RENDER_FRONTEND_SERVICE_ID`, `STAGING_API_URL`, `STAGING_WEB_URL`) — **Pending**.
  2. Obtain approval and run live Newman smoke tests against `https://supportdesk-homy.onrender.com` and `https://supportdesk-web-k5uc.onrender.com` — **Pending**.
  3. Merge `feat/day-21-redis-health-logging` (with Day 24 deliverables) into `main` and verify the first automated `cd.yml` run on `main` — **Pending**.
- **Improvements for Week 5:** Add automated cleanup/TTL for smoke-test records, re-enable full unit/integration test gates in CI when test DB fixtures are finalized, and add scheduled uptime pings or paid Render plan evaluation if needed for demos.
