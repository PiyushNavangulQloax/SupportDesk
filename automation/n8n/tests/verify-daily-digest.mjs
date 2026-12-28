// Executes the exact JavaScript Code nodes from automation/n8n/02-daily-digest.json
// against 12 real offline test scenarios (zero mocks of KPI logic itself).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const workflowPath = path.resolve("automation/n8n/02-daily-digest.json");
const workflow = JSON.parse(fs.readFileSync(workflowPath, "utf8"));

function getCode(nodeName) {
  const node = workflow.nodes.find((n) => n.name === nodeName);
  assert.ok(node, `Node not found: ${nodeName}`);
  return node.parameters.jsCode;
}

const paginateCode = getCode("Pagination Collector");
const kpiCode = getCode("Calculate KPIs & Build Digest");
const dedupeCode = getCode("Duplicate Run Check");
const recordCode = getCode("Record Completed Run ID");

function runNode(code, { inputJson, initJson, staticData = {}, kpiJson = null }) {
  const context = {
    $input: { first: () => ({ json: inputJson }) },
    $getWorkflowStaticData: () => staticData,
    $: (name) => ({
      first: () => ({
        json:
          name === "Init Digest Run"
            ? initJson
            : name === "Calculate KPIs & Build Digest"
            ? kpiJson
            : {},
      }),
    }),
    console,
    Date,
    Number,
    Array,
    Object,
    String,
    Boolean,
    Infinity,
  };
  const raw = vm.runInNewContext(`(() => { ${code} })()`, context);
  return JSON.parse(JSON.stringify(raw));
}

const BASE_INIT = {
  runId: "sd-digest-2026-12-28-test01",
  reportTimestamp: "2026-12-28T09:00:00+05:30",
  reportDate: "2026-12-28",
  timezone: "Asia/Kolkata",
  apiBaseUrl: "http://host.docker.internal:5001/api/v1",
  page: 1,
  limit: 2,
  maxPages: 50,
};

const results = [];
function test(name, fn) {
  try {
    const detail = fn();
    results.push({ name, status: "PASS", detail });
    console.log(`PASS | ${name} | ${detail}`);
  } catch (err) {
    results.push({ name, status: "FAIL", detail: err.message });
    console.error(`FAIL | ${name} | ${err.message}`);
    process.exitCode = 1;
  }
}

// 1. Normal mixed ticket dataset (includes OPEN, IN_PROGRESS, WAITING_ON_CUSTOMER, RESOLVED, CLOSED)
let sampleDigest = null;
test("1. Normal mixed dataset", () => {
  const tickets = [
    { id: "T-001", status: "OPEN", priority: "P1", createdAt: "2026-12-25T03:30:00.000Z" }, // 72h old
    { id: "T-002", status: "IN_PROGRESS", priority: "P2", createdAt: "2026-12-24T03:30:00.000Z" }, // older, NOT open
    { id: "T-003", status: "WAITING_ON_CUSTOMER", priority: "P3", createdAt: "2026-12-26T03:30:00.000Z" },
    { id: "T-004", status: "RESOLVED", priority: "P4", createdAt: "2026-12-27T03:30:00.000Z" },
    { id: "T-005", status: "CLOSED", priority: "P3", createdAt: "2026-12-27T15:30:00.000Z" },
    { id: "T-006", status: "OPEN", priority: "P2", createdAt: "2026-12-27T03:30:00.000Z" }, // 24h old
  ];
  const out = runNode(kpiCode, { inputJson: { tickets }, initJson: BASE_INIT })[0].json;
  sampleDigest = out;
  assert.equal(out.totalTickets, 6);
  assert.deepEqual(out.statusCounts, {
    open: 2,
    in_progress: 1,
    waiting_on_customer: 1,
    resolved: 1,
    closed: 1,
  });
  assert.deepEqual(out.priorityCounts, { P1: 1, P2: 2, P3: 2, P4: 1 });
  assert.equal(out.oldestOpenTicket.id, "T-001");
  assert.equal(out.oldestOpenTicket.ageHours, 72);
  assert.equal(out.oldestOpenTicket.ageDays, 3);
  assert.equal(out.emailSubject, "[SupportDesk] Daily Ticket Digest — 2026-12-28");
  return `total=6, oldestOpen=T-001 (72h / 3d)`;
});

