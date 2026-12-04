# SupportDesk — Day 23: AWS Deployment Architecture (Planning Only)

> **CRITICAL BILLING & PROVISIONING STATUS:**
> **ALL AWS RESOURCES LISTED IN THIS DOCUMENT ARE `NOT CREATED — PENDING BILLING APPROVAL`.**
> Zero EC2, RDS, S3, NAT Gateway, ALB, Elastic IP, IAM, or CloudWatch resources have been provisioned or modified. All AWS CLI / deployment commands below are **documented for future execution only**.

---

## 1. Architecture Overview

SupportDesk is planned for containerized deployment behind an Nginx TLS reverse proxy on AWS, separating compute, relational persistence, cache, and object storage:

| Component | Proposed AWS Resource | Provisioning Status | Role in Architecture |
| :--- | :--- | :--- | :--- |
| **Compute / Containers** | Amazon EC2 (Docker + Compose) | **NOT CREATED — PENDING BILLING APPROVAL** | Hosts `supportdesk-web` (Nginx SPA + `/api/` proxy) and `supportdesk-api` (Node 22 Express + Prisma) |
| **Database** | Amazon RDS for PostgreSQL 16 | **NOT CREATED — PENDING BILLING APPROVAL** | Managed relational store (`DATABASE_URL`); replaces local `postgres:16-alpine` container when approved |
| **Cache / Rate-Limit** | Redis 7 (Container or ElastiCache) | **NOT CREATED — PENDING BILLING APPROVAL** | Distributed `loginRateLimiter` store & `/health` readiness dependency (`REDIS_URL`) |
| **Object Storage** | Amazon S3 (Private Bucket) | **NOT CREATED — PENDING BILLING APPROVAL** | Private storage for future ticket attachments (no public ACLs) |
| **Access Control** | AWS IAM Role + Instance Profile | **NOT CREATED — PENDING BILLING APPROVAL** | Least-privilege EC2 instance permissions (ECR pull / S3 bucket prefix / CloudWatch Logs) without static IAM keys |
| **Reverse Proxy & TLS** | Nginx + Valid TLS Certificate | **NOT CREATED — PENDING BILLING APPROVAL** | Terminates HTTPS (`:443`), redirects HTTP (`:80` → `:443`), proxies `/api/` to `127.0.0.1:5001` with SSE support |
| **Observability** | Amazon CloudWatch Logs & Alarms | **NOT CREATED — PENDING BILLING APPROVAL** | Centralized Pino JSON log shipping, 5xx error rate, disk, and `/health` uptime alarms |

```mermaid
flowchart LR
    Client["Browser / API Client (HTTPS :443)"] -->|"TLS 1.2/1.3"| Nginx["Nginx Reverse Proxy (:443 / :80 redirect)"]
    Nginx -->|"Static SPA"| Web["supportdesk-web (:8080/80)"]
    Nginx -->|"/api/* (SSE-safe, X-Forwarded-*)"| API["supportdesk-api (127.0.0.1:5001 -> 5000)"]
    API -->|"Prisma 7 (SSL)"| RDS["RDS PostgreSQL 16 (Private Subnet) — NOT CREATED"]
    API -->|"ioredis"| Redis["Redis 7 (Internal Network) — NOT CREATED"]
    API -->|"HTTPS"| Gemini["Google Gemini API"]
    API -->|"IAM Role"| S3["Private S3 Bucket — NOT CREATED"]
```

---

## 2. Deployment Prerequisites

