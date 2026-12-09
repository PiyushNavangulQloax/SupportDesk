import React from "react";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { UserListTable } from "../src/features/users/components/UserListTable";
import { CreateUserModal } from "../src/features/users/components/CreateUserModal";
import { EditUserModal } from "../src/features/users/components/EditUserModal";
import { Sidebar } from "../src/components/layout/Sidebar";
import { AdminRoute } from "../src/App";
import { AuthProvider } from "../src/lib/auth";
import * as usersApi from "../src/features/users/api/users.api";
import type { User, PaginatedUsersResponse } from "../src/features/users/types";

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: 0 },
      mutations: { retry: false },
    },
  });
}

const mockUsers: User[] = [
  {
    id: "user-1",
    name: "Alice Admin",
    email: "alice@supportdesk.internal",
    role: "ADMIN",
    isActive: true,
    createdAt: "2026-11-01T10:00:00.000Z",
    updatedAt: "2026-11-01T10:00:00.000Z",
  },
  {
    id: "user-2",
    name: "Bob Agent",
    email: "bob@supportdesk.internal",
    role: "AGENT",
    isActive: true,
    createdAt: "2026-11-02T10:00:00.000Z",
    updatedAt: "2026-11-02T10:00:00.000Z",
  },
  {
    id: "user-3",
    name: "Charlie Customer",
    email: "charlie@example.com",
    role: "CUSTOMER",
    isActive: false,
    createdAt: "2026-11-03T10:00:00.000Z",
    updatedAt: "2026-11-03T10:00:00.000Z",
  },
];

const mockPaginatedResponse: PaginatedUsersResponse = {
  users: mockUsers,
  pagination: {
    page: 1,
    limit: 10,
    total: 3,
    totalPages: 1,
  },
};

