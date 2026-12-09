# SupportDesk — Day 23: Production Deployment Checklist

> **AWS Status:** `NOT CREATED — PENDING BILLING APPROVAL`. Use this checklist for local Docker pre-flight verification now, and for staging/production cutover once cloud resources and a domain are approved.

---

## 1. Pre-Deployment Configuration & Security
- [ ] **Git & Secrets Hygiene:** Confirmed `.env`, `.env.local`, and `.env.production` are excluded by `.gitignore` and `.dockerignore` (only `.env.example` / `.env.production.example` placeholders are committed).
- [ ] **Production Secrets Generated:** Created untracked `.env.production` with strong `JWT_SECRET` (`>= 32` chars, e.g., `openssl rand -hex 32`), strong `POSTGRES_PASSWORD`, and valid `DATABASE_URL`.
- [ ] **CORS Hardened:** Set `CORS_ORIGIN` to the exact HTTPS origin (`*` is rejected when `NODE_ENV=production`).
- [ ] **Frontend Build URL:** Set `VITE_API_BASE_URL=/api/v1` (when using Nginx `/api/` proxy) or the approved HTTPS API origin before building `supportdesk-web`.
- [ ] **DB & Redis Exposure:** Confirmed `docker-compose.prod.yml` binds **no** host ports for `postgres` or `redis` and binds `api` strictly to `127.0.0.1`.
- [ ] **Rate Limiter & Proxy:** Confirmed `NODE_ENV=production` locks `loginRateLimiter` to `5` attempts / 15 min and `app.set("trust proxy", 1)` matches the single Nginx hop.

## 2. Build & Pre-Flight Validation
- [ ] `docker compose --env-file .env.production -f docker-compose.prod.yml config --quiet` exits `0`.
- [ ] `npm --prefix apps/api run typecheck` and `npm --prefix apps/api run build` pass cleanly.
- [ ] `npm --prefix apps/web run typecheck` and `npm --prefix apps/web run build` pass cleanly.
- [ ] Docker images build cleanly (`apps/api/Dockerfile`, `apps/web/Dockerfile`).

## 3. Database Migration & Startup
- [ ] Pre-deployment database backup / RDS snapshot completed (for existing environments).
- [ ] Containers started without volume deletion:
  `docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build`
- [ ] Prisma migrations applied cleanly (`npx prisma migrate deploy` via `AUTO_MIGRATE=true` or manual `run --rm api`).
- [ ] Confirmed demo/test seed scripts were **NOT** executed against production.

## 4. Nginx Reverse Proxy & HTTPS *(Blocked Until Domain & Cert Approved)*
- [ ] Replaced `<STAGING_OR_PROD_DOMAIN>` in `infra/nginx/supportdesk.prod.conf`.
- [ ] Obtained valid TLS certificates (`/etc/letsencrypt/live/<DOMAIN>/fullchain.pem` & `privkey.pem`).
- [ ] Verified Nginx syntax (`sudo nginx -t`) and reloaded (`sudo systemctl reload nginx`).
- [ ] Verified HTTP (`:80`) redirects `301` to HTTPS (`:443`).
- [ ] Verified SSE streaming endpoint (`/api/v1/tickets/:id/ai/suggest-reply`) passes through Nginx without buffering (`proxy_buffering off`).
- [ ] Enabled `Strict-Transport-Security` header only after confirming valid TLS & renewal.

## 5. Post-Deployment Verification
- [ ] `docker compose ps` shows all services `running` / `healthy`.
- [ ] `GET /health` returns HTTP `200` (`database: up`, `redis: up`).
- [ ] `GET /healthz` returns HTTP `200 healthy`.
- [ ] `GET /api/v1/...` through Nginx returns expected API responses (no CORS or `502` errors).
- [ ] Container logs reviewed (`docker compose logs --tail=50`) — zero leaked secrets, passwords, or JWTs.
- [ ] Container restart resilience verified (`docker compose restart api` recovers to `healthy`).

## 6. Rollback Readiness
- [ ] Previous working Git tag / image digest documented before cutover.
- [ ] Rollback procedure verified (never run `docker compose down -v` during rollback).
