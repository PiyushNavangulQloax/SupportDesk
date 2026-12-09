# SupportDesk — Day 24: Render Pre-CD Project Audit

**Audit Date:** 2026-12-09
**Git Branch:** `feat/day-21-redis-health-logging` (`HEAD` at `06f16dc`, synced with `origin/feat/day-21-redis-health-logging`)
**Working Tree:** Clean (`nothing to commit, working tree clean`)
**Deployment Target:** Render Staging (existing services; zero AWS resources used)

---

## 1. Git & Branch State

- **Active branch:** `feat/day-21-redis-health-logging`
- **Target CD branch:** `main` (`origin/main` exists; `feat/day-21-redis-health-logging` must be merged to `main` for `main`-triggered CD runs to fire)
- **Recent commits verified on `HEAD`:**
  - `06f16dc` — `fix(prisma): add missing migration for User.isActive column`
  - `6ef967e` — `fix(docker): copy tsconfig.json before npm ci so Prisma generates .js ESM imports`
  - `1fc147a` — `docs(aws): add readiness audit and cost risk register`
  - `3f75795` — `chore(deploy): prepare production Compose, Nginx/HTTPS templates, staging Postman env, and Day 23 docs`

---

## 2. Existing CI Configuration ([.github/workflows/ci.yml](../../.github/workflows/ci.yml))

- **Triggers:** `push` (`main`, `develop`, `feat/**`) and `pull_request` (`main`, `develop`)
- **Permissions:** Least-privilege `contents: read` (workflow and job level)
- **Concurrency:** `${{ github.workflow }}-${{ github.ref }}` with `cancel-in-progress: true`
- **Jobs:**
  1. `build-and-typecheck`: Node `22`, npm cache on `apps/api/package-lock.json` and `apps/web/package-lock.json`, backend `npm ci --legacy-peer-deps` (with placeholder `DATABASE_URL`), `npx prisma generate`, frontend `npm ci`, backend & frontend `typecheck` and production `build`.
  2. `docker-verification` (`needs: build-and-typecheck`): `docker compose config`, `docker build -t supportdesk-api:ci ./apps/api`, `docker build -t supportdesk-web:ci -f apps/web/Dockerfile .`.
- **Gap for Day 24:** No `.github/workflows/cd.yml` exists yet.

---

## 3. Repository, Build & Container Compatibility

- **Monorepo Layout:** No root `package.json`; independent apps in `apps/api/` (`supportdesk-api`) and `apps/web/` (`supportdesk-web`), plus `apps/mobile/` placeholder.
- **Backend ([apps/api/Dockerfile](../../apps/api/Dockerfile)):**
  - 2-stage `node:22-alpine` build; copies `tsconfig.json` before `npm ci --legacy-peer-deps` and executes `npx prisma generate && npm run build` so Prisma generates `.js` ESM imports cleanly.
  - Prunes dev dependencies while preserving `prisma@7.10.1` and `tsx@^4.23.15` for runtime migrations.
  - Runs as non-root `supportdesk` (`UID 1001`) on port `5000` via `docker-entrypoint.sh`.
- **Frontend ([apps/web/Dockerfile](../../apps/web/Dockerfile) vs. Render Static Site):**
  - `apps/web/nginx.conf` uses `proxy_pass http://api:5000;` for Docker Compose bridge DNS. On Render, there is no `api` DNS hostname unless configured on a private network with that exact service name, so Render deploys `apps/web` as a **Static Site** (`apps/web/dist`) with SPA rewrite `/* -> /index.html` and build-time `VITE_API_BASE_URL`.
- **Available Scripts:**
  - Backend: `typecheck`, `build`, `start`, `seed`, `postinstall` (`prisma generate`), `test:node`, `test:jest`, `test`
  - Frontend: `typecheck`, `build`, `test` (`vitest run`), `preview`
  - CLI verification: `newman@6.2.3` installed locally (`/opt/homebrew/bin/newman`)

---

## 4. Existing Render Services Inventory (Staging)

Verified live during Day 23 setup:

| Service Name | Render Type | Region / Runtime | Live URL / Role |
| :--- | :--- | :--- | :--- |
| **`SupportDesk`** | Web Service | Oregon (`Docker`, `apps/api/Dockerfile`) | `https://supportdesk-homy.onrender.com` |
| **`supportdesk-web`** | Static Site | Global (`apps/web/dist`) | `https://supportdesk-web-k5uc.onrender.com` |
| **`supportdesk-db`** | Render PostgreSQL | Oregon (PostgreSQL 16) | Managed database (`DATABASE_URL` internal) |
| **`supportdesk-redis`** | Render Key Value | Oregon (`allkeys-lru` cache) | Managed Redis (`REDIS_URL` internal) |

---

## 5. Database, Redis & Health Dependencies

