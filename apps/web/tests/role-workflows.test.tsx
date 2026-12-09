import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Sidebar } from "../src/components/layout/Sidebar";
import { DashboardPage } from "../src/pages/DashboardPage";
import { TicketDetail } from "../src/features/tickets/components/TicketDetail";
import { TicketList } from "../src/features/tickets/components/TicketList";
import { AuthProvider } from "../src/lib/auth";
import * as ticketsApi from "../src/features/tickets/api/tickets.api";
import * as usersApi from "../src/features/users/api/users.api";
import type { Ticket, Comment } from "../src/features/tickets/types";

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

const mockTicketUnassigned: Ticket = {
  id: "ticket-wf-101",
  title: "Cloud SQL database connection leak",
  description: "Connections are not being closed properly after heavy batch processing.",
  status: "OPEN",
  priority: "P1",
  category: "Database",
  createdById: "cust-1",
  assigneeId: null,
  slaDueAt: "2026-11-28T00:00:00.000Z",
  createdAt: "2026-11-27T08:00:00.000Z",
  updatedAt: "2026-11-27T08:00:00.000Z",
  createdBy: {
    id: "cust-1",
    name: "Customer Cathy",
    email: "cathy@client.com",
    role: "CUSTOMER",
  },
  assignee: null,
};

const mockTicketAssigned: Ticket = {
  ...mockTicketUnassigned,
  id: "ticket-wf-102",
  status: "IN_PROGRESS",
  assigneeId: "agent-1",
  assignee: {
    id: "agent-1",
    name: "Agent Sarah",
    email: "sarah@supportdesk.internal",
    role: "AGENT",
  },
};

const mockComments: Comment[] = [
  {
    id: "c-1",
    ticketId: "ticket-wf-101",
    authorId: "cust-1",
    body: "Please help, production database is running out of connections.",
    isInternal: false,
    createdAt: "2026-11-27T08:05:00.000Z",
    author: {
      id: "cust-1",
      name: "Customer Cathy",
      email: "cathy@client.com",
      role: "CUSTOMER",
    },
  },
  {
    id: "c-2",
    ticketId: "ticket-wf-101",
    authorId: "agent-1",
    body: "Internal note: checking connection pool limits in Helm values.",
    isInternal: true,
    createdAt: "2026-11-27T08:15:00.000Z",
    author: {
      id: "agent-1",
      name: "Agent Sarah",
      email: "sarah@supportdesk.internal",
      role: "AGENT",
    },
  },
];

