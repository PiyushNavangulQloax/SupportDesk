# SupportDesk — Day 23: AWS Pre-Deployment Readiness Audit

**Audit Date:** 2026-12-04  
**AWS Account ID:** `779846801686`  
**Configured Region:** `ap-south-1` (Mumbai)  
**CLI Profile:** `supportdesk` (`aws-cli/2.43.2 Python/3.15.2 Darwin/25.6.0 source/arm64`)  
**Overall AWS Readiness Status:** **LOCAL DOCKER READY — AWS DEPLOYMENT BLOCKED ON BILLING & MANAGER APPROVAL**  
**Provisioning Action Taken:** **NONE** (strict read-only audit; zero resources created, modified, or deleted)

---

## 1. Executive Summary

SupportDesk’s application containers, production Compose configuration (`docker-compose.prod.yml`), environment templates (`.env.production.example`), and Nginx/TLS templates (`infra/nginx/supportdesk.prod.conf`) are prepared and validated locally. However, **AWS deployment cannot proceed** until billing approval and budget limits are confirmed:

- Active budget guard verified: **`My Zero-Spend Budget`** (`$1.00 USD` monthly limit; `$0.00 USD` actual spend as of `2026-12-04`).
- `aws freetier get-free-tier-usage` returned only **Always Free** entries (`AWS Glue` and `AmazonCloudWatch`), showing **no active 12-month Free Tier compute/database usage quotas** (EC2, RDS, S3).
- Zero compute, database, load-balancer, NAT Gateway, or storage resources currently exist in `ap-south-1`.

---

## 2. Verified Facts vs. Assumptions

### Verified Facts (Directly Observed via Read-Only AWS CLI & Repo Inspection)
- **Caller Identity:** `arn:aws:sts::779846801686:assumed-role/AWSReservedSSO_AdministratorAccess_0b55410f15fbb64a/piyush`
- **Account Security Baseline:** `Users: 0`, `AccountAccessKeysPresent: 0`, `AccountMFAEnabled: 1`, `MFADevicesInUse: 1`, `Providers: 1` (IAM Identity Center / SSO), `Roles: 6`, `InstanceProfiles: 0`.
- **Current Spend & Budget:** `Cost Explorer` (`2026-12-01` to `2026-12-04`) shows `$0 USD` unblended cost; `My Zero-Spend Budget` limit is `$1.00 USD` (`HEALTHY`).
- **Resource Inventory (`ap-south-1` + global S3):** `0` EC2 instances, `0` NAT Gateways, `0` Elastic IPs, `0` RDS instances, `0` S3 buckets, `0` ELBv2 load balancers, and `1` default VPC (`vpc-0e5255133a382afc9`, `172.31.0.0/16`).

### Assumptions & Unconfirmed Items
- **12-Month Free Tier & Credit Balance:** Exact AWS promotional credit expiration or account-level 12-month Free Tier eligibility cannot be fully confirmed from `get-free-tier-usage` alone; per project owner input, promotional credit balance is `$0` and Free Tier eligibility is **unconfirmed**.
- **Target Domain & TLS:** No staging/production domain or ACM/Let's Encrypt certificate is provisioned or verified.

---

## 3. Existing AWS Resource Inventory (`ap-south-1` + Global)

| Resource Type | Command Used | Count | Details |
| :--- | :--- | :---: | :--- |
| **EC2 Instances** | `aws ec2 describe-instances` | `0` | None |
| **VPCs** | `aws ec2 describe-vpcs` | `1` | `vpc-0e5255133a382afc9` (`172.31.0.0/16`, `IsDefault: true`) |
| **NAT Gateways** | `aws ec2 describe-nat-gateways` | `0` | None |
| **Elastic IPs** | `aws ec2 describe-addresses` | `0` | None |
| **RDS DB Instances** | `aws rds describe-db-instances` | `0` | None |
| **S3 Buckets** | `aws s3api list-buckets` | `0` | None |
| **Load Balancers (ALB/NLB)** | `aws elbv2 describe-load-balancers` | `0` | None |

---

## 4. IAM & Security Findings

1. **Positive Baseline Hygiene (Verified):**
   - `Users: 0` and `AccountAccessKeysPresent: 0` (no static IAM user access keys or root access keys).
   - `AccountMFAEnabled: 1` and access managed via AWS IAM Identity Center (`SSO`).
