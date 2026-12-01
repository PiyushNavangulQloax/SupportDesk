import { prisma } from "../config/database.js";
import { UserRole } from "../generated/prisma/enums.js";

export { UserRole };

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserWithPasswordHash extends UserRecord {
  passwordHash: string;
}

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  role?: UserRole;
  isActive?: boolean;
}

export interface FindManyUsersParams {
  skip?: number;
  take?: number;
  search?: string;
  role?: UserRole;
  isActive?: boolean;
}

export class UsersRepository {
  /**
   * Finds a user by email with passwordHash included.
   * STRICTLY intended for authentication / credential verification.
   */
  async findByEmail(email: string): Promise<UserWithPasswordHash | null> {
    return prisma.user.findUnique({
      where: { email },
    });
  }

  /**
   * Finds a user by ID with passwordHash strictly excluded.
   * Safe for public/caller representations.
   */
  async findById(id: string): Promise<UserRecord | null> {
    return prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  /**
   * Lists paginated users with optional search and filters.
   * Excludes passwordHash from result sets.
   */
  async findMany(params: FindManyUsersParams): Promise<[UserRecord[], number]> {
    const where: any = {};

    if (params.search) {
      const s = params.search.trim();
      where.OR = [
        { name: { contains: s, mode: "insensitive" } },
        { email: { contains: s, mode: "insensitive" } },
      ];
    }

    if (params.role) {
      where.role = params.role;
    }

    if (params.isActive !== undefined) {
      where.isActive = params.isActive;
    }

    const select = {
      id: true,
      name: true,
      email: true,
      role: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select,
        skip: params.skip,
        take: params.take,
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.count({ where }),
    ]);

    return [users, total];
  }

  /**
   * Persists a new user record.
   * Returns safe representation excluding passwordHash.
   */
  async create(data: CreateUserData): Promise<UserRecord> {
    return prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role ?? UserRole.CUSTOMER,
        isActive: data.isActive ?? true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  /**
   * Updates permitted user attributes.
   */
  async update(
    id: string,
    data: { name?: string; role?: UserRole; isActive?: boolean }
  ): Promise<UserRecord> {
    return prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }
}

export const usersRepository = new UsersRepository();
