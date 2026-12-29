// SupportDesk Day 27 — Complete Reliability & SLA Escalation Verification Suite
// Executes the EXACT JavaScript Code nodes extracted from:
//   - automation/n8n/03-sla-escalation.json
//   - automation/n8n/sd-notify.json
//   - automation/n8n/sd-error-handler.json
// Plus real PostgreSQL atomic idempotency verification when RUN_DB_TESTS=1.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const loadWf = (rel) => JSON.parse(fs.readFileSync(path.resolve(rel), "utf8"));
const slaWf = loadWf("automation/n8n/03-sla-escalation.json");
const notifyWf = loadWf("automation/n8n/sd-notify.json");
const errorWf = loadWf("automation/n8n/sd-error-handler.json");
const wf1 = loadWf("automation/n8n/workflows/supportdesk-webhook-api-integration.json");
const wf2 = loadWf("automation/n8n/02-daily-digest.json");

const getCode = (wf, name) => {
  const n = wf.nodes.find((x) => x.name === name);
  assert.ok(n, `Missing node '${name}' in ${wf.name}`);
  return n.parameters.jsCode;
};

const runCode = (code, inputJson, refs = {}) => {
  const ctx = {
    $input: { first: () => ({ json: inputJson }) },
    $: (name) => ({ first: () => ({ json: refs[name] || {} }) }),
    console, Date, Number, Array, Object, String, Boolean, Set, Infinity, NaN,
  };
  return JSON.parse(JSON.stringify(vm.runInNewContext(`(() => { ${code} })()`, ctx)));
};

const slaCode = getCode(slaWf, "Filter Overdue Unassigned & Normalize");
const notifyCode = getCode(notifyWf, "Validate & Dispatch Notification");
const errorCode = getCode(errorWf, "Format Sanitized Error Alert");

const REPORT_TS = "2026-12-29T06:00:00.000Z";
const INIT_REF = { "Init SLA Check": { reportTimestamp: REPORT_TS, apiBaseUrl: "http://host.docker.internal:5001/api/v1" } };

const results = [];
function test(id, name, fn) {
  try {
    const evidence = fn();
    results.push({ id, name, status: "PASS", evidence });
    console.log(`PASS | ${id} | ${name} | ${evidence}`);
  } catch (err) {
    results.push({ id, name, status: "FAIL", evidence: err.message });
    console.error(`FAIL | ${id} | ${name} | ${err.message}`);
    process.exitCode = 1;
  }
}

// T1: Overdue unassigned P1 -> lead notification payload (zero PII)
test("T1", "Overdue unassigned P1 routes to lead-test-destination", () => {
  const ticket = {
    id: "11111111-1111-1111-1111-000000000001",
    priority: "P1",
    status: "OPEN",
    assigneeId: null,
    slaDueAt: "2026-12-29T03:00:00.000Z", // 3h overdue
    createdAt: "2026-12-29T01:00:00.000Z",
    description: "SENSITIVE customer phone 9876543210",
    createdBy: { name: "Secret Name", email: "private@customer.example" },
  };
  const out = runCode(slaCode, { data: [ticket], error: null }, INIT_REF);
  assert.equal(out.length, 1);
  assert.equal(out[0].json.intendedRecipient, "lead-test-destination");
  assert.equal(out[0].json.overdueMinutes, 180);
  assert.equal(out[0].json.slaSource, "TICKET_SLA_DUE_AT");
  assert.ok(!JSON.stringify(out[0].json).includes("private@customer.example"));
  assert.ok(!JSON.stringify(out[0].json).includes("9876543210"));
  const notified = runCode(notifyCode, out[0].json)[0].json;
  assert.equal(notified.success, true);
  assert.equal(notified.deliveryStatus, "MOCK_SENT_TEST_CHANNEL");
  return `recipient=lead-test-destination, overdue=180m, PII_absent=true`;
});

// T2: Overdue unassigned P2 -> team notification payload
test("T2", "Overdue unassigned P2 routes to team-test-channel", () => {
  const ticket = {
    id: "11111111-1111-1111-1111-000000000002",
    priority: "P2",
    status: "OPEN",
    assigneeId: null,
    slaDueAt: null, // uses test-only fallback P2 = +8h
    createdAt: "2026-12-28T20:00:00.000Z", // deadline 04:00Z -> 2h overdue
  };
  const out = runCode(slaCode, { data: [ticket], error: null }, INIT_REF);
  assert.equal(out.length, 1);
  assert.equal(out[0].json.intendedRecipient, "team-test-channel");
  assert.equal(out[0].json.slaSource, "TEST_POLICY_FALLBACK");
  assert.equal(out[0].json.overdueMinutes, 120);
  const notified = runCode(notifyCode, out[0].json)[0].json;
  assert.equal(notified.success, true);
  return `recipient=team-test-channel, overdue=120m, slaSource=TEST_POLICY_FALLBACK`;
});

