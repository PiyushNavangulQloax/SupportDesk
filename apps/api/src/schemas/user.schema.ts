import { z } from "zod";
import { UserRole } from "../generated/prisma/enums.js";

export const userIdParamSchema = z.object({
  id: z.string().uuid("Invalid user ID format: must be a valid UUID"),
});

export const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  role: z.nativeEnum(UserRole).optional(),
  isActive: z
    .enum(["true", "false"])
    .transform((val) => val === "true")
    .optional(),
});

export const createUserBodySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must not exceed 100 characters"),
  email: z
    .string()
    .trim()
    .email("Invalid email address")
    .max(255, "Email must not exceed 255 characters")
    .toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password must not exceed 100 characters"),
  role: z.nativeEnum(UserRole).default(UserRole.CUSTOMER),
});

export const updateUserBodySchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Name must be at least 2 characters")
      .max(100, "Name must not exceed 100 characters")
      .optional(),
    role: z.nativeEnum(UserRole).optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    "At least one field (name or role) must be provided for update"
  );

export const updateUserStatusBodySchema = z.object({
  isActive: z.boolean({
    message: "isActive boolean is required",
  }),
});

export type UserIdParam = z.infer<typeof userIdParamSchema>;
export type ListUsersQuery = z.infer<typeof listUsersQuerySchema>;
export type CreateUserInput = z.infer<typeof createUserBodySchema>;
export type UpdateUserInput = z.infer<typeof updateUserBodySchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusBodySchema>;
