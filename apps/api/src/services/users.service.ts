import {
  usersRepository,
  UsersRepository,
  type UserRecord,
  UserRole,
} from "../repositories/users.repository.js";
import { hashPassword } from "../utils/password.js";
import { NotFoundError, ConflictError, BadRequestError } from "../errors/appError.js";
import { auditService } from "./audit.service.js";
import type { AuthenticatedUser } from "../types/express.js";
import type {
  ListUsersQuery,
  CreateUserInput,
  UpdateUserInput,
} from "../schemas/user.schema.js";

export interface PaginatedUsersResult {
  users: UserRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class UsersService {
  constructor(private readonly usersRepo: UsersRepository = usersRepository) {}

  /**
   * Retrieves a paginated list of users with optional filtering and search.
   */
  async listUsers(query: ListUsersQuery): Promise<PaginatedUsersResult> {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    const [users, total] = await this.usersRepo.findMany({
      skip,
      take: limit,
      search: query.search,
      role: query.role,
      isActive: query.isActive,
    });

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  /**
   * Retrieves single user details by ID. Safe output without passwordHash.
   */
  async getUserById(id: string): Promise<UserRecord> {
    const user = await this.usersRepo.findById(id);
    if (!user) {
      throw new NotFoundError("User not found");
    }
    return user;
  }

  /**
   * Creates a new user account (Customer or Agent) with hashed password and audit trail.
   */
  async createUser(input: CreateUserInput, actor?: AuthenticatedUser): Promise<UserRecord> {
    const normalizedEmail = input.email.toLowerCase().trim();

    // Check duplicate email
    const existing = await this.usersRepo.findByEmail(normalizedEmail);
    if (existing) {
      throw new ConflictError("User with this email already exists");
    }

    // Hash password with bcrypt (12 rounds)
    const passwordHash = await hashPassword(input.password);

    const user = await this.usersRepo.create({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: input.role,
      isActive: true,
    });

    // Record audit event
    await auditService.log({
      actorId: actor?.id,
      action: "USER_CREATED",
      targetType: "User",
      targetId: user.id,
      details: {
        email: user.email,
        role: user.role,
        createdBy: actor?.email || "system",
      },
    });

    return user;
  }

  /**
   * Updates user profile attributes (name, role) with audit logging.
   */
  async updateUser(
    id: string,
    input: UpdateUserInput,
    actor?: AuthenticatedUser
  ): Promise<UserRecord> {
    const existing = await this.usersRepo.findById(id);
    if (!existing) {
      throw new NotFoundError("User not found");
    }

    const previousRole = existing.role;
    const updated = await this.usersRepo.update(id, {
      name: input.name ? input.name.trim() : undefined,
      role: input.role,
    });

    // Record audit event for role elevation or changes
    if (input.role && input.role !== previousRole) {
      await auditService.log({
        actorId: actor?.id,
        action: "USER_ROLE_UPDATED",
        targetType: "User",
        targetId: id,
        details: {
          previousRole,
          newRole: input.role,
          updatedBy: actor?.email || "system",
        },
      });
    }

    return updated;
  }

  /**
   * Activates or deactivates an account. Prevents self-deactivation by administrators.
   */
  async updateUserStatus(
    id: string,
    isActive: boolean,
    actor?: AuthenticatedUser
  ): Promise<UserRecord> {
    if (actor && actor.id === id && isActive === false) {
      throw new BadRequestError("Cannot deactivate your own administrator account");
    }

    const existing = await this.usersRepo.findById(id);
    if (!existing) {
      throw new NotFoundError("User not found");
    }

    const updated = await this.usersRepo.update(id, { isActive });

    // Record audit event
    await auditService.log({
      actorId: actor?.id,
      action: isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
      targetType: "User",
      targetId: id,
      details: {
        email: updated.email,
        previousState: existing.isActive,
        newState: isActive,
        actorEmail: actor?.email || "system",
      },
    });

    return updated;
  }
}

export const usersService = new UsersService();
