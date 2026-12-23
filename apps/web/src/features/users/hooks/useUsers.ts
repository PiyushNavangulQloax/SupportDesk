import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  updateUserStatus,
} from "../api/users.api";
import type {
  ListUsersParams,
  CreateUserInput,
  UpdateUserInput,
} from "../types";

export const userQueryKeys = {
  all: ["users"] as const,
  lists: () => [...userQueryKeys.all, "list"] as const,
  list: (params?: ListUsersParams) => [...userQueryKeys.lists(), params] as const,
  details: () => [...userQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...userQueryKeys.details(), id] as const,
};

export function useUsers(params?: ListUsersParams) {
  return useQuery({
    queryKey: userQueryKeys.list(params),
    queryFn: () => listUsers(params),
    placeholderData: (previousData) => previousData,
  });
}

export function useUser(id?: string) {
  return useQuery({
    queryKey: userQueryKeys.detail(id || ""),
    queryFn: () => getUserById(id!),
    enabled: Boolean(id),
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: CreateUserInput) => createUser(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userQueryKeys.lists() });
    },
  });
}

export function useUpdateUser(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdateUserInput) => updateUser(id, input),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: userQueryKeys.lists() });
      queryClient.setQueryData(userQueryKeys.detail(id), updated);
    },
  });
}

export function useUpdateUserStatus(id: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (isActive: boolean) => updateUserStatus(id, isActive),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: userQueryKeys.lists() });
      queryClient.setQueryData(userQueryKeys.detail(id), updated);
    },
  });
}