2. **High-Privilege CLI Session (Risk):**
   - Current SSO role (`AWSReservedSSO_AdministratorAccess_0b55410f15fbb64a`) attaches `arn:aws:iam::aws:policy/AdministratorAccess`. While convenient for read-only discovery, interactive admin access increases accidental-provisioning blast radius against the `$1.00` zero-spend budget.
3. **Missing Least-Privilege Workload Role / Instance Profile (`InstanceProfiles: 0`):**
   - Before any future EC2 deployment, a dedicated least-privilege IAM Role + Instance Profile must be created (scoped strictly to approved S3 prefix / CloudWatch Logs / ECR pull — never `AdministratorAccess`).

---

## 5. Free Tier Eligibility & Billing Limitations

- **Active Guardrail:** `My Zero-Spend Budget` triggers on `> $1.00 USD` monthly spend (`ActualSpend: $0.00`).
- **Free Tier CLI Output (`us-east-1` endpoint):** Only `Always Free` tiers appeared (`AWS Glue`: `1,000,000` requests/mo; `AmazonCloudWatch`: `5.0 GB-Mo` log storage).
- **Implication:** Launching **any** paid hourly/GB infrastructure (EC2 beyond Free Tier, RDS, NAT Gateway, ALB, idle Elastic IPs, public IPv4 addresses) can immediately violate the `$1.00` zero-spend budget and incur uncredited charges.

---

## 6. Review of Production Docker Compose & Nginx Configuration

Reviewed [docker-compose.prod.yml](../../docker-compose.prod.yml) and [infra/nginx/supportdesk.prod.conf](../../infra/nginx/supportdesk.prod.conf):
- **Strengths:** `postgres` and `redis` expose zero host ports; `api` binds `127.0.0.1:${API_PORT:-5001}:5000`; `app.ts` enables `trust proxy = 1`; Nginx `/api/` proxy supports SSE streaming (`proxy_buffering off`).
- **Deployment Port Alignment Note:** `docker-compose.prod.yml` defaults `WEB_PORT` to `80` (`${WEB_PORT:-80}:80`), whereas `infra/nginx/supportdesk.prod.conf` runs host Nginx on `:80/:443` and proxies to `supportdesk_web` on `127.0.0.1:8080`. When deploying with host Nginx TLS termination, set `WEB_PORT=8080` in `.env.production` (or bind `127.0.0.1:8080:80`) so the `web` container does not collide with host Nginx on `:80`.

---

## 7. Architecture Cost-Simplification Options

To minimize cost once billing is approved, avoid enterprise multi-tier AWS managed components initially:
1. **Option 1 (Lowest Cost — Single-EC2 Consolidated Stack):** Run `docker-compose.prod.yml` (`api`, `web`, `postgres:16-alpine`, `redis:7-alpine`) on **one EC2 instance** in a public subnet of `vpc-0e5255133a382afc9` with host Nginx + Let's Encrypt TLS. Eliminates RDS, ElastiCache, ALB, and NAT Gateway fixed hourly charges.
2. **Defer Optional Services:** Omit **NAT Gateway**, **ALB**, and **S3** until private-subnet isolation, multi-AZ HA, or S3 attachment uploads are explicitly approved.
3. **Log Retention Cap:** Set CloudWatch Log Group retention to `7–14` days to stay within the `5.0 GB-Mo` Always Free tier.

---

## 8. Outstanding Manager / Billing Approvals Required

1. Confirm AWS payment method, promotional credits, or Free Tier eligibility.
2. Approve monthly budget ceiling (`> $1.00` zero-spend cap) and specific services (`EC2`, optional `RDS`, optional `S3`, optional `Route 53`).
3. Approve staging/production domain name and TLS provisioning method.
4. Approve creating a least-privilege EC2 IAM Instance Profile and Read-Only SSO permission set for routine audits.

---

## 9. Recommended Next Steps

1. Keep all AWS resources at **zero** until written manager/billing approval is received.
2. When deploying to EC2 in the future, configure `WEB_PORT=8080` in `.env.production` alongside `infra/nginx/supportdesk.prod.conf`.
3. Create a least-privilege IAM Role + Instance Profile before launching any compute instance.
4. Keep `docs/week-4/day-23-aws-cost-risk-register.md` updated as architecture decisions are approved.
