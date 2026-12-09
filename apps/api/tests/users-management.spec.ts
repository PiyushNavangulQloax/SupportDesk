import { describe, it, expect, beforeAll, afterAll } from "@jest/globals";
import request from "supertest";
import { app } from "../src/app.js";
import { prisma, disconnectDatabase } from "../src/config/database.js";
import { disconnectRedis } from "../src/config/redis.js";
import { UserRole } from "../src/generated/prisma/enums.js";
import {
  assertTestDatabase,
  cleanTestDatabase,
  createTestUser,
  createAuthHeaders,
} from "./helpers/testDb.js";

describe("SupportDesk — Admin User Management Integration Tests", () => {
  let adminUser: { id: string; email: string; role: UserRole };
  let agentUser: { id: string; email: string; role: UserRole };
  let customerUser: { id: string; email: string; role: UserRole };

  beforeAll(async () => {
    assertTestDatabase();
    await cleanTestDatabase();

    adminUser = await createTestUser({
      name: "Super Admin",
      email: "admin.master@supportdesk.internal",
      role: UserRole.ADMIN,
    });

    agentUser = await createTestUser({
      name: "Frontline Agent",
      email: "agent.frontline@supportdesk.internal",
      role: UserRole.AGENT,
    });

    customerUser = await createTestUser({
      name: "Regular Customer",
      email: "customer.reg@example.com",
      role: UserRole.CUSTOMER,
    });
  });

  afterAll(async () => {
    await Promise.allSettled([
      cleanTestDatabase(),
      disconnectDatabase(),
      disconnectRedis(),
    ]);
  });

  describe("1. Access Control & RBAC Enforcement", () => {
    it("rejects unauthenticated requests with 401 Unauthorized", async () => {
      const res = await request(app).get("/api/v1/users");
      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("UNAUTHORIZED");
    });

    it("rejects CUSTOMER access to user management with 403 Forbidden", async () => {
      const res = await request(app)
        .get("/api/v1/users")
        .set(createAuthHeaders(customerUser));

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });

    it("rejects AGENT access to user management with 403 Forbidden", async () => {
      const res = await request(app)
        .get("/api/v1/users")
        .set(createAuthHeaders(agentUser));

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("FORBIDDEN");
    });

    it("allows ADMIN access to list users", async () => {
      const res = await request(app)
        .get("/api/v1/users")
        .set(createAuthHeaders(adminUser));

      expect(res.status).toBe(200);
      expect(res.body.data).toBeInstanceOf(Array);
      expect(res.body.data.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe("2. User Listing, Pagination & Filtering", () => {
    it("never returns passwordHash or sensitive credentials in response", async () => {
      const res = await request(app)
        .get("/api/v1/users")
        .set(createAuthHeaders(adminUser));

      expect(res.status).toBe(200);
      for (const u of res.body.data) {
        expect(u.passwordHash).toBeUndefined();
        expect(u).toHaveProperty("id");
        expect(u).toHaveProperty("name");
        expect(u).toHaveProperty("email");
        expect(u).toHaveProperty("role");
        expect(u).toHaveProperty("isActive");
      }
      expect(JSON.stringify(res.body)).not.toContain("passwordHash");
    });

    it("filters users by role correctly", async () => {
      const res = await request(app)
        .get("/api/v1/users?role=AGENT")
        .set(createAuthHeaders(adminUser));

      expect(res.status).toBe(200);
      expect(res.body.data.every((u: any) => u.role === "AGENT")).toBe(true);
    });

    it("filters users by search query (name or email)", async () => {
      const res = await request(app)
        .get("/api/v1/users?search=frontline")
        .set(createAuthHeaders(adminUser));

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].email).toBe("agent.frontline@supportdesk.internal");
    });

    it("paginates user results and returns proper metadata", async () => {
      const res = await request(app)
        .get("/api/v1/users?page=1&limit=2")
        .set(createAuthHeaders(adminUser));

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(2);
      expect(res.body.meta.page).toBe(1);
      expect(res.body.meta.limit).toBe(2);
      expect(res.body.meta.total).toBeGreaterThanOrEqual(3);
      expect(res.body.meta.totalPages).toBeGreaterThanOrEqual(2);
    });
  });

  describe("3. User Creation (POST /api/v1/users)", () => {
    it("allows Admin to create an AGENT user with audit trail", async () => {
      const res = await request(app)
        .post("/api/v1/users")
        .set(createAuthHeaders(adminUser))
        .send({
          name: "New Tier 2 Agent",
          email: "agent.tier2@supportdesk.internal",
          password: "SecureAgentPass123!",
          role: "AGENT",
        });

      expect(res.status).toBe(201);
      expect(res.body.data.name).toBe("New Tier 2 Agent");
      expect(res.body.data.email).toBe("agent.tier2@supportdesk.internal");
      expect(res.body.data.role).toBe("AGENT");
      expect(res.body.data.isActive).toBe(true);
      expect(res.body.data.passwordHash).toBeUndefined();

      // Verify audit log
      const audit = await prisma.auditLog.findFirst({
        where: {
          action: "USER_CREATED",
          targetId: res.body.data.id,
        },
      });
      expect(audit).not.toBeNull();
      expect(audit?.actorId).toBe(adminUser.id);
    });

    it("allows Admin to create a CUSTOMER user", async () => {
      const res = await request(app)
        .post("/api/v1/users")
        .set(createAuthHeaders(adminUser))
        .send({
          name: "Corporate Customer",
          email: "corp.cust@acme.corp",
          password: "CustSecurePass123!",
          role: "CUSTOMER",
        });

      expect(res.status).toBe(201);
      expect(res.body.data.role).toBe("CUSTOMER");
      expect(res.body.data.isActive).toBe(true);
    });

    it("rejects duplicate email addresses with 409 Conflict", async () => {
      const res = await request(app)
        .post("/api/v1/users")
        .set(createAuthHeaders(adminUser))
        .send({
          name: "Duplicate Person",
          email: "corp.cust@acme.corp",
          password: "AnotherPassword123!",
          role: "CUSTOMER",
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe("CONFLICT");
      expect(res.body.error.message).toContain("already exists");
    });

    it("rejects invalid input (short password, invalid email) with 400 Bad Request", async () => {
      const res = await request(app)
        .post("/api/v1/users")
        .set(createAuthHeaders(adminUser))
        .send({
          name: "X",
          email: "not-an-email",
          password: "short",
          role: "CUSTOMER",
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
    });
  });

  describe("4. Get User Details (GET /api/v1/users/:id)", () => {
    it("returns single user details without passwordHash", async () => {
      const res = await request(app)
        .get(`/api/v1/users/${customerUser.id}`)
        .set(createAuthHeaders(adminUser));

      expect(res.status).toBe(200);
      expect(res.body.data.id).toBe(customerUser.id);
      expect(res.body.data.email).toBe(customerUser.email);
      expect(res.body.data.passwordHash).toBeUndefined();
    });

    it("returns 404 for non-existent UUID", async () => {
      const res = await request(app)
        .get("/api/v1/users/00000000-0000-4000-8000-000000009999")
        .set(createAuthHeaders(adminUser));

      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe("NOT_FOUND");
    });
  });

  describe("5. Update User Profile & Role (PATCH /api/v1/users/:id)", () => {
    it("allows Admin to update user name and role with audit trail", async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${customerUser.id}`)
        .set(createAuthHeaders(adminUser))
        .send({
          name: "Promoted Customer To Agent",
          role: "AGENT",
        });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe("Promoted Customer To Agent");
      expect(res.body.data.role).toBe("AGENT");

      // Verify role change audit entry
      const audit = await prisma.auditLog.findFirst({
        where: {
          action: "USER_ROLE_UPDATED",
          targetId: customerUser.id,
        },
      });
      expect(audit).not.toBeNull();
      expect(audit?.details).toMatchObject({
        previousRole: "CUSTOMER",
        newRole: "AGENT",
      });
    });
  });

  describe("6. Deactivate & Reactivate User (PATCH /api/v1/users/:id/status)", () => {
    let testTargetUser: { id: string; email: string };

    beforeAll(async () => {
      testTargetUser = await createTestUser({
        name: "To Deactivate",
        email: "deactivate.me@example.com",
        password: "ValidPassword123!",
        role: UserRole.CUSTOMER,
      });
    });

    it("prevents Admin from accidentally deactivating their own account", async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${adminUser.id}/status`)
        .set(createAuthHeaders(adminUser))
        .send({ isActive: false });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("BAD_REQUEST");
      expect(res.body.error.message).toContain("own administrator account");
    });

    it("allows Admin to deactivate another user's account", async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${testTargetUser.id}/status`)
        .set(createAuthHeaders(adminUser))
        .send({ isActive: false });

      expect(res.status).toBe(200);
      expect(res.body.data.isActive).toBe(false);

      // Verify audit entry
      const audit = await prisma.auditLog.findFirst({
        where: {
          action: "USER_DEACTIVATED",
          targetId: testTargetUser.id,
        },
      });
      expect(audit).not.toBeNull();
    });

    it("strictly prevents deactivated users from logging in", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: "deactivate.me@example.com",
          password: "ValidPassword123!",
        });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("UNAUTHORIZED");
      expect(res.body.error.message).toContain("deactivated");
    });

    it("allows Admin to reactivate an inactive account", async () => {
      const res = await request(app)
        .patch(`/api/v1/users/${testTargetUser.id}/status`)
        .set(createAuthHeaders(adminUser))
        .send({ isActive: true });

      expect(res.status).toBe(200);
      expect(res.body.data.isActive).toBe(true);

      // Verify user can now log in
      const loginRes = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: "deactivate.me@example.com",
          password: "ValidPassword123!",
        });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.data.accessToken).toBeDefined();
    });
  });
});