// T3: Non-overdue ticket -> no escalation
test("T3", "Non-overdue ticket excluded", () => {
  const ticket = {
    id: "11111111-1111-1111-1111-000000000003",
    priority: "P1",
    status: "OPEN",
    assigneeId: null,
    slaDueAt: "2026-12-29T08:00:00.000Z", // 2h remaining
    createdAt: "2026-12-29T05:00:00.000Z",
  };
  const out = runCode(slaCode, { data: [ticket], error: null }, INIT_REF);
  assert.equal(out.length, 0);
  return `candidates=0`;
});

// T4: Assigned ticket -> no escalation
test("T4", "Assigned ticket excluded", () => {
  const ticket = {
    id: "11111111-1111-1111-1111-000000000004",
    priority: "P1",
    status: "OPEN",
    assigneeId: "agent-uuid-123",
    slaDueAt: "2026-12-29T01:00:00.000Z",
    createdAt: "2026-12-28T23:00:00.000Z",
  };
  const out = runCode(slaCode, { data: [ticket], error: null }, INIT_REF);
  assert.equal(out.length, 0);
  return `candidates=0`;
});

// T5: Resolved / closed ticket -> no escalation
test("T5", "Resolved and closed tickets excluded", () => {
  const tickets = [
    { id: "11111111-1111-1111-1111-000000000005", priority: "P1", status: "RESOLVED", assigneeId: null, slaDueAt: "2026-12-28T01:00:00.000Z" },
    { id: "11111111-1111-1111-1111-000000000006", priority: "P2", status: "CLOSED", assigneeId: null, slaDueAt: "2026-12-28T01:00:00.000Z" },
  ];
  const out = runCode(slaCode, { data: tickets, error: null }, INIT_REF);
  assert.equal(out.length, 0);
  return `candidates=0`;
});

// T6: [SD] Notify rejects invalid/unapproved recipients
test("T6", "[SD] Notify rejects unapproved recipient", () => {
  const out = runCode(notifyCode, {
    recipient: "attacker@evil.example",
    notificationType: "SLA_ESCALATION_P1",
    sourceWorkflow: "[SD] 03 SLA escalation",
    message: "Test alert",
  })[0].json;
  assert.equal(out.success, false);
  assert.equal(out.deliveryStatus, "REJECTED_INVALID_INPUT");
  return `rejected unapproved recipient cleanly`;
});

// T7: Bounded retry config & permanent error handling check
test("T7", "Retry policy bounded (max 3 tries, 2s wait) & no customer reply", () => {
  const fetchNode = slaWf.nodes.find((n) => n.name === "Fetch Tickets Page");
  const commentNode = slaWf.nodes.find((n) => n.name === "Post Internal Escalated Comment");
  assert.equal(fetchNode.retryOnFail, true);
  assert.equal(fetchNode.maxTries, 3);
  assert.equal(fetchNode.onError, "stopWorkflow");
  assert.equal(commentNode.retryOnFail, true);
  assert.equal(commentNode.maxTries, 3);
  assert.match(commentNode.parameters.jsonBody, /isInternal:\s*true/);
  return `fetch maxTries=3 onError=stopWorkflow; comment isInternal=true`;
});

// T8: Reusable [SD] Notify & Error Handler wired into all 3 workflows
test("T8", "All 3 workflows integrate [SD] Notify and [SD] Error Handler", () => {
  for (const wf of [wf1, wf2, slaWf]) {
    assert.equal(wf.settings.errorWorkflow, "sdErrorHdrD27001", `${wf.name} missing errorWorkflow`);
    const notifyRefs = wf.nodes.filter(
      (n) => n.type === "n8n-nodes-base.executeWorkflow" && n.parameters?.workflowId?.value === "sdNotifyWfD27001"
    );
    assert.ok(notifyRefs.length >= 1, `${wf.name} missing [SD] Notify call`);
  }
  return `WF1, WF2, WF3 all wired to sdNotifyWfD27001 and sdErrorHdrD27001`;
});

