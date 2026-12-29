#!/usr/bin/env node
/**
 * Day 28 Automated Workflow Verification Suite
 *
 * Verifies all five SupportDesk n8n workflows:
 *  1. SupportDesk - Webhook API Integration (gkwuOCen405Y7Gom)
 *  2. [SD] 02 Daily digest (IBEeF2FKfBXums1d)
 *  3. [SD] 03 SLA escalation (sdSlaEscalD27001)
 *  4. [SD] Notify (sdNotifyWfD27001)
 *  5. [SD] Error Handler (sdErrorHdrD27001)
 *
 * Usage:
 *   node automation/n8n/tests/day28-workflow-verification.mjs
 *   RUN_DB_TESTS=1 RUN_LIVE_TESTS=1 node automation/n8n/tests/day28-workflow-verification.mjs
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const N8N_DIR = path.resolve(__dirname, "..");

const WORKFLOW_SPECS = [
  {
    key: "WF1",
    file: path.join(N8N_DIR, "workflows", "supportdesk-webhook-api-integration.json"),
    expectedId: "gkwuOCen405Y7Gom",
    expectedName: "SupportDesk - Webhook API Integration",
    expectedErrorWorkflow: "sdErrorHdrD27001",
    callsNotify: true,
  },
  {
    key: "WF2",
    file: path.join(N8N_DIR, "02-daily-digest.json"),
    expectedId: undefined, // Sanitized repo export omits id; live n8n instance id is IBEeF2FKfBXums1d
    expectedName: "[SD] 02 Daily digest",
    expectedErrorWorkflow: "sdErrorHdrD27001",
    callsNotify: true,
  },
  {
    key: "WF3",
    file: path.join(N8N_DIR, "03-sla-escalation.json"),
    expectedId: "sdSlaEscalD27001",
    expectedName: "[SD] 03 SLA escalation",
    expectedErrorWorkflow: "sdErrorHdrD27001",
    callsNotify: true,
  },
  {
    key: "NOTIFY",
    file: path.join(N8N_DIR, "sd-notify.json"),
    expectedId: "sdNotifyWfD27001",
    expectedName: "[SD] Notify",
    expectedErrorWorkflow: null,
    callsNotify: false,
  },
  {
    key: "ERROR",
    file: path.join(N8N_DIR, "sd-error-handler.json"),
    expectedId: "sdErrorHdrD27001",
    expectedName: "[SD] Error Handler",
    expectedErrorWorkflow: null,
    callsNotify: true,
  },
];

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`PASS: ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FAIL: ${name}\n  ${err && err.stack ? err.stack : err}`);
    failed += 1;
  }
}

function loadWorkflow(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed[0] : parsed;
}

function getCodeNode(wf, nodeName) {
  const node = wf.nodes.find((n) => n.name === nodeName);
  assert.ok(node, `Missing node "${nodeName}" in ${wf.name}`);
  assert.equal(node.type, "n8n-nodes-base.code", `Node "${nodeName}" is not a Code node`);
  return node.parameters.jsCode;
}

function runCodeNode(jsCode, items, staticData = {}, nodeRefs = {}) {
  const context = {
    $input: {
      all: () => items.map((json) => ({ json })),
      first: () => (items[0] ? { json: items[0] } : undefined),
    },
    $: (name) => ({
      first: () => ({ json: nodeRefs[name] || {} }),
      all: () => [{ json: nodeRefs[name] || {} }],
    }),
    $json: items[0] || {},
    $getWorkflowStaticData: () => staticData,
    $now: { toISO: () => new Date().toISOString() },
    Date,
    Math,
    JSON,
    Object,
    Array,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    Set,
    Map,
  };
  const wrapped = `(function() {\n${jsCode}\n})()`;
  return vm.runInNewContext(wrapped, context);
}

// 1. JSON Validity, IDs, Connections, Sub-workflow & Error-workflow References
const loaded = {};

await test("All 5 workflow JSON files parse cleanly with expected IDs and names", () => {
  for (const spec of WORKFLOW_SPECS) {
    assert.ok(fs.existsSync(spec.file), `Missing workflow file: ${spec.file}`);
    const wf = loadWorkflow(spec.file);
    assert.equal(wf.id, spec.expectedId, `${spec.key} id mismatch`);
    assert.equal(wf.name, spec.expectedName, `${spec.key} name mismatch`);
    assert.ok(Array.isArray(wf.nodes) && wf.nodes.length >= 2, `${spec.key} missing nodes`);
    assert.ok(wf.connections && typeof wf.connections === "object", `${spec.key} missing connections`);
    loaded[spec.key] = wf;
  }
});

await test("All node connections reference valid existing nodes", () => {
  for (const spec of WORKFLOW_SPECS) {
    const wf = loaded[spec.key];
    const nodeNames = new Set(wf.nodes.map((n) => n.name));
    for (const [source, outputs] of Object.entries(wf.connections)) {
      assert.ok(nodeNames.has(source), `${spec.key} connection source "${source}" not in nodes`);
      for (const branchList of Object.values(outputs)) {
        for (const branch of branchList) {
          for (const edge of branch) {
            assert.ok(nodeNames.has(edge.node), `${spec.key} connection target "${edge.node}" not in nodes`);
          }
        }
      }
    }
  }
});

await test("Sub-workflow and errorWorkflow references match [SD] Notify and [SD] Error Handler IDs", () => {
  for (const spec of WORKFLOW_SPECS) {
    const wf = loaded[spec.key];
    if (spec.expectedErrorWorkflow) {
      assert.equal(
        wf.settings?.errorWorkflow,
        spec.expectedErrorWorkflow,
        `${spec.key} errorWorkflow mismatch`
      );
    }
    const execWfNodes = wf.nodes.filter((n) => n.type === "n8n-nodes-base.executeWorkflow");
    if (spec.callsNotify) {
      assert.ok(execWfNodes.length >= 1, `${spec.key} expected to call [SD] Notify`);
      for (const n of execWfNodes) {
        const targetId = n.parameters?.workflowId?.value || n.parameters?.workflowId;
        assert.equal(targetId, "sdNotifyWfD27001", `${spec.key} ExecuteWorkflow target mismatch`);
      }
    }
  }
});

await test("Schedule configurations on WF2 (Daily Digest) and WF3 (SLA Escalation) are present", () => {
  const wf2Trig = loaded.WF2.nodes.find((n) => n.type === "n8n-nodes-base.scheduleTrigger");
  const wf3Trig = loaded.WF3.nodes.find((n) => n.type === "n8n-nodes-base.scheduleTrigger");
  assert.ok(wf2Trig, "WF2 missing scheduleTrigger");
  assert.ok(wf3Trig, "WF3 missing scheduleTrigger");
  assert.ok(wf2Trig.parameters?.rule?.interval?.length >= 1, "WF2 schedule rule missing");
  assert.ok(wf3Trig.parameters?.rule?.interval?.length >= 1, "WF3 schedule rule missing");
});

// 2. [SD] Notify Allowlist & Rejection
await test("[SD] Notify accepts approved channels and rejects unapproved channels", () => {
  const code = getCodeNode(loaded.NOTIFY, "Validate & Dispatch Notification");
  const okRes = runCodeNode(code, [
    {
      recipient: "lead-test-destination",
      notificationType: "SLA_ESCALATION_P1",
      sourceWorkflow: "[SD] 03 SLA escalation",
      ticketId: "00000002-0000-0000-0000-000000000001",
      idempotencyKey: "day28-test-key-1",
      message: "Test P1 alert",
    },
  ]);
  assert.equal(okRes[0].json.success, true);
  assert.equal(okRes[0].json.deliveryStatus, "MOCK_SENT_TEST_CHANNEL");

  const badRes = runCodeNode(code, [
    {
      recipient: "unauthorized-external-channel",
      notificationType: "TEST",
      sourceWorkflow: "Day 28 Test",
      message: "Should reject",
    },
  ]);
  assert.equal(badRes[0].json.success, false);
  assert.equal(badRes[0].json.deliveryStatus, "REJECTED_INVALID_INPUT");
});

// 3. [SD] Error Handler Sanitization
await test("[SD] Error Handler sanitizes secrets, Bearer tokens, and stack traces", () => {
  const code = getCodeNode(loaded.ERROR, "Format Sanitized Error Alert");
  const res = runCodeNode(code, [
    {
      execution: { id: "999", url: "http://localhost:5678/execution/999" },
      workflow: { id: "IBEeF2FKfBXums1d", name: "[SD] 02 Daily digest" },
      error: {
        message: "Request failed with Authorization: Bearer eyJhbGciOiJIUzI1NiJ9.secret.sig and password=SuperSecret123!",
        node: { name: "Fetch Tickets Page" },
        stack: "Error: boom\n    at /app/secret/internal.js:42:10",
      },
    },
  ]);
  const out = res[0].json;
  assert.equal(out.recipient, "error-test-channel");
  assert.equal(out.notificationType, "WORKFLOW_ERROR");
  assert.ok(!out.message.includes("eyJhbGciOiJIUzI1NiJ9"), "JWT leaked in error alert");
  assert.ok(!out.message.includes("SuperSecret123!"), "Password leaked in error alert");
  assert.ok(!out.message.includes("/app/secret/internal.js"), "Stack trace path leaked");
});

// 4. WF3 SLA Filtering & P1/P2 Routing Logic
await test("WF3 SLA filter selects only overdue unassigned non-resolved tickets", () => {
  const code = getCodeNode(loaded.WF3, "Filter Overdue Unassigned & Normalize");
  const past = new Date(Date.now() - 3600 * 1000).toISOString();
  const future = new Date(Date.now() + 3600 * 1000).toISOString();
  const res = runCodeNode(code, [
    {
      data: [
        { id: "t-p1-due", title: "P1 Due", priority: "P1", status: "OPEN", assigneeId: null, slaDueAt: past },
        { id: "t-p2-due", title: "P2 Due", priority: "P2", status: "IN_PROGRESS", assigneeId: null, slaDueAt: past },
        { id: "t-p3-due", title: "P3 Due", priority: "P3", status: "OPEN", assigneeId: null, slaDueAt: past },
        { id: "t-assigned", title: "Assigned", priority: "P1", status: "OPEN", assigneeId: "agent-1", slaDueAt: past },
        { id: "t-resolved", title: "Resolved", priority: "P1", status: "RESOLVED", assigneeId: null, slaDueAt: past },
        { id: "t-future", title: "Future", priority: "P1", status: "OPEN", assigneeId: null, slaDueAt: future },
      ],
    },
  ], {}, { "Init SLA Check": { runId: "day28-test-sla", nowIso: new Date().toISOString() } });
  const ids = Array.from(res).map((r) => r.json.ticketId);
  assert.deepEqual(ids, ["t-p1-due", "t-p2-due", "t-p3-due"]);
});

// 5. WF1 Static Structure Check (Webhook -> Validation -> P1/P2 Branching -> Notify & Telegram)
await test("WF1 contains webhook validation, priority branching, Telegram, and [SD] Notify nodes", () => {
  const names = new Set(loaded.WF1.nodes.map((n) => n.name));
  for (const required of [
    "Webhook",
    "Validate Ticket Payload",
    "If",
    "Send a text message",
    "Send a text message1",
    "Call [SD] Notify (Urgent)",
    "Call [SD] Notify (Standard)",
  ]) {
    assert.ok(names.has(required), `WF1 missing node "${required}"`);
  }
});

// 6. Existing Day 26 & Day 27 Regression Suites
await test("Day 26 Daily Digest verification suite passes (verify-daily-digest.mjs)", () => {
  execSync("node automation/n8n/tests/verify-daily-digest.mjs", { stdio: "pipe" });
});

await test("Day 27 SLA Escalation verification suite passes (verify-day27-sla.mjs)", () => {
  execSync("node automation/n8n/tests/verify-day27-sla.mjs", {
    stdio: "pipe",
    env: process.env,
  });
});

// 7. Live Infrastructure Checks (when RUN_LIVE_TESTS=1)
if (process.env.RUN_LIVE_TESTS === "1") {
  await test("Live SupportDesk API /health reports database and redis UP", async () => {
    const res = await fetch("http://localhost:5001/health");
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.status, "ok");
    assert.equal(body.data.checks.database.status, "up");
    assert.equal(body.data.checks.redis.status, "up");
  });

  await test("Live n8n /healthz reports ok", async () => {
    const res = await fetch("http://localhost:5678/healthz");
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
  });

  await test("Live SupportDesk API authenticates and lists tickets", async () => {
    const loginRes = await fetch("http://localhost:5001/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "agent@supportdesk.com", password: "Password123!" }),
    });
    assert.equal(loginRes.status, 200);
    const loginBody = await loginRes.json();
    const token = loginBody.data.accessToken;
    assert.ok(token, "Missing accessToken");

    const ticketsRes = await fetch("http://localhost:5001/api/v1/tickets", {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(ticketsRes.status, 200);
    const ticketsBody = await ticketsRes.json();
    assert.ok(Array.isArray(ticketsBody.data) && ticketsBody.data.length > 0);
  });
}

console.log(`\nDay 28 Verification Summary: ${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