1. Manager billing approval and confirmed AWS Free Tier / budget limits.
2. Approved staging/production domain name and DNS `A`/`ALIAS` record pointing to the EC2 host or load balancer.
3. Valid TLS certificate provisioned for the approved domain (e.g., Let's Encrypt Certbot on EC2 or ACM behind ALB).
4. Populated `.env.production` on the target host (derived from `.env.production.example`, never committed to Git).
5. Docker Engine + Docker Compose v2+ installed on the target EC2 host.

---

## 3. Environment Variables Required (Names Only)

Defined and validated in `apps/api/src/config/env.ts` and `docker-compose.prod.yml`:

- **Required in Production:**
  - `NODE_ENV=production`
  - `DATABASE_URL` (PostgreSQL connection string; RDS endpoint when approved)
  - `JWT_SECRET` (minimum 32 random characters; `openssl rand -hex 32`)
  - `CORS_ORIGIN` (explicit HTTPS origin, e.g., `https://supportdesk.example.com`; wildcard `*` is rejected in production)
- **Infrastructure / Build / Runtime:**
  - `PORT` (`5000` internal), `API_PORT` (`5001` localhost-bound), `WEB_PORT` (`80` or `8080` behind host Nginx)
  - `REDIS_URL` (`redis://redis:6379` or managed ElastiCache endpoint)
  - `JWT_EXPIRES_IN` (`1d`), `LOG_LEVEL` (`info`), `AUTO_MIGRATE` (`true`)
  - `VITE_API_BASE_URL` (`/api/v1` when proxied by Nginx, or explicit HTTPS origin)
  - `GEMINI_API_KEY` (backend only), `AI_MODEL`, `AI_MAX_OUTPUT_TOKENS`
  - `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB` (if using containerized Postgres)

---

## 4. Security Requirements

- **Network isolation:** PostgreSQL (`5432`) and Redis (`6379`) must have **no public host port bindings** (`docker-compose.prod.yml` omits host ports for both services); Security Groups must restrict SSH (`22`) to admin IPs and allow only `80`/`443` publicly.
- **Least-privilege runtime:** `apps/api/Dockerfile` executes Node as non-root `supportdesk` (`UID 1001`); EC2 uses an IAM instance profile rather than long-lived AWS access keys.
- **Proxy & rate limiting:** `apps/api/src/app.ts` sets `app.set("trust proxy", 1)` for a single Nginx hop so `loginRateLimiter` (strictly locked to `5` attempts / 15 min in production) tracks real client IPs via `X-Forwarded-For` rather than Nginx's internal IP.
- **TLS & headers:** `infra/nginx/supportdesk.prod.conf` enforces HTTP→HTTPS `301` redirect, TLS 1.2/1.3, `client_max_body_size 1m`, `X-Frame-Options`, `X-Content-Type-Options`, and HSTS (enabled only after valid TLS cert verification).
- **Secret hygiene:** `.env.production` stays untracked (`.gitignore` excludes `.env.*`); `apps/web` never receives backend secrets.

---

## 5. Docker Build and Deployment Commands *(Documented Only — Do NOT Execute Against AWS)*

```bash
# 1. On deployment host, prepare untracked production env file
cp .env.production.example .env.production
# Edit .env.production with real secrets (chmod 600 .env.production)

# 2. Validate resolved Compose configuration
docker compose --env-file .env.production -f docker-compose.prod.yml config --quiet

# 3. Build and launch production containers
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build

# 4. Verify container health and endpoints
docker compose -f docker-compose.prod.yml ps
curl -fsS http://127.0.0.1:5001/health
```

**Enabling HTTPS after domain & certificate approval:**
1. Copy `infra/nginx/supportdesk.prod.conf` to `/etc/nginx/sites-available/supportdesk.conf` (replace `<STAGING_OR_PROD_DOMAIN>`).
2. Obtain certificate via Certbot (`certbot --nginx -d <DOMAIN>`) so `/etc/letsencrypt/live/<DOMAIN>/fullchain.pem` and `privkey.pem` exist.
3. Validate (`sudo nginx -t`) and reload (`sudo systemctl reload nginx`).
4. Uncomment HSTS header only after confirming HTTPS + auto-renewal (`certbot renew --dry-run`) succeed.

---

## 6. Database Migration Procedure

- `apps/api/docker-entrypoint.sh` executes `npx prisma migrate deploy` automatically on startup when `AUTO_MIGRATE=true` and `DATABASE_URL` is set.
- **Manual / controlled migration step (recommended before traffic cutover):**
  ```bash
  docker compose --env-file .env.production -f docker-compose.prod.yml run --rm api npx prisma migrate deploy
  ```
- **Note on seeding:** Production deployments must **not** auto-run `prisma/seed.ts` test accounts. Create initial admin accounts explicitly via controlled scripts or authenticated registration/admin workflows.

---

## 7. Rollback Procedure

1. Identify last known-good Git tag/commit or container image digest (`supportdesk-api`, `supportdesk-web`).
2. Check out the previous release tag (or re-tag previous Docker image).
3. Restart containers without deleting persistent volumes (`docker compose -f docker-compose.prod.yml up -d --no-deps api web`).
4. Verify `GET /health` returns HTTP `200` (`database: up`, `redis: up`) and `GET /healthz` returns `200 healthy`.
5. If a schema migration caused the regression, restore the pre-deploy database snapshot rather than running destructive resets.

---

## 8. Backup and Recovery Considerations

- **RDS PostgreSQL (when approved):** Enable automated daily snapshots (7–30 day retention) and point-in-time recovery (PITR); take a manual snapshot before every schema migration.
- **Containerized PostgreSQL (interim/local):** Back up named volume `supportdesk_postgres_prod_data` via scheduled `pg_dump -Fc` to encrypted off-host storage; never run `docker compose down -v` in production.
- **Redis:** Configured with `--appendonly yes` (`supportdesk_redis_prod_data`); used for ephemeral rate-limit windows so loss degrades only current rate-limit counters.

---

## 9. Estimated Cost Categories Requiring Manager Approval

All cloud spending requires explicit manager approval before provisioning:
1. **Compute:** EC2 instance runtime hours + EBS root volume storage.
2. **Database:** Amazon RDS PostgreSQL instance hours + GP3 storage + backup snapshot storage.
3. **Storage:** Amazon S3 standard storage + PUT/GET request costs.
4. **Networking:** Data transfer out (egress), Elastic IP (if attached/idle), optional Application Load Balancer hours.
5. **Monitoring:** CloudWatch Logs ingestion/storage and custom alarms.
6. **External AI Usage:** Google Gemini API token usage (`GEMINI_API_KEY` quota/billing).

---

## 10. Deployment Checklist

See [day-23-deployment-checklist.md](./day-23-deployment-checklist.md) for the full pre-flight, verification, and sign-off checklist.
