# SupportDesk — Day 23: AWS Cost Risk Register

**Audit Date:** 2026-12-04  
**AWS Account ID:** `779846801686` (`ap-south-1`)  
**Budget Guard Verified:** `My Zero-Spend Budget` (`$1.00 USD` limit; `$0.00 USD` current spend)  
**Provisioning Status:** **ALL PROPOSED AWS RESOURCES ARE `NOT CREATED — PENDING BILLING APPROVAL`**

---

## 1. Service-by-Service Cost Risk Matrix

| ID | Proposed Service | Billing Model / Charge Trigger | Free Tier Caveat (`779846801686`) | Risk Level | Cost-Mitigation / Simplification |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **CR-01** | **NAT Gateway** | Hourly gateway charge + per-GB data processed | **Never Free Tier eligible** | **CRITICAL** | Do **not** deploy; use public subnet + strict Security Group for single-EC2 staging |
| **CR-02** | **Application Load Balancer (ALB)** | Hourly ALB charge + LCU capacity units | Limited/unconfirmed Free Tier; exceeds `$1` cap if uncredited | **HIGH** | Omit ALB initially; terminate TLS on EC2 host Nginx (`infra/nginx/supportdesk.prod.conf`) |
| **CR-03** | **Amazon RDS (PostgreSQL 16)** | Instance-hours + GP3 storage + backup snapshots | 12-month Free Tier **unconfirmed** (`get-free-tier-usage` showed none) | **HIGH** | Use containerized `postgres:16-alpine` in `docker-compose.prod.yml` until RDS budget is approved |
| **CR-04** | **Amazon EC2 + EBS + Public IPv4** | Per-hour instance + EBS GB-Mo + public IPv4 hourly charge | 12-month Free Tier **unconfirmed**; public IPv4 incurs hourly fees | **HIGH** | Start with a single small instance only after budget approval; stop/terminate when idle |
| **CR-05** | **Elastic IP (EIP)** | Hourly charge when unattached (and IPv4 address charges) | Same public IPv4 billing caveats | **MEDIUM** | Release immediately if unused; avoid allocating EIPs until EC2 launch is approved |
| **CR-06** | **ElastiCache for Redis** | Node-hours + data transfer | 12-month Free Tier **unconfirmed** | **MEDIUM** | Run containerized `redis:7-alpine` inside `docker-compose.prod.yml` (zero extra AWS service cost) |
| **CR-07** | **Amazon S3 (Attachments)** | Storage GB-Mo + PUT/GET requests + egress | 12-month Free Tier **unconfirmed** | **LOW** | Defer bucket creation until attachment upload feature is enabled in production |
| **CR-08** | **CloudWatch Logs / Metrics** | Ingestion GB + storage + custom alarms | `5.0 GB-Mo` **Always Free** storage verified in `get-free-tier-usage` | **LOW** | Enforce 7–14 day log retention and avoid high-cardinality custom metrics |
| **CR-09** | **AdministratorAccess SSO Role** | Indirect risk: unrestricted ability to launch costly services | N/A (Governance / Blast-radius risk) | **HIGH** | Use ReadOnlyAccess for audits and scoped IAM roles for deployment |

---

## 2. Summary of Cost-Reduction Architecture

| Component | Full Managed AWS Architecture | Cost-Minimized Staging Architecture |
| :--- | :--- | :--- |
| **Compute** | EC2 + ALB | Single EC2 instance + host Nginx TLS (`WEB_PORT=8080`) |
| **Database** | RDS PostgreSQL 16 | Containerized `postgres:16-alpine` (`postgres_prod_data` volume + `pg_dump` backups) |
| **Cache** | Amazon ElastiCache Redis 7 | Containerized `redis:7-alpine` (`redis_prod_data` volume) |
| **Networking** | Private VPC + NAT Gateway + ALB | Default VPC (`vpc-0e5255133a382afc9`) public subnet + strict Security Group |
| **Object Storage** | Private S3 Bucket | Deferred until attachment storage is required |

---

## 3. Approval Gates Before Any Provisioning

1. Written manager approval to exceed the active `$1.00 USD` `My Zero-Spend Budget` limit.
2. Explicit confirmation of approved architecture tier (Single-EC2 Consolidated vs. Managed RDS/S3).
3. Approval of maximum monthly spend threshold and billing alarm contacts.
