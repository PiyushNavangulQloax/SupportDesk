-- =============================================================================
-- SupportDesk Day 26 — Independent SQL Verification for [SD] 02 Daily Digest
-- Target Schema: apps/api/prisma/schema.prisma (PostgreSQL)
-- Table: tickets  |  Columns: id, status, priority, "createdAt" (camelCase!)
-- Enum ticket_status values: 'open', 'in_progress', 'waiting_on_customer', 'resolved', 'closed'
-- Enum ticket_priority values: 'P1', 'P2', 'P3', 'P4'
--
-- Usage (once Docker/PostgreSQL is running):
--   docker exec -i supportdesk-db psql -U supportdesk_user -d supportdesk \
--     -v report_ts="'2026-12-28T03:30:00.000Z'" \
--     < automation/n8n/sql/verify-daily-digest.sql
-- =============================================================================

-- 1. Total ticket count
SELECT COUNT(*)::int AS total_tickets
FROM tickets;

-- 2. Ticket count grouped by status
SELECT status::text AS status, COUNT(*)::int AS count
FROM tickets
GROUP BY status
ORDER BY status;

-- 3. Ticket count grouped by priority
SELECT priority::text AS priority, COUNT(*)::int AS count
FROM tickets
GROUP BY priority
ORDER BY priority;

-- 4. Oldest open ticket (strictly status = 'open', earliest valid "createdAt")
SELECT
  id,
  "createdAt" AS created_at
FROM tickets
WHERE status = 'open'
  AND "createdAt" IS NOT NULL
ORDER BY "createdAt" ASC
LIMIT 1;

-- 5. Oldest open ticket age in hours and days using an explicit reporting timestamp
-- Replace the literal timestamp below with the workflow's reportTimestamp for exact parity.
WITH params AS (
  SELECT '2026-12-28T03:30:00.000Z'::timestamptz AS report_timestamp
)
SELECT
  t.id,
  t."createdAt" AS created_at,
  ROUND(EXTRACT(EPOCH FROM (p.report_timestamp - t."createdAt")) / 3600.0, 2) AS age_hours,
  ROUND(EXTRACT(EPOCH FROM (p.report_timestamp - t."createdAt")) / 86400.0, 2) AS age_days
FROM tickets t
CROSS JOIN params p
WHERE t.status = 'open'
  AND t."createdAt" IS NOT NULL
ORDER BY t."createdAt" ASC
LIMIT 1;