function renderWithProviders(ui: React.ReactElement, { initialEntries = ["/"] } = {}) {
  sessionStorage.setItem("supportdesk_access_token", "admin-jwt");
  sessionStorage.setItem("supportdesk_user", JSON.stringify(mockUsers[0]));

  return render(
    <QueryClientProvider client={createTestQueryClient()}>
      <MemoryRouter initialEntries={initialEntries}>
        <AuthProvider>{ui}</AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe("Day 21 — Admin User Management Frontend Test Suite", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
    vi.stubEnv("VITE_API_BASE_URL", "http://localhost:5001/api/v1");
  });

  describe("1. User Table Rendering & States", () => {
    it("renders table with user rows, names, emails, role badges, and status indicators", async () => {
      vi.spyOn(usersApi, "listUsers").mockResolvedValue(mockPaginatedResponse);

      renderWithProviders(<UserListTable />);

      await waitFor(() => {
        expect(screen.getByTestId("users-table")).toBeInTheDocument();
      });

      expect(screen.getByText("Alice Admin")).toBeInTheDocument();
      expect(screen.getByText("alice@supportdesk.internal")).toBeInTheDocument();
      expect(screen.getByText("Bob Agent")).toBeInTheDocument();
      expect(screen.getByText("Charlie Customer")).toBeInTheDocument();

      // Check status indicators
      expect(screen.getAllByTestId("status-active").length).toBe(2);
      expect(screen.getByTestId("status-inactive")).toBeInTheDocument();
    });

    it("renders accessible loading indicator while fetching users", () => {
      vi.spyOn(usersApi, "listUsers").mockImplementation(() => new Promise(() => {}));

      renderWithProviders(<UserListTable />);

      expect(screen.getByText(/loading user directory/i)).toBeInTheDocument();
    });

    it("renders empty state when zero users match filters", async () => {
      vi.spyOn(usersApi, "listUsers").mockResolvedValue({
        users: [],
        pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
      });

      renderWithProviders(<UserListTable />);

      await waitFor(() => {
        expect(screen.getByTestId("users-empty-state")).toBeInTheDocument();
      });
      expect(screen.getByText(/no users found/i)).toBeInTheDocument();
    });

    it("renders error state when user fetching fails", async () => {
      vi.spyOn(usersApi, "listUsers").mockRejectedValue(new Error("Network connection lost"));

      renderWithProviders(<UserListTable />);

      await waitFor(() => {
        expect(screen.getByTestId("users-fetch-error")).toBeInTheDocument();
      });
      expect(screen.getByText(/network connection lost/i)).toBeInTheDocument();
    });
  });

  describe("2. Search & Filtering", () => {
    it("updates query parameters on search input change", async () => {
      const listUsersSpy = vi
        .spyOn(usersApi, "listUsers")
        .mockResolvedValue(mockPaginatedResponse);

      renderWithProviders(<UserListTable />);

      await waitFor(() => {
        expect(screen.getByTestId("users-search-input")).toBeInTheDocument();
      });

      const searchInput = screen.getByTestId("users-search-input");
      fireEvent.change(searchInput, { target: { value: "Charlie" } });

      await waitFor(() => {
        expect(listUsersSpy).toHaveBeenCalledWith(
          expect.objectContaining({ search: "Charlie" })
        );
      });
    });

    it("filters users by role selection", async () => {
      const listUsersSpy = vi
        .spyOn(usersApi, "listUsers")
        .mockResolvedValue(mockPaginatedResponse);

      renderWithProviders(<UserListTable />);

      await waitFor(() => {
        expect(screen.getByTestId("users-role-filter")).toBeInTheDocument();
      });

      const roleFilter = screen.getByTestId("users-role-filter");
      fireEvent.change(roleFilter, { target: { value: "AGENT" } });

      await waitFor(() => {
        expect(listUsersSpy).toHaveBeenCalledWith(
          expect.objectContaining({ role: "AGENT" })
        );
      });
    });
  });

  describe("3. Create User Modal & Validation", () => {
    it("validates required fields and short password constraints", async () => {
      renderWithProviders(<CreateUserModal isOpen={true} onClose={() => {}} />);

      fireEvent.click(screen.getByTestId("create-user-submit-btn"));

      await waitFor(() => {
        expect(screen.getByText(/name must be at least 2 characters/i)).toBeInTheDocument();
        expect(screen.getByText(/invalid email address/i)).toBeInTheDocument();
        expect(screen.getByText(/password must be at least 8 characters/i)).toBeInTheDocument();
      });
    });

    it("submits valid create user form and invokes API mutation", async () => {
      const createSpy = vi.spyOn(usersApi, "createUser").mockResolvedValue(mockUsers[1]);
      const handleClose = vi.fn();

      renderWithProviders(<CreateUserModal isOpen={true} onClose={handleClose} />);

      fireEvent.change(screen.getByTestId("create-user-name-input"), {
        target: { value: "New Support Rep" },
      });
      fireEvent.change(screen.getByTestId("create-user-email-input"), {
        target: { value: "rep@supportdesk.internal" },
      });
      fireEvent.change(screen.getByTestId("create-user-password-input"), {
        target: { value: "StrongPass123!" },
      });
      fireEvent.change(screen.getByTestId("create-user-role-select"), {
        target: { value: "AGENT" },
      });

      fireEvent.click(screen.getByTestId("create-user-submit-btn"));

      await waitFor(() => {
        expect(createSpy).toHaveBeenCalledWith({
          name: "New Support Rep",
          email: "rep@supportdesk.internal",
          password: "StrongPass123!",
          role: "AGENT",
        });
        expect(handleClose).toHaveBeenCalled();
      });
    });
  });

  describe("4. Edit User & Deactivation Confirmation", () => {
    it("renders edit modal with populated user values", () => {
      renderWithProviders(
        <EditUserModal isOpen={true} user={mockUsers[1]} onClose={() => {}} />
      );

      expect(screen.getByTestId("edit-user-name-input")).toHaveValue("Bob Agent");
      expect(screen.getByDisplayValue("bob@supportdesk.internal")).toBeInTheDocument();
      expect(screen.getByTestId("edit-user-role-select")).toHaveValue("AGENT");
    });

    it("requires confirmation before deactivating an active user", async () => {
      const updateStatusSpy = vi
        .spyOn(usersApi, "updateUserStatus")
        .mockResolvedValue({ ...mockUsers[1], isActive: false });

      renderWithProviders(
        <EditUserModal isOpen={true} user={mockUsers[1]} onClose={() => {}} />
      );

      // Click trigger deactivate button
      fireEvent.click(screen.getByTestId("trigger-deactivate-btn"));

      // Confirmation warning box should appear
      expect(screen.getByTestId("deactivate-confirm-box")).toBeInTheDocument();

      // Click confirm deactivation
      fireEvent.click(screen.getByTestId("confirm-deactivate-btn"));

      await waitFor(() => {
        expect(updateStatusSpy).toHaveBeenCalledWith("user-2", false);
      });
    });
  });

  describe("5. Navigation & Route Protection (Admin Only)", () => {
    it("renders 'User Management' link in Sidebar when logged in as ADMIN", () => {
      const adminSessionUser: User = { ...mockUsers[0] };
      sessionStorage.setItem("supportdesk_access_token", "admin-jwt");
      sessionStorage.setItem("supportdesk_user", JSON.stringify(adminSessionUser));

      render(
        <QueryClientProvider client={createTestQueryClient()}>
          <MemoryRouter>
            <AuthProvider>
              <Sidebar />
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>
      );

      const links = screen.getAllByRole("link", { name: /user management/i });
      expect(links.length).toBeGreaterThan(0);
      expect(links[0]).toBeInTheDocument();
    });

    it("hides 'User Management' link in Sidebar when logged in as AGENT or CUSTOMER", () => {
      const agentSessionUser: User = { ...mockUsers[1] };
      sessionStorage.setItem("supportdesk_access_token", "agent-jwt");
      sessionStorage.setItem("supportdesk_user", JSON.stringify(agentSessionUser));

      render(
        <QueryClientProvider client={createTestQueryClient()}>
          <MemoryRouter>
            <AuthProvider>
              <Sidebar />
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>
      );

      expect(screen.queryByRole("link", { name: /user management/i })).not.toBeInTheDocument();
    });

    it("AdminRoute redirects non-admin users away from /users", () => {
      const customerSessionUser: User = { ...mockUsers[2] };
      sessionStorage.setItem("supportdesk_access_token", "cust-jwt");
      sessionStorage.setItem("supportdesk_user", JSON.stringify(customerSessionUser));

      render(
        <QueryClientProvider client={createTestQueryClient()}>
          <MemoryRouter initialEntries={["/users"]}>
            <AuthProvider>
              <Routes>
                <Route path="/" element={<div>Dashboard Home</div>} />
                <Route
                  path="/users"
                  element={
                    <AdminRoute>
                      <div>Restricted Admin Users Page</div>
                    </AdminRoute>
                  }
                />
              </Routes>
            </AuthProvider>
          </MemoryRouter>
        </QueryClientProvider>
      );

      // Should redirect to / (Dashboard Home)
      expect(screen.getByText("Dashboard Home")).toBeInTheDocument();
      expect(screen.queryByText("Restricted Admin Users Page")).not.toBeInTheDocument();
    });
  });
});