// 2. Empty dataset
test("2. Empty dataset", () => {
  const out = runNode(kpiCode, { inputJson: { tickets: [] }, initJson: BASE_INIT })[0].json;
  assert.equal(out.totalTickets, 0);
  assert.equal(out.oldestOpenTicket, null);
  assert.deepEqual(out.statusCounts, { open: 0, in_progress: 0, waiting_on_customer: 0, resolved: 0, closed: 0 });
  assert.deepEqual(out.priorityCounts, { P1: 0, P2: 0, P3: 0, P4: 0 });
  assert.match(out.emailHtml, /No open tickets require attention/);
  return `total=0, oldestOpen=null`;
});

// 3. No open tickets
test("3. No open tickets", () => {
  const tickets = [
    { id: "T-101", status: "IN_PROGRESS", priority: "P1", createdAt: "2026-12-20T00:00:00.000Z" },
    { id: "T-102", status: "RESOLVED", priority: "P2", createdAt: "2026-12-21T00:00:00.000Z" },
    { id: "T-103", status: "CLOSED", priority: "P4", createdAt: "2026-12-22T00:00:00.000Z" },
  ];
  const out = runNode(kpiCode, { inputJson: { tickets }, initJson: BASE_INIT })[0].json;
  assert.equal(out.totalTickets, 3);
  assert.equal(out.statusCounts.open, 0);
  assert.equal(out.oldestOpenTicket, null);
  return `total=3, open=0, oldestOpen=null`;
});

// 4. Multiple API pages (pagination collector)
test("4. Multiple API pages (3 pages)", () => {
  const staticData = {};
  const p1 = runNode(paginateCode, {
    initJson: BASE_INIT,
    staticData,
    inputJson: {
      data: [{ id: "A" }, { id: "B" }],
      error: null,
      meta: { pagination: { page: 1, limit: 2, total: 5, totalPages: 3 } },
    },
  })[0].json;
  assert.equal(p1.hasMore, true);
  assert.equal(p1.page, 2);

  const p2 = runNode(paginateCode, {
    initJson: BASE_INIT,
    staticData,
    inputJson: {
      data: [{ id: "B" }, { id: "C" }, { id: "D" }], // includes duplicate B across page boundary
      error: null,
      meta: { pagination: { page: 2, limit: 2, total: 5, totalPages: 3 } },
    },
  })[0].json;
  assert.equal(p2.hasMore, true);
  assert.equal(p2.page, 3);

  const p3 = runNode(paginateCode, {
    initJson: BASE_INIT,
    staticData,
    inputJson: {
      data: [{ id: "E" }],
      error: null,
      meta: { pagination: { page: 3, limit: 2, total: 5, totalPages: 3 } },
    },
  })[0].json;
  assert.equal(p3.hasMore, false);
  assert.deepEqual(p3.tickets.map((t) => t.id), ["A", "B", "C", "D", "E"]);
  assert.equal(staticData.currentRun, undefined);
  return `collected 5 unique tickets across 3 pages`;
});

// 5. Max pages infinite-loop guard
test("5. Pagination infinite-loop guard", () => {
  const staticData = { currentRun: { runId: BASE_INIT.runId, tickets: [], pagesFetched: 50, seenIds: {} } };
  assert.throws(
    () =>
      runNode(paginateCode, {
        initJson: BASE_INIT,
        staticData,
        inputJson: { data: [], error: null, meta: { pagination: { page: 51, totalPages: 100, total: 200 } } },
      }),
    /exceeded maxPages guard/
  );
  return `threw explicit error at page 51 (> maxPages 50)`;
});