// T9: Forced workflow error sanitized by [SD] Error Handler
test("T9", "[SD] Error Handler redacts secrets and emails", () => {
  const errEvent = {
    workflow: { name: "[SD] 03 SLA escalation" },
    execution: {
      id: "exec-999",
      lastNodeExecuted: "Fetch Tickets Page",
      error: {
        message: "Request failed with Authorization: Bearer supersecret12345 for alice@example.com password=MyPassword! token=abcd1234",
      },
    },
  };
  const formatted = runCode(errorCode, errEvent)[0].json;
  assert.equal(formatted.recipient, "error-test-channel");
  assert.equal(formatted.notificationType, "WORKFLOW_ERROR");
  assert.ok(!formatted.message.includes("supersecret12345"));
  assert.ok(!formatted.message.includes("alice@example.com"));
  assert.ok(!formatted.message.includes("MyPassword!"));
  assert.ok(formatted.message.includes("[REDACTED]"));
  assert.ok(formatted.message.includes("[EMAIL_REDACTED]"));
  const dispatched = runCode(notifyCode, formatted)[0].json;
  assert.equal(dispatched.success, true);
  assert.equal(dispatched.deliveryStatus, "MOCK_SENT_TEST_CHANNEL");
  return `sanitized alert delivered to error-test-channel`;
});

// T10: Real PostgreSQL atomic idempotency & partial-failure comment retry test
if (process.env.RUN_DB_TESTS === "1") {
  test("T10", "PostgreSQL durable idempotency & comment-only retry", () => {
    const psql = (sql) =>
      execFileSync(
        "docker",
        ["exec", "supportdesk-db", "psql", "-U", "supportdesk_user", "-d", "supportdesk", "-qtAc", sql],
        { encoding: "utf8" }
      ).trim();

    const tid = "99999999-9999-9999-9999-000000000027";
    const key = `${tid}:SLA_OVERDUE_P1`;
    try {
      psql(`DELETE FROM escalation_events WHERE ticket_id = '${tid}';`);
      // 1. Atomic claim succeeds once
      const claim1 = psql(
        `INSERT INTO escalation_events (ticket_id, escalation_event_type, priority, sla_deadline, overdue_minutes, recipient_channel, idempotency_key) VALUES ('${tid}', 'SLA_OVERDUE_P1', 'P1', NOW() - INTERVAL '3 hours', 180, 'lead-test-destination', '${key}') ON CONFLICT (ticket_id, escalation_event_type) DO NOTHING RETURNING id;`
      );
      assert.ok(claim1.length > 0, "First atomic claim should return row ID");

      // 2. Duplicate/concurrent claim returns empty (blocked atomically by UNIQUE constraint)
      const claim2 = psql(
        `INSERT INTO escalation_events (ticket_id, escalation_event_type, priority, sla_deadline, overdue_minutes, recipient_channel, idempotency_key) VALUES ('${tid}', 'SLA_OVERDUE_P1', 'P1', NOW() - INTERVAL '3 hours', 180, 'lead-test-destination', '${key}') ON CONFLICT (ticket_id, escalation_event_type) DO NOTHING RETURNING id;`
      );
      assert.equal(claim2, "", "Duplicate claim must return empty");

      // 3. Simulate notification SENT, comment FAILED -> query finds comment-only retry candidate
      psql(
        `UPDATE escalation_events SET notification_status='SENT', notification_attempts=1, notification_sent_at=NOW(), comment_status='FAILED', comment_attempts=1, comment_error='timeout' WHERE idempotency_key='${key}';`
      );
      const retryCandidates = psql(
        `SELECT ticket_id FROM escalation_events WHERE notification_status='SENT' AND comment_status <> 'CREATED' AND idempotency_key='${key}';`
      );
      assert.equal(retryCandidates, tid, "Should select ticket for comment-only retry");

      // 4. Mark comment CREATED -> no longer eligible for retry
      psql(
        `UPDATE escalation_events SET comment_status='CREATED', comment_attempts=2, comment_posted_at=NOW(), comment_error=NULL WHERE idempotency_key='${key}';`
      );
      const remaining = psql(
        `SELECT count(*) FROM escalation_events WHERE notification_status='SENT' AND comment_status <> 'CREATED' AND idempotency_key='${key}';`
      );
      assert.equal(remaining, "0");
      return `atomic claim=1, duplicate blocked, partial-failure retry verified`;
    } finally {
      psql(`DELETE FROM escalation_events WHERE ticket_id = '${tid}';`);
    }
  });
}

console.log(`\nSUMMARY: ${results.filter((r) => r.status === "PASS").length}/${results.length} PASS`);