describe("SupportDesk — Full-Stack Role-Based Workflows Verification", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:5001/api/v1");
  });

  function setupSession(role: "CUSTOMER" | "AGENT" | "ADMIN", name = "Test User") {
    sessionStorage.setItem("supportdesk_access_token", `token-${role.toLowerCase()}`);
    sessionStorage.setItem(
      "supportdesk_user",
      JSON.stringify({
        id: `user-${role.toLowerCase()}`,
        email: `${role.toLowerCase()}@supportdesk.test`,
        name,
        role,
        isActive: true,
      })
    );
  }

  describe("1. Customer Portal Experience", () => {
    beforeEach(() => {
      setupSession("CUSTOMER", "Customer Cathy");
    });

    it("renders Customer-specific Sidebar items (Dashboard, My Tickets, Create Ticket, Profile)", () => {
      render(
        <QueryClientProvider client={createTestQueryClient()}>
          <MemoryRouter>
            <AuthProvider>
              <Sidebar />
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>
      );

      expect(screen.getAllByRole("link", { name: /dashboard/i })[0]).toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: /my tickets/i })[0]).toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: /create ticket/i })[0]).toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: /profile/i })[0]).toBeInTheDocument();

      // Hides staff controls
      expect(screen.queryByRole("link", { name: /user management/i })).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /activity logs/i })).not.toBeInTheDocument();
    });

    it("renders Customer Dashboard with personal metric cards and 'Create New Ticket' button", async () => {
      vi.spyOn(ticketsApi, "getTicketStats").mockResolvedValue({
        role: "CUSTOMER",
        counts: { open: 2, inProgress: 1, resolved: 5, total: 8 },
        recentTickets: [mockTicketUnassigned],
      });

      render(
        <QueryClientProvider client={createTestQueryClient()}>
          <MemoryRouter>
            <AuthProvider>
              <DashboardPage />
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId("customer-metrics")).toBeInTheDocument();
        expect(screen.getByTestId("metric-open-count")).toHaveTextContent("2");
      });

      expect(screen.getByTestId("customer-new-ticket-btn")).toBeInTheDocument();
      expect(screen.getByTestId("metric-in-progress-count")).toHaveTextContent("1");
      expect(screen.getByTestId("metric-resolved-count")).toHaveTextContent("5");
      expect(screen.getByTestId("metric-total-count")).toHaveTextContent("8");
    });

    it("renders Customer Ticket Detail with read-only badges, hides internal note toggle, and hides AI tools", async () => {
      vi.spyOn(ticketsApi, "getTicketById").mockResolvedValue(mockTicketUnassigned);
      vi.spyOn(ticketsApi, "listComments").mockResolvedValue([mockComments[0]]); // Backend filters internal notes

      render(
        <QueryClientProvider client={createTestQueryClient()}>
          <MemoryRouter>
            <AuthProvider>
              <TicketDetail ticketId="ticket-wf-101" />
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId("ticket-title")).toHaveTextContent("Cloud SQL database connection leak");
      });

      // Customer sees 'Back to my tickets' and 'Create another ticket'
      expect(screen.getByTestId("back-to-tickets-link")).toHaveTextContent(/back to my tickets/i);
      expect(screen.getByTestId("customer-create-another-btn")).toBeInTheDocument();

      // Read-only badges are present
      expect(screen.getAllByTestId("status-badge-open")[0]).toBeInTheDocument();
      expect(screen.getAllByTestId("priority-badge-p1")[0]).toBeInTheDocument();

      // Interactive staff selects are NOT present
      expect(screen.queryByTestId("agent-status-select")).not.toBeInTheDocument();
      expect(screen.queryByTestId("agent-priority-select")).not.toBeInTheDocument();
      expect(screen.queryByTestId("claim-ticket-btn")).not.toBeInTheDocument();
      expect(screen.queryByTestId("admin-assignee-select")).not.toBeInTheDocument();

      // Internal note toggle and AI tools are strictly hidden
      expect(screen.queryByTestId("comment-internal-toggle")).not.toBeInTheDocument();
      expect(screen.queryByTestId("suggest-reply-btn")).not.toBeInTheDocument();
      expect(screen.queryByTestId("ai-categorize-btn")).not.toBeInTheDocument();
    });
  });

  describe("2. Agent Workspace Experience", () => {
    beforeEach(() => {
      setupSession("AGENT", "Agent Sarah");
    });

    it("renders Agent Sidebar items (Dashboard, Ticket Queue, My Assigned, Unassigned, Resolved)", () => {
      render(
        <QueryClientProvider client={createTestQueryClient()}>
          <MemoryRouter>
            <AuthProvider>
              <Sidebar />
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>
      );

      expect(screen.getAllByRole("link", { name: /ticket queue/i })[0]).toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: /my assigned tickets/i })[0]).toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: /unassigned tickets/i })[0]).toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: /resolved tickets/i })[0]).toBeInTheDocument();

      // Agents cannot manage users
      expect(screen.queryByRole("link", { name: /user management/i })).not.toBeInTheDocument();
    });

    it("renders Agent Dashboard with queue metrics (My Assigned, Unassigned, Open, Pending, Resolved Today)", async () => {
      vi.spyOn(ticketsApi, "getTicketStats").mockResolvedValue({
        role: "AGENT",
        counts: {
          myAssigned: 4,
          unassigned: 6,
          open: 10,
          pending: 3,
          resolvedToday: 2,
          total: 25,
        },
        recentTickets: [mockTicketUnassigned],
      });

      render(
        <QueryClientProvider client={createTestQueryClient()}>
          <MemoryRouter>
            <AuthProvider>
              <DashboardPage />
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId("agent-metrics")).toBeInTheDocument();
        expect(screen.getByTestId("metric-agent-assigned")).toHaveTextContent("4");
      });

      expect(screen.getByTestId("metric-agent-unassigned")).toHaveTextContent("6");
      expect(screen.getByTestId("metric-agent-open")).toHaveTextContent("10");
      expect(screen.getByTestId("metric-agent-pending")).toHaveTextContent("3");
      expect(screen.getByTestId("metric-agent-resolved-today")).toHaveTextContent("2");
    });

    it("renders Ticket Queue with Queue Selector Tabs (All, My Assigned, Unassigned, Resolved)", async () => {
      vi.spyOn(ticketsApi, "listTickets").mockResolvedValue({
        tickets: [mockTicketUnassigned, mockTicketAssigned],
        pagination: { page: 1, limit: 10, total: 2, totalPages: 1 },
      });

      render(
        <QueryClientProvider client={createTestQueryClient()}>
          <MemoryRouter>
            <AuthProvider>
              <TicketList />
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId("queue-tabs")).toBeInTheDocument();
      });

      expect(screen.getByTestId("queue-tab-all")).toBeInTheDocument();
      expect(screen.getByTestId("queue-tab-assigned")).toBeInTheDocument();
      expect(screen.getByTestId("queue-tab-unassigned")).toBeInTheDocument();
      expect(screen.getByTestId("queue-tab-resolved")).toBeInTheDocument();
    });

    it("renders Claim Ticket button on unassigned tickets and allows interactive Status and Priority changes", async () => {
      vi.spyOn(ticketsApi, "getTicketById").mockResolvedValue(mockTicketUnassigned);
      vi.spyOn(ticketsApi, "listComments").mockResolvedValue(mockComments);
      const updateTicketSpy = vi.spyOn(ticketsApi, "updateTicket").mockResolvedValue(mockTicketAssigned);

      render(
        <QueryClientProvider client={createTestQueryClient()}>
          <MemoryRouter>
            <AuthProvider>
              <TicketDetail ticketId="ticket-wf-101" />
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId("claim-ticket-btn")).toBeInTheDocument();
      });

      // Claim ticket
      fireEvent.click(screen.getByTestId("claim-ticket-btn"));
      await waitFor(() => {
        expect(updateTicketSpy).toHaveBeenCalledWith("ticket-wf-101", {
          assigneeId: "user-agent",
        });
      });

      // Change status
      expect(screen.getByTestId("agent-status-select")).toBeInTheDocument();
      fireEvent.change(screen.getByTestId("agent-status-select"), {
        target: { value: "IN_PROGRESS" },
      });
      await waitFor(() => {
        expect(updateTicketSpy).toHaveBeenCalledWith("ticket-wf-101", {
          status: "IN_PROGRESS",
        });
      });

      // Internal note toggle and AI tools are visible for Agent
      expect(screen.getByTestId("comment-internal-toggle")).toBeInTheDocument();
      expect(screen.getByTestId("suggest-reply-btn")).toBeInTheDocument();
      expect(screen.getByTestId("ai-categorize-btn")).toBeInTheDocument();
    });
  });

  describe("3. Admin Console Experience", () => {
    beforeEach(() => {
      setupSession("ADMIN", "Admin Alex");
    });

    it("renders Admin Sidebar items (Dashboard, All Tickets, User Management, Reports & Analytics, Activity Logs, Settings)", () => {
      render(
        <QueryClientProvider client={createTestQueryClient()}>
          <MemoryRouter>
            <AuthProvider>
              <Sidebar />
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>
      );

      expect(screen.getAllByRole("link", { name: /all tickets/i })[0]).toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: /user management/i })[0]).toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: /reports & analytics/i })[0]).toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: /activity logs/i })[0]).toBeInTheDocument();
      expect(screen.getAllByRole("link", { name: /settings/i })[0]).toBeInTheDocument();
    });

    it("renders Admin Dashboard with organisation-wide metrics, agent workload, and live activity feed", async () => {
      vi.spyOn(ticketsApi, "getTicketStats").mockResolvedValue({
        role: "ADMIN",
        counts: {
          totalTickets: 120,
          openCount: 20,
          inProgressCount: 15,
          pendingCount: 5,
          resolvedCount: 80,
          unassignedCount: 8,
          totalCustomers: 50,
          totalAgents: 6,
        },
        workloadByAgent: [
          {
            agentId: "agent-1",
            agentName: "Agent Sarah",
            agentEmail: "sarah@supportdesk.internal",
            activeTickets: 5,
          },
        ],
        recentActivity: [
          {
            id: "log-1",
            action: "TICKET_UPDATED",
            targetType: "TICKET",
            targetId: "ticket-wf-101",
            createdAt: "2026-11-27T09:00:00.000Z",
            actor: { name: "Admin Alex", role: "ADMIN" },
          },
        ],
      });

      render(
        <QueryClientProvider client={createTestQueryClient()}>
          <MemoryRouter>
            <AuthProvider>
              <DashboardPage />
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId("admin-metrics")).toBeInTheDocument();
        expect(screen.getByTestId("metric-admin-total")).toHaveTextContent("120");
      });

      expect(screen.getByTestId("metric-admin-unassigned")).toHaveTextContent("8");
      expect(screen.getByTestId("metric-admin-customers")).toHaveTextContent("50");
      expect(screen.getByTestId("metric-admin-agents")).toHaveTextContent("6");
      expect(screen.getByText("Agent Sarah")).toBeInTheDocument();
      expect(screen.getByText("5 active")).toBeInTheDocument();
      expect(screen.getByText("TICKET_UPDATED")).toBeInTheDocument();
    });

    it("renders Admin Reassignment Select and Delete Ticket confirmation modal on ticket detail", async () => {
      vi.spyOn(ticketsApi, "getTicketById").mockResolvedValue(mockTicketAssigned);
      vi.spyOn(ticketsApi, "listComments").mockResolvedValue(mockComments);
      vi.spyOn(usersApi, "listUsers").mockResolvedValue({
        users: [
          {
            id: "agent-1",
            name: "Agent Sarah",
            email: "sarah@supportdesk.internal",
            role: "AGENT",
            isActive: true,
            createdAt: "2026-11-01T00:00:00.000Z",
            updatedAt: "2026-11-01T00:00:00.000Z",
          },
          {
            id: "agent-2",
            name: "Agent Marcus",
            email: "marcus@supportdesk.internal",
            role: "AGENT",
            isActive: true,
            createdAt: "2026-11-01T00:00:00.000Z",
            updatedAt: "2026-11-01T00:00:00.000Z",
          },
        ],
        pagination: { page: 1, limit: 100, total: 2, totalPages: 1 },
      });
      const updateTicketSpy = vi.spyOn(ticketsApi, "updateTicket").mockResolvedValue(mockTicketAssigned);
      const deleteTicketSpy = vi.spyOn(ticketsApi, "deleteTicket").mockResolvedValue({ id: "ticket-wf-102", deleted: true });

      render(
        <QueryClientProvider client={createTestQueryClient()}>
          <MemoryRouter>
            <AuthProvider>
              <TicketDetail ticketId="ticket-wf-102" />
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>
      );

      await waitFor(() => {
        expect(screen.getByTestId("admin-assignee-select")).toBeInTheDocument();
      });

      // Admin reassigns agent
      fireEvent.change(screen.getByTestId("admin-assignee-select"), {
        target: { value: "agent-2" },
      });
      await waitFor(() => {
        expect(updateTicketSpy).toHaveBeenCalledWith("ticket-wf-102", {
          assigneeId: "agent-2",
        });
      });

      // Admin clicks Delete Ticket button
      expect(screen.getByTestId("admin-delete-ticket-btn")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("admin-delete-ticket-btn"));

      // Confirmation modal appears
      expect(screen.getByTestId("admin-confirm-delete-btn")).toBeInTheDocument();
      fireEvent.click(screen.getByTestId("admin-confirm-delete-btn"));

      await waitFor(() => {
        expect(deleteTicketSpy).toHaveBeenCalledWith("ticket-wf-102");
      });
    });
  });
});
