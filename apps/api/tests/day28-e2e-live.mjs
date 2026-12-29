// SupportDesk Day 28 — Live Full-Stack Functional, Security & E2E API Test Suite
// Runs against live Docker stack: API (localhost:5001), PostgreSQL (supportdesk-db), Redis (supportdesk-redis).
// Creates ONLY synthetic test records and cleans them all up in finally{}.
// Never prints passwords, JWTs, or secrets.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";

const API = "http://localhost:5001";
const V1 = `${API}/api/v1`;
const DEV_PW = "Password123!";

const results = [];
async function test(category, id, name, fn) {
  try {
    const evidence = await fn();
    results.push({ category, id, name, status: "PASS", evidence });
    console.log(`PASS | ${category} | ${id} | ${name} | ${evidence}`);
  } catch (err) {
    results.push({ category, id, name, status: "FAIL", evidence: err.message });
    console.error(`FAIL | ${category} | ${id} | ${name} | ${err.message}`);
    process.exitCode = 1;
  }
}

async function req(path, { method = "GET", token, body, headers = {} } = {}) {
  const h = { ...headers };
  if (token) h.Authorization = `Bearer ${token}`;
  if (body !== undefined) h["Content-Type"] = "application/json";
  const res = await fetch(`${V1}${path}`, {
    method,
    headers: h,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, json };
}

function psql(sql) {
  return execFileSync(
    "docker",
    ["exec", "supportdesk-db", "psql", "-U", "supportdesk_user", "-d", "supportdesk", "-qtAc", sql],
    { encoding: "utf8" }
  ).trim();
}

const createdTicketIds = [];
const createdCommentIds = [];

async function login(email, password = DEV_PW) {
  const r = await req("/auth/login", { method: "POST", body: { email, password } });
  assert.equal(r.status, 200, `Login failed for ${email}: HTTP ${r.status}`);
  assert.equal(r.json.data.user.passwordHash, undefined, "passwordHash leaked!");
  assert.equal(r.json.data.user.password, undefined, "password leaked!");
  return { token: r.json.data.accessToken, user: r.json.data.user };
}

(async () => {
  // Login once per role to respect the 5/15m Redis-backed login rate limiter (4 logins total).
  // Use unique X-Forwarded-For per call if needed, but 4 logins stays under the 5/15m production cap!
  const admin = await login("admin@supportdesk.com");
  const agent1 = await login("agent@supportdesk.com");
  const agent2 = await login("priya.kapoor@supportdesk.internal");
  const custA = await login("alice.moreau@example.com");
  const custB = await login("ben.okafor@example.com");

  try {
    // ── 1. AUTHENTICATION & AUTHORIZATION ───────────────────────────────────
    await test("Authentication", "AUTH-01", "Valid login returns JWT without passwordHash", async () => {
      assert.ok(admin.token && admin.token.split(".").length === 3);
      assert.equal(admin.user.role, "ADMIN");
      return `HTTP 200, role=ADMIN, passwordHash omitted`;
    });

    await test("Authentication", "AUTH-02", "Missing JWT returns 401", async () => {
      const r = await req("/tickets");
      assert.equal(r.status, 401);
      return `HTTP ${r.status}`;
    });

    await test("Authentication", "AUTH-03", "Invalid JWT signature returns 401", async () => {
      const parts = agent1.token.split(".");
      const badToken = `${parts[0]}.${parts[1]}.invalid_signature_xyz`;
      const r = await req("/tickets", { token: badToken });
      assert.equal(r.status, 401);
      return `HTTP ${r.status}`;
    });

    await test("Authentication", "AUTH-04", "Malformed Authorization header returns 401", async () => {
      const r = await req("/tickets", { headers: { Authorization: "Basic abc123" } });
      assert.equal(r.status, 401);
      return `HTTP ${r.status}`;
    });

    await test("Authentication", "AUTH-05", "AGENT cannot access ADMIN users endpoint (403)", async () => {
      const r = await req("/users", { token: agent1.token });
      assert.equal(r.status, 403);
      return `HTTP ${r.status}`;
    });

    await test("Authentication", "AUTH-06", "CUSTOMER cannot access ADMIN users endpoint (403)", async () => {
      const r = await req("/users", { token: custA.token });
      assert.equal(r.status, 403);
      return `HTTP ${r.status}`;
    });

    await test("Authentication", "AUTH-07", "CUSTOMER cannot call AI suggest-reply (403)", async () => {
      const r = await req("/tickets/00000002-0000-0000-0000-000000000001/ai/suggest-reply", {
        method: "POST",
        token: custA.token,
        body: {},
      });
      assert.equal(r.status, 403);
      return `HTTP ${r.status}`;
    });

    await test("Authentication", "AUTH-08", "CUSTOMER cannot call AI categorize (403)", async () => {
      const r = await req("/tickets/00000002-0000-0000-0000-000000000001/ai/categorize", {
        method: "POST",
        token: custA.token,
      });
      assert.equal(r.status, 403);
      return `HTTP ${r.status}`;
    });

    // ── 2. TICKET MANAGEMENT LIFECYCLE ──────────────────────────────────────
    let ticketAId = null;
    await test("Tickets", "TKT-01", "Create valid ticket (Customer A) & verify DB persistence", async () => {
      const r = await req("/tickets", {
        method: "POST",
        token: custA.token,
        body: {
          title: "[DAY28-E2E] Synthetic login issue",
          description: "Synthetic test ticket created by Day 28 E2E suite.",
          priority: "P2",
          category: "Account",
        },
      });
      assert.equal(r.status, 201);
      ticketAId = r.json.data.id;
      createdTicketIds.push(ticketAId);
      const dbCount = psql(`SELECT count(*) FROM tickets WHERE id = '${ticketAId}';`);
      assert.equal(dbCount, "1");
      return `HTTP 201, id=${ticketAId}, DB_verified=1`;
    });

    await test("Tickets", "TKT-02", "Reject missing required fields (400)", async () => {
      const r = await req("/tickets", { method: "POST", token: custA.token, body: { title: "Hi" } });
      assert.equal(r.status, 400);
      return `HTTP ${r.status}`;
    });

    await test("Tickets", "TKT-03", "Reject invalid priority enum (400)", async () => {
      const r = await req("/tickets", {
        method: "POST",
        token: custA.token,
        body: { title: "Bad priority test", description: "Valid description text", priority: "P99" },
      });
      assert.equal(r.status, 400);
      return `HTTP ${r.status}`;
    });

    await test("Tickets", "TKT-04", "Reject invalid UUID ticket ID (400)", async () => {
      const r = await req("/tickets/not-a-valid-uuid", { token: agent1.token });
      assert.equal(r.status, 400);
      return `HTTP ${r.status}`;
    });

    await test("Tickets", "TKT-05", "Assign ticket to Agent 1 & verify appears in Agent 1 assigned list", async () => {
      const upd = await req(`/tickets/${ticketAId}`, {
        method: "PATCH",
        token: admin.token,
        body: { assigneeId: agent1.user.id, priority: "P1", status: "IN_PROGRESS" },
      });
      assert.equal(upd.status, 200);
      assert.equal(upd.json.data.assigneeId, agent1.user.id);
      assert.equal(upd.json.data.priority, "P1");
      assert.equal(upd.json.data.status, "IN_PROGRESS");

      const list = await req(`/tickets?assigneeId=${agent1.user.id}&limit=100`, { token: agent1.token });
      assert.equal(list.status, 200);
      assert.ok(list.json.data.some((t) => t.id === ticketAId), "Ticket missing from Agent 1 assigned queue");
      return `HTTP 200, assigned to agent1, visible in assigned queue`;
    });

    await test("Tickets", "TKT-06", "Both agents see exact same shared ticket list", async () => {
      const a1 = await req("/tickets?limit=100", { token: agent1.token });
      const a2 = await req("/tickets?limit=100", { token: agent2.token });
      const ids1 = a1.json.data.map((t) => t.id).sort();
      const ids2 = a2.json.data.map((t) => t.id).sort();
      assert.deepEqual(ids1, ids2);
      return `both agents see ${ids1.length} identical tickets`;
    });

    await test("Tickets", "TKT-07", "Resolve, reopen, and close lifecycle transitions", async () => {
      const r1 = await req(`/tickets/${ticketAId}`, { method: "PATCH", token: agent1.token, body: { status: "RESOLVED" } });
      assert.equal(r1.status, 200);
      assert.equal(r1.json.data.status, "RESOLVED");
      const r2 = await req(`/tickets/${ticketAId}`, { method: "PATCH", token: agent1.token, body: { status: "OPEN" } });
      assert.equal(r2.status, 200);
      assert.equal(r2.json.data.status, "OPEN");
      const r3 = await req(`/tickets/${ticketAId}`, { method: "PATCH", token: agent1.token, body: { status: "CLOSED" } });
      assert.equal(r3.status, 200);
      assert.equal(r3.json.data.status, "CLOSED");
      return `RESOLVED -> OPEN -> CLOSED all HTTP 200`;
    });

    await test("Tickets", "TKT-08", "Search, status, priority filters & pagination", async () => {
      const s = await req("/tickets?search=DAY28-E2E&status=CLOSED&priority=P1&page=1&limit=10", { token: agent1.token });
      assert.equal(s.status, 200);
      assert.ok(s.json.data.some((t) => t.id === ticketAId));
      assert.ok(s.json.meta.pagination);
      return `matched ${s.json.data.length} ticket with combined filters`;
    });

    // ── 3. COMMENTS & INTERNAL VISIBILITY ───────────────────────────────────
    await test("Comments", "CMT-01", "Agent posts internal note & public reply", async () => {
      const internal = await req(`/tickets/${ticketAId}/comments`, {
        method: "POST",
        token: agent1.token,
        body: { body: "[DAY28-E2E] Internal escalation note — staff only", isInternal: true },
      });
      assert.equal(internal.status, 201);
      createdCommentIds.push(internal.json.data.id);

      const pub = await req(`/tickets/${ticketAId}/comments`, {
        method: "POST",
        token: agent1.token,
        body: { body: "[DAY28-E2E] Public customer update", isInternal: false },
      });
      assert.equal(pub.status, 201);
      createdCommentIds.push(pub.json.data.id);
      return `internal + public created (HTTP 201)`;
    });

    await test("Comments", "CMT-02", "CUSTOMER cannot see internal comments", async () => {
      const r = await req(`/tickets/${ticketAId}/comments`, { token: custA.token });
      assert.equal(r.status, 200);
      assert.ok(r.json.data.every((c) => c.isInternal === false), "Internal comment leaked to customer!");
      assert.ok(r.json.data.some((c) => c.body.includes("Public customer update")));
      return `returned ${r.json.data.length} public comment(s); 0 internal leaked`;
    });

    await test("Comments", "CMT-03", "CUSTOMER cannot create internal comment (403)", async () => {
      const r = await req(`/tickets/${ticketAId}/comments`, {
        method: "POST",
        token: custA.token,
        body: { body: "Trying internal spoof", isInternal: true },
      });
      assert.equal(r.status, 403);
      return `HTTP ${r.status}`;
    });

    await test("Comments", "CMT-04", "Reject empty comment body (400)", async () => {
      const r = await req(`/tickets/${ticketAId}/comments`, {
        method: "POST",
        token: agent1.token,
        body: { body: "   " },
      });
      assert.equal(r.status, 400);
      return `HTTP ${r.status}`;
    });

    // ── 4. SECURITY & CROSS-CUSTOMER / IDOR ISOLATION ───────────────────────
    await test("Security", "SEC-01", "Customer B cannot read Customer A ticket (404 anti-enum)", async () => {
      const r = await req(`/tickets/${ticketAId}`, { token: custB.token });
      assert.equal(r.status, 404);
      return `HTTP ${r.status}`;
    });

    await test("Security", "SEC-02", "Customer B cannot update Customer A ticket (404)", async () => {
      const r = await req(`/tickets/${ticketAId}`, {
        method: "PATCH",
        token: custB.token,
        body: { title: "Hijacked title" },
      });
      assert.equal(r.status, 404);
      return `HTTP ${r.status}`;
    });

    await test("Security", "SEC-03", "Customer B cannot list/read Customer A comments (404)", async () => {
      const r = await req(`/tickets/${ticketAId}/comments`, { token: custB.token });
      assert.equal(r.status, 404);
      return `HTTP ${r.status}`;
    });

    await test("Security", "SEC-04", "SQL injection attempt in search param handled safely", async () => {
      const r = await req("/tickets?search=' OR 1=1 --", { token: agent1.token });
      assert.equal(r.status, 200);
      assert.ok(Array.isArray(r.json.data));
      assert.equal(r.json.data.length, 0);
      return `HTTP 200, 0 rows leaked (parameterized query)`;
    });

    await test("Security", "SEC-05", "Security headers (Helmet) present on API responses", async () => {
      const res = await fetch(`${API}/health`);
      assert.equal(res.headers.get("x-content-type-options"), "nosniff");
      assert.equal(res.headers.get("x-frame-options"), "SAMEORIGIN");
      assert.ok(res.headers.get("x-request-id"));
      return `nosniff, SAMEORIGIN, X-Request-Id verified`;
    });

    await test("Security", "SEC-06", "AGENT cannot delete tickets (403)", async () => {
      const r = await req(`/tickets/${ticketAId}`, { method: "DELETE", token: agent1.token });
      assert.equal(r.status, 403);
      return `HTTP ${r.status}`;
    });

    // ── 5. DATABASE & REDIS HEALTH ──────────────────────────────────────────
    await test("Database", "DB-01", "Health probe reports PostgreSQL & Redis UP", async () => {
      const res = await fetch(`${API}/health`);
      const body = await res.json();
      assert.equal(res.status, 200);
      assert.equal(body.data.checks.database.status, "up");
      assert.equal(body.data.checks.redis.status, "up");
      return `db=up (${body.data.checks.database.latencyMs}ms), redis=up (${body.data.checks.redis.latencyMs}ms)`;
    });

    await test("Database", "DB-02", "Redis PING succeeds inside container", async () => {
      const out = execFileSync("docker", ["exec", "supportdesk-redis", "redis-cli", "ping"], { encoding: "utf8" }).trim();
      assert.equal(out, "PONG");
      return `redis-cli ping -> ${out}`;
    });

    await test("Database", "DB-03", "escalation_events table enforces UNIQUE constraint", async () => {
      const tid = "88888888-8888-8888-8888-000000000028";
      const key = `${tid}:SLA_OVERDUE_P1`;
      try {
        psql(`DELETE FROM escalation_events WHERE ticket_id='${tid}';`);
        const r1 = psql(`INSERT INTO escalation_events (ticket_id, escalation_event_type, priority, sla_deadline, overdue_minutes, recipient_channel, idempotency_key) VALUES ('${tid}','SLA_OVERDUE_P1','P1',NOW()-INTERVAL '2h',120,'lead-test-destination','${key}') ON CONFLICT (ticket_id, escalation_event_type) DO NOTHING RETURNING id;`);
        const r2 = psql(`INSERT INTO escalation_events (ticket_id, escalation_event_type, priority, sla_deadline, overdue_minutes, recipient_channel, idempotency_key) VALUES ('${tid}','SLA_OVERDUE_P1','P1',NOW()-INTERVAL '2h',120,'lead-test-destination','${key}') ON CONFLICT (ticket_id, escalation_event_type) DO NOTHING RETURNING id;`);
        assert.ok(r1.length > 0);
        assert.equal(r2, "");
        return `unique constraint blocked duplicate`;
      } finally {
        psql(`DELETE FROM escalation_events WHERE ticket_id='${tid}';`);
      }
    });
  } finally {
    // Clean up all synthetic test comments and tickets created during this run
    for (const cid of createdCommentIds) {
      psql(`DELETE FROM comments WHERE id = '${cid}';`);
    }
    for (const tid of createdTicketIds) {
      psql(`DELETE FROM audit_logs WHERE "targetId" = '${tid}';`);
      psql(`DELETE FROM tickets WHERE id = '${tid}';`);
    }
    console.log(`\nCLEANUP: removed ${createdCommentIds.length} test comment(s) and ${createdTicketIds.length} test ticket(s).`);
  }

  const passed = results.filter((r) => r.status === "PASS").length;
  console.log(`DAY28_LIVE_E2E_SUMMARY: ${passed}/${results.length} PASS`);
})();