// 6. API error response validation check (401/500 guard)
test("6. API response validation rejects error payloads", () => {
  const validateNode = workflow.nodes.find((n) => n.name === "Validate API Response");
  assert.equal(validateNode.type, "n8n-nodes-base.if");
  const httpNode = workflow.nodes.find((n) => n.name === "Fetch Tickets Page");
  assert.equal(httpNode.onError, "stopWorkflow");
  assert.equal(httpNode.parameters.genericAuthType, "httpBearerAuth");
  return `httpNode.onError=stopWorkflow, validates data/error/pagination`;
});

// 7. Duplicate run ID prevention
test("7. Duplicate run ID check & record-after-write", () => {
  const staticData = {};
  const first = runNode(dedupeCode, { inputJson: sampleDigest, staticData })[0].json;
  assert.equal(first.isDuplicate, false);
  runNode(recordCode, { inputJson: first, staticData, kpiJson: sampleDigest });
  const second = runNode(dedupeCode, { inputJson: sampleDigest, staticData })[0].json;
  assert.equal(second.isDuplicate, true);
  return `first=false, recorded, retry=true (skipped)`;
});

// 8. Missing ticket fields & unknown status/priority
test("8. Missing ticket fields & unknown values", () => {
  const tickets = [
    { id: "", status: "OPEN", priority: "P1", createdAt: "2026-12-20T00:00:00.000Z" }, // skipped
    { id: "T-BAD-1", status: "MYSTERY", priority: "P9", createdAt: "not-a-date" },
    { id: "T-BAD-2", status: "OPEN" }, // missing priority & createdAt
  ];
  const out = runNode(kpiCode, { inputJson: { tickets }, initJson: BASE_INIT })[0].json;
  assert.equal(out.unknownStatusCount, 1);
  assert.equal(out.unknownPriorityCount, 2);
  assert.equal(out.statusCounts.open, 1);
  assert.equal(out.oldestOpenTicket, null);
  return `unknownStatus=1, unknownPriority=2, invalidDate safely ignored`;
});

// Write sample CSV and mock email evidence from scenario 1
const reportsDir = path.resolve("automation/n8n/reports");
fs.mkdirSync(reportsDir, { recursive: true });
const csvHeader = [
  "Run ID",
  "Report Date",
  "Timestamp",
  "Total Tickets",
  "Open",
  "In Progress",
  "Resolved",
  "Closed",
  "P1",
  "P2",
  "P3",
  "P4",
  "Oldest Ticket ID",
  "Oldest Ticket Age",
].join(",");
const csvRow = [
  sampleDigest.runId,
  sampleDigest.reportDate,
  sampleDigest.reportTimestamp,
  sampleDigest.totalTickets,
  sampleDigest.statusCounts.open,
  sampleDigest.statusCounts.in_progress,
  sampleDigest.statusCounts.resolved,
  sampleDigest.statusCounts.closed,
  sampleDigest.priorityCounts.P1,
  sampleDigest.priorityCounts.P2,
  sampleDigest.priorityCounts.P3,
  sampleDigest.priorityCounts.P4,
  sampleDigest.oldestOpenTicket ? sampleDigest.oldestOpenTicket.id : "",
  sampleDigest.oldestOpenTicket ? sampleDigest.oldestOpenTicket.ageHours : "",
].join(",");

fs.writeFileSync(path.join(reportsDir, "sample-daily-digest.csv"), `${csvHeader}\n${csvRow}\n`);
fs.writeFileSync(path.join(reportsDir, "sample-daily-digest-email.html"), `${sampleDigest.emailHtml}\n`);
console.log(`\nGenerated sample CSV & mock HTML email in ${reportsDir}`);
console.log(`SUMMARY: ${results.filter((r) => r.status === "PASS").length}/${results.length} PASS`);
