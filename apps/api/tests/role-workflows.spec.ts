import { describe, it, expect, beforeAll, afterAll } from "@jest/globals";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma, disconnectDatabase } from "../src/config/database.js";
import { disconnectRedis } from "../src/config/redis.js";
import { UserRole, TicketStatus, TicketPriority } from "../src/generated/prisma/enums.js";
import {
  assertTestDatabase,
  cleanTestDatabase,
  createTestUser,
  createAuthHeaders,
} from "./helpers/testDb.js";

describe("SupportDesk — Role-Based Workflows Integration Suite (Day 21 Redesign)", () => {
  let customerA: { id: string; email: string; role: UserRole };
  let customerB: { id: string; email: string; role: UserRole };
  let agentOne: { id: string; email: string; role: UserRole };
  let agentTwo: { id: string; email: string; role: UserRole };
  let adminUser: { id: string; email: string; role: UserRole };

  beforeAll(async () => {
    assertTestDatabase();
    await cleanTestDatabase();

    customerA = await createTestUser({
      name: "Customer Alice",
      email: "alice.workflow@example.com",
      role: UserRole.CUSTOMER,
    });

    customerB = await createTestUser({
      name: "Customer Bob",
      email: "bob.workflow@example.com",
      role: UserRole.CUSTOMER,
    });

    agentOne = await createTestUser({
      name: "Agent Sarah",
      email: "sarah.workflow@supportdesk.internal",
      role: UserRole.AGENT,
    });

    agentTwo = await createTestUser({
      name: "Agent Marcus",
      email: "marcus.workflow@supportdesk.internal",
      role: UserRole.AGENT,
    });

    adminUser = await createTestUser({
      name: "Admin Super",
      email: "admin.workflow@supportdesk.internal",
      role: UserRole.ADMIN,
    });
  });

  afterAll(async () => {
    await Promise.allSettled([
      cleanTestDatabase(),
      disconnectDatabase(),
      disconnectRedis(),
    ]);
  });

  let createdTicketId: string;

  describe("1. Customer Portal Workflow & Enforcements", () => {
    it("allows Customer to submit a ticket (defaults to unassigned, createdById derived from JWT)", async () => {
      const res = await request(app)
        .post("/api/v1/tickets")
        .set(createAuthHeaders(customerA))
        .send({
          title: "Payment gateway error during checkout",
          description: "Stripe modal failed with error code 500 when purchasing subscription.",
          priority: "P1",
          category: "Billing",
        });

      expect(res.status).toBe(201);
      expect(res.body.data.id).toBeDefined();
      expect(res.body.data.createdById).toBe(customerA.id);
      expect(res.body.data.assigneeId).toBeNull();
      expect(res.body.data.status).toBe("OPEN");

      createdTicketId = res.body.data.id;
    });

    it("strictly blocks Customer from specifying an assignee upon ticket creation", async () => {
      const res = await request(app)
        .post("/api/v1/tickets")
        .set(createAuthHeaders(customerA))
        .send({
          title: "Attempts to self-assign agent",
          description: "Customer tries to force ticket to Agent Sarah.",
          assigneeId: agentOne.id,
        });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });

    it("strictly prevents Customer from modifying ticket status or assignee", async () => {
      const res = await request(app)
        .patch(`/api/v1/tickets/${createdTicketId}`)
        .set(createAuthHeaders(customerA))
        .send({
          status: "RESOLVED",
          assigneeId: agentOne.id,
        });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });

    it("prevents Customer from viewing other customers' tickets (returns 404 for tenant isolation)", async () => {
      const res = await request(app)
        .get(`/api/v1/tickets/${createdTicketId}`)
        .set(createAuthHeaders(customerB));

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("NOT_FOUND");
    });

    it("prevents Customer from creating internal notes (returns 403 Forbidden)", async () => {
      const res = await request(app)
        .post(`/api/v1/tickets/${createdTicketId}/comments`)
        .set(createAuthHeaders(customerA))
        .send({
          body: "Trying to forge an internal note",
          isInternal: true,
        });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });

    it("allows Customer to submit a public reply to support team", async () => {
      const res = await request(app)
        .post(`/api/v1/tickets/${createdTicketId}/comments`)
        .set(createAuthHeaders(customerA))
        .send({
          body: "I attempted the transaction again from Chrome and it failed again.",
        });

      expect(res.status).toBe(201);
      expect(res.body.data.isInternal).toBe(false);
      expect(res.body.data.authorId).toBe(customerA.id);
    });
  });

  describe("2. Agent Workspace Workflow & Queue Triage", () => {
    it("allows Agent to query unassigned queue (assigneeId=unassigned)", async () => {
      const res = await request(app)
        .get("/api/v1/tickets?assigneeId=unassigned")
        .set(createAuthHeaders(agentOne));

      expect(res.status).toBe(200);
      const ticket = res.body.data.find((t: any) => t.id === createdTicketId);
      expect(ticket).toBeDefined();
      expect(ticket.assigneeId).toBeNull();
    });

    it("allows Agent to claim an unassigned ticket to themselves", async () => {
      const res = await request(app)
        .patch(`/api/v1/tickets/${createdTicketId}`)
        .set(createAuthHeaders(agentOne))
        .send({
          assigneeId: agentOne.id,
          status: "IN_PROGRESS",
        });

      expect(res.status).toBe(200);
      expect(res.body.data.assigneeId).toBe(agentOne.id);
      expect(res.body.data.status).toBe("IN_PROGRESS");
    });

    it("verifies ticket now appears in Agent's assigned queue", async () => {
      const res = await request(app)
        .get(`/api/v1/tickets?assigneeId=${agentOne.id}`)
        .set(createAuthHeaders(agentOne));

      expect(res.status).toBe(200);
      const ticket = res.body.data.find((t: any) => t.id === createdTicketId);
      expect(ticket).toBeDefined();
    });

    it("allows Agent to post an internal note hidden from customer", async () => {
      const res = await request(app)
        .post(`/api/v1/tickets/${createdTicketId}/comments`)
        .set(createAuthHeaders(agentOne))
        .send({
          body: "Checking Stripe webhook logs on server EU-2. Looks like a timeout on their side.",
          isInternal: true,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.isInternal).toBe(true);
    });

    it("strictly hides internal note from Customer in comments list", async () => {
      const res = await request(app)
        .get(`/api/v1/tickets/${createdTicketId}/comments`)
        .set(createAuthHeaders(customerA));

      expect(res.status).toBe(200);
      const internalComments = res.body.data.filter((c: any) => c.isInternal === true);
      expect(internalComments.length).toBe(0);
    });

    it("shows internal note to Agent and Admin in comments list", async () => {
      const res = await request(app)
        .get(`/api/v1/tickets/${createdTicketId}/comments`)
        .set(createAuthHeaders(agentOne));

      expect(res.status).toBe(200);
      const internalComments = res.body.data.filter((c: any) => c.isInternal === true);
      expect(internalComments.length).toBe(1);
    });

    it("allows Agent to resolve the ticket", async () => {
      const res = await request(app)
        .patch(`/api/v1/tickets/${createdTicketId}`)
        .set(createAuthHeaders(agentOne))
        .send({
          status: "RESOLVED",
        });

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe("RESOLVED");
    });
  });

  describe("3. Admin Console Workflow & Governance", () => {
    it("allows Admin to view all organisation tickets with full relations", async () => {
      const res = await request(app)
        .get("/api/v1/tickets")
        .set(createAuthHeaders(adminUser));

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it("allows Admin to reassign ticket to another agent", async () => {
      const res = await request(app)
        .patch(`/api/v1/tickets/${createdTicketId}`)
        .set(createAuthHeaders(adminUser))
        .send({
          assigneeId: agentTwo.id,
        });

      expect(res.status).toBe(200);
      expect(res.body.data.assigneeId).toBe(agentTwo.id);
    });

    it("allows Admin to query system audit logs", async () => {
      const res = await request(app)
        .get("/api/v1/audit-logs")
        .set(createAuthHeaders(adminUser));

      expect(res.status).toBe(200);
      expect(res.body.data).toBeDefined();
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("blocks non-Admin from accessing audit logs with 403 Forbidden", async () => {
      const agentRes = await request(app)
        .get("/api/v1/audit-logs")
        .set(createAuthHeaders(agentOne));
      expect(agentRes.status).toBe(403);

      const custRes = await request(app)
        .get("/api/v1/audit-logs")
        .set(createAuthHeaders(customerA));
      expect(custRes.status).toBe(403);
    });

    it("prevents deleting tickets with existing comments (business rule enforcement)", async () => {
      const res = await request(app)
        .delete(`/api/v1/tickets/${createdTicketId}`)
        .set(createAuthHeaders(adminUser));

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("BAD_REQUEST");
    });
  });

  describe("4. Dashboard Role-Based Statistics (GET /api/v1/tickets/stats)", () => {
    it("returns Customer-scoped counts", async () => {
      const res = await request(app)
        .get("/api/v1/tickets/stats")
        .set(createAuthHeaders(customerA));

      expect(res.status).toBe(200);
      expect(res.body.data.role).toBe("CUSTOMER");
      expect(res.body.data.counts.total).toBe(1);
      expect(res.body.data.counts.resolved).toBe(1);
      expect(res.body.data.recentTickets.length).toBe(1);
    });

    it("returns Agent-scoped counts including assigned and unassigned queues", async () => {
      const res = await request(app)
        .get("/api/v1/tickets/stats")
        .set(createAuthHeaders(agentTwo));

      expect(res.status).toBe(200);
      expect(res.body.data.role).toBe("AGENT");
      expect(res.body.data.counts).toHaveProperty("myAssigned");
      expect(res.body.data.counts).toHaveProperty("unassigned");
      expect(res.body.data.counts).toHaveProperty("resolvedToday");
    });

    it("returns Admin organisation-wide totals, agent workload, and recent activity", async () => {
      const res = await request(app)
        .get("/api/v1/tickets/stats")
        .set(createAuthHeaders(adminUser));

      expect(res.status).toBe(200);
      expect(res.body.data.role).toBe("ADMIN");
      expect(res.body.data.counts).toHaveProperty("totalTickets");
      expect(res.body.data.counts).toHaveProperty("totalCustomers");
      expect(res.body.data.counts).toHaveProperty("totalAgents");
      expect(res.body.data.workloadByAgent).toBeDefined();
      expect(res.body.data.recentActivity).toBeDefined();
    });
  });
});
