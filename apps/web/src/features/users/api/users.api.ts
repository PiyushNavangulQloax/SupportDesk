import { apiRequest, apiRequestWithMeta } from "../../../lib/api-client";
import type {
  User,
  ListUsersParams,
  PaginatedUsersResponse,
  PaginationMeta,
  CreateUserInput,
  UpdateUserInput,
} from "../types";

export function buildUsersQueryString(query?: ListUsersParams): string {
  if (!query) return "";
  const params = new URLSearchParams();

  if (query.page !== undefined && query.page !== null) {
    params.set("page", String(query.page));
  }
  if (query.limit !== undefined && query.limit !== null) {
    params.set("limit", String(query.limit));
  }
  if (query.role) {
    params.set("role", query.role);
  }
  if (query.isActive !== undefined && query.isActive !== null) {
    params.set("isActive", String(query.isActive));
  }
  if (query.search && query.search.trim() !== "") {
    params.set("search", query.search.trim());
  }

  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

export async function listUsers(
  query?: ListUsersParams
): Promise<PaginatedUsersResponse> {
  const qs = buildUsersQueryString(query);
  const response = await apiRequestWithMeta<User[]>(`/users${qs}`);

  const meta = response.meta as unknown as PaginationMeta;
  return {
    users: response.data || [],
    pagination: {
      page: Number(meta?.page) || 1,
      limit: Number(meta?.limit) || 20,
      total: Number(meta?.total) || 0,
      totalPages: Number(meta?.totalPages) || 1,
    },
  };
}

export async function getUserById(id: string): Promise<User> {
  return apiRequest<User>(`/users/${id}`);
}

export async function createUser(data: CreateUserInput): Promise<User> {
  return apiRequest<User>("/users", {
    method: "POST",
    body: data,
  });
}

export async function updateUser(id: string, data: UpdateUserInput): Promise<User> {
  return apiRequest<User>(`/users/${id}`, {
    method: "PATCH",
    body: data,
  });
}

export async function updateUserStatus(id: string, isActive: boolean): Promise<User> {
  return apiRequest<User>(`/users/${id}/status`, {
    method: "PATCH",
    body: { isActive },
  });
}
