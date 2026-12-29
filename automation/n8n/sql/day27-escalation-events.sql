-- =============================================================================
-- SupportDesk Day 27 — Durable SLA Escalation Idempotency Table
-- Provides atomic claim + separate notification/comment status tracking
-- to prevent duplicate escalations and duplicate internal comments across
-- retries and concurrent n8n executions.
--
-- Logical idempotency key: (ticket_id, escalation_event_type)
-- =============================================================================

CREATE TABLE IF NOT EXISTS escalation_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL,
  escalation_event_type VARCHAR(64) NOT NULL,
  priority VARCHAR(8) NOT NULL,
  sla_deadline TIMESTAMPTZ NOT NULL,
  sla_source VARCHAR(32) NOT NULL DEFAULT 'TEST_POLICY_FALLBACK',
  overdue_minutes INTEGER NOT NULL,
  recipient_channel VARCHAR(120) NOT NULL,
  idempotency_key VARCHAR(200) NOT NULL,
  notification_status VARCHAR(24) NOT NULL DEFAULT 'PENDING'
    CHECK (notification_status IN ('PENDING', 'SENT', 'FAILED', 'AMBIGUOUS')),
  notification_attempts INTEGER NOT NULL DEFAULT 0,
  notification_sent_at TIMESTAMPTZ,
  notification_error TEXT,
  comment_status VARCHAR(24) NOT NULL DEFAULT 'PENDING'
    CHECK (comment_status IN ('PENDING', 'CREATED', 'FAILED', 'SKIPPED')),
  comment_attempts INTEGER NOT NULL DEFAULT 0,
  comment_id UUID,
  comment_posted_at TIMESTAMPTZ,
  comment_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_escalation_events_ticket_type UNIQUE (ticket_id, escalation_event_type),
  CONSTRAINT uq_escalation_events_idempotency_key UNIQUE (idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_escalation_events_pending_comment
  ON escalation_events (notification_status, comment_status)
  WHERE notification_status = 'SENT' AND comment_status <> 'CREATED';