- **Database Migrations:**
  - Migrations live in `apps/api/prisma/migrations/` (`20261106043616_init`, `20261205000000_add_user_is_active`).
  - `apps/api/docker-entrypoint.sh` executes `npx prisma migrate deploy` automatically on container boot when `AUTO_MIGRATE=true` and `DATABASE_URL` is present.
- **PostgreSQL & Redis Runtime Coupling:**
  - PostgreSQL (`apps/api/src/config/database.ts`): Prisma 7 + `@prisma/adapter-pg` + `pg.Pool`.
  - Redis (`apps/api/src/config/redis.ts`): `ioredis` (`lazyConnect: true`, `enableReadyCheck: true`, `maxRetriesPerRequest: 3`) + `rate-limit-redis`. In `NODE_ENV=production`, `loginRateLimiter` **strictly requires Redis** (`RedisStore`, max `5` login attempts per `15` minutes per IP behind `trust proxy = 1`).
  - Verified live on Render: `GET https://supportdesk-homy.onrender.com/health` returned `200 OK` (`database: up`, `redis: up`, `4ms` latency), and `POST /api/v1/auth/login` passed through `RedisStore` cleanly.
- **Health Endpoints:**
  - Backend: `GET /health` (200 only when both PostgreSQL and Redis are `up`; 503 otherwise), `GET /health/live` (200 process liveness), `GET /health/ready` (readiness).
  - Frontend: `GET /` (200 HTML on Static Site; `/healthz` in `apps/web/nginx.conf` for Docker).

---

## 6. Environment Variables (Names Only — Zero Secrets Exposed)

- **Backend (`apps/api/src/config/env.ts`):**
  - Required: `DATABASE_URL`, `JWT_SECRET` (≥ 32 chars), `TEST_DATABASE_URL` (`NODE_ENV=test` only)
  - Production/Runtime: `NODE_ENV`, `PORT` (`5000`), `REDIS_URL`, `JWT_EXPIRES_IN`, `CORS_ORIGIN` (`https://supportdesk-web-k5uc.onrender.com`; `*` forbidden in production), `LOG_LEVEL`, `AUTO_MIGRATE`, `AUTH_RATE_LIMIT_MAX` (locked to `5` in production), `GEMINI_API_KEY` (optional), `AI_MODEL`, `AI_MAX_OUTPUT_TOKENS`
- **Frontend (`apps/web`):** `VITE_API_BASE_URL` (`https://supportdesk-homy.onrender.com/api/v1`)

---

## 7. Postman Assets Audit

- `postman/SupportDesk-API.postman_collection.json` (`28` requests across 5 folders)
- `postman/SupportDesk-Staging.postman_environment.json` (`17` variables, placeholder `baseUrl`, blank secrets)
- `postman/SupportDesk-Local.postman_environment.json` & `docs/qa/postman/SupportDesk-Local-Environment.json`
- **Gap for CD Smoke Tests:** The full `SupportDesk-API.postman_collection.json` runs 4 logins and uses static customer registration emails (`jane.customer@example.com`, `bob.customer@example.com`) that fail with `409 Conflict` on repeated runs against a persistent database, and multiple consecutive runs within 15 minutes can saturate the 5-attempt/15-min production `loginRateLimiter`. A dedicated smoke collection (`postman/SupportDesk-Staging-Smoke.postman_collection.json`) is needed.

---

## 8. Identified Deployment Risks

1. **Free-plan Cold Starts:** Render Free Web Services sleep after 15 minutes of inactivity (`~30–60s` cold start on first request). CD smoke tests must wait/retry `GET /health` before executing Newman.
2. **Production Login Rate Limit (`5` attempts / 15 min):** Repeated CD runs from shared GitHub Actions runner IPs or multiple logins in a smoke suite can trigger `429 TOO_MANY_REQUESTS`. Smoke tests should use dynamic timestamped registration (which returns an `accessToken` directly without consuming `/login` quota, or at most 1–2 `/login` calls).
3. **Render Free PostgreSQL Expiration & Key Value Eviction:** Render Free PostgreSQL databases have a limited lifespan (30 days on Render's free tier) and Free Key Value uses `allkeys-lru` with limited memory.
4. **Git Branch Synchronization:** `.github/workflows/cd.yml` triggers on `main`, so `feat/day-21-redis-health-logging` must be merged to `main` (and Render's branch setting on `SupportDesk` and `supportdesk-web` updated to `main` if switching from `feat/day-21-redis-health-logging`).
5. **Deploy Hook Blindness vs. Render API Polling:** A plain Deploy Hook triggers a build asynchronously without returning a deploy ID, so polling only `/health` could pass against the *previous* running instance before the new build finishes. Using Render API (`RENDER_API_KEY` + `RENDER_SERVICE_ID`) or verifying build/deploy completion avoids false-positive smoke tests.
