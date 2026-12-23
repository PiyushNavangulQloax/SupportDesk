import {
  ticketsRepository,
  TicketsRepository,
  type TicketRecord,
  type TicketPriority,
} from "../repositories/tickets.repository.js";
import { NotFoundError, BadRequestError, ForbiddenError } from "../errors/appError.js";
import { UserRole, TicketStatus } from "../generated/prisma/enums.js";
import { prisma } from "../config/database.js";
import { auditService } from "./audit.service.js";
import type { AuthenticatedUser } from "../types/express.js";
import type {
  ListTicketsQuery,
  CreateTicketInput,
  UpdateTicketInput,
} from "../schemas/ticket.schema.js";

export interface PaginatedTicketsResult {
  tickets: TicketRecord[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export class TicketsService {
  constructor(private readonly repo: TicketsRepository = ticketsRepository) {}

  async listTickets(
    query: ListTicketsQuery,
    user?: AuthenticatedUser
  ): Promise<PaginatedTicketsResult> {
    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    // CUSTOMER sees only their own tickets; AGENT and ADMIN see all tickets
    const createdById =
      user?.role === UserRole.CUSTOMER ? user.id : undefined;

    const [tickets, total] = await this.repo.findMany({
      status: query.status as TicketStatus | undefined,
      priority: query.priority as TicketPriority | undefined,
      category: query.category,
      assigneeId: query.assigneeId,
      search: query.search,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      createdById,
      skip,
      take: limit,
    });

    const totalPages = Math.ceil(total / limit) || 1;

    return {
      tickets,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    };
  }

  async getTicketById(id: string, user?: AuthenticatedUser): Promise<TicketRecord> {
    const ticket = await this.repo.findById(id);
    if (!ticket) {
      throw new NotFoundError("Ticket not found");
    }

    // CUSTOMER can only access their own ticket; return 404 for another customer's ticket
    if (user && user.role === UserRole.CUSTOMER && ticket.createdById !== user.id) {
      throw new NotFoundError("Ticket not found");
    }

    return ticket;
  }

  async createTicket(
    input: CreateTicketInput,
    user: AuthenticatedUser
  ): Promise<TicketRecord> {
    // CUSTOMER cannot supply assigneeId
    if (user.role === UserRole.CUSTOMER && input.assigneeId) {
      throw new ForbiddenError("Customers are not permitted to assign tickets to agents");
    }

    const slaDueAt = input.slaDueAt ? new Date(input.slaDueAt) : undefined;
    const assigneeId =
      user.role === UserRole.AGENT || user.role === UserRole.ADMIN
        ? input.assigneeId
        : undefined;

    // Always derive createdById from authenticated user
    const ticket = await this.repo.create({
      title: input.title,
      description: input.description,
      priority: input.priority as TicketPriority | undefined,
      category: input.category,
      createdById: user.id,
      assigneeId,
      slaDueAt,
    });

    void auditService.log({
      actorId: user.id,
      action: "TICKET_CREATED",
      targetType: "TICKET",
      targetId: ticket.id,
      details: {
        title: ticket.title,
        priority: ticket.priority,
        category: ticket.category,
      },
    });

    return ticket;
  }

  async updateTicket(
    id: string,
    input: UpdateTicketInput,
    user: AuthenticatedUser
  ): Promise<TicketRecord> {
    const existing = await this.repo.findById(id);
    if (!existing) {
      throw new NotFoundError("Ticket not found");
    }

    // Role-based authorization for update
    if (user.role === UserRole.CUSTOMER) {
      // Must be own ticket
      if (existing.createdById !== user.id) {
        throw new NotFoundError("Ticket not found");
      }
      // Customer cannot update status or assigneeId
      if (input.status !== undefined || input.assigneeId !== undefined) {
        throw new ForbiddenError(
          "Customers cannot update ticket status or assignee"
        );
      }
    }

    const slaDueAt =
      input.slaDueAt === null
        ? null
        : input.slaDueAt !== undefined
        ? new Date(input.slaDueAt)
        : undefined;

    const updated = await this.repo.update(id, {
      title: input.title,
      description: input.description,
      status: input.status as TicketStatus | undefined,
      priority: input.priority as TicketPriority | undefined,
      category: input.category,
      assigneeId: input.assigneeId,
      slaDueAt,
    });

    if (input.status || input.assigneeId !== undefined || input.priority) {
      void auditService.log({
        actorId: user.id,
        action: "TICKET_UPDATED",
        targetType: "TICKET",
        targetId: id,
        details: {
          previousStatus: existing.status,
          newStatus: updated.status,
          previousAssigneeId: existing.assigneeId,
          newAssigneeId: updated.assigneeId,
        },
      });
    }

    return updated;
  }

  async deleteTicket(
    id: string,
    user: AuthenticatedUser
  ): Promise<{ id: string; deleted: boolean }> {
    // Only ADMIN may delete tickets
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenError("Only administrators are permitted to delete tickets");
    }

    const existing = await this.repo.findById(id);
    if (!existing) {
      throw new NotFoundError("Ticket not found");
    }

    const { commentsCount, attachmentsCount } = await this.repo.countRelations(id);
    if (commentsCount > 0 || attachmentsCount > 0) {
      throw new BadRequestError(
        "Cannot delete ticket with existing comments or attachments"
      );
    }

    await this.repo.delete(id);

    void auditService.log({
      actorId: user.id,
      action: "TICKET_DELETED",
      targetType: "TICKET",
      targetId: id,
      details: { title: existing.title },
    });

    return { id, deleted: true };
  }

  async getStats(user: AuthenticatedUser) {
    if (user.role === UserRole.CUSTOMER) {
      const [open, inProgress, resolved, total, recentTickets] = await Promise.all([
        prisma.ticket.count({ where: { createdById: user.id, status: TicketStatus.OPEN } }),
        prisma.ticket.count({ where: { createdById: user.id, status: TicketStatus.IN_PROGRESS } }),
        prisma.ticket.count({ where: { createdById: user.id, status: { in: [TicketStatus.RESOLVED, TicketStatus.CLOSED] } } }),
        prisma.ticket.count({ where: { createdById: user.id } }),
        prisma.ticket.findMany({
          where: { createdById: user.id },
          orderBy: { updatedAt: "desc" },
          take: 5,
          include: {
            createdBy: { select: { id: true, name: true, email: true } },
            assignee: { select: { id: true, name: true, email: true } },
          },
        }),
      ]);

      return {
        role: "CUSTOMER",
        counts: { open, inProgress, resolved, total },
        recentTickets,
      };
    }

    if (user.role === UserRole.AGENT) {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);

      const [myAssigned, unassigned, open, pending, resolvedToday, total, recentTickets] = await Promise.all([
        prisma.ticket.count({ where: { assigneeId: user.id, status: { not: TicketStatus.CLOSED } } }),
        prisma.ticket.count({ where: { assigneeId: null, status: { notIn: [TicketStatus.RESOLVED, TicketStatus.CLOSED] } } }),
        prisma.ticket.count({ where: { status: TicketStatus.OPEN } }),
        prisma.ticket.count({ where: { status: TicketStatus.WAITING_ON_CUSTOMER } }),
        prisma.ticket.count({
          where: {
            status: TicketStatus.RESOLVED,
            updatedAt: { gte: startOfDay },
          },
        }),
        prisma.ticket.count(),
        prisma.ticket.findMany({
          orderBy: { updatedAt: "desc" },
          take: 5,
          include: {
            createdBy: { select: { id: true, name: true, email: true } },
            assignee: { select: { id: true, name: true, email: true } },
          },
        }),
      ]);

      return {
        role: "AGENT",
        counts: { myAssigned, unassigned, open, pending, resolvedToday, total },
        recentTickets,
      };
    }

    // ADMIN Role
    const [
      totalTickets,
      openCount,
      inProgressCount,
      pendingCount,
      resolvedCount,
      unassignedCount,
      totalCustomers,
      totalAgents,
      recentActivity,
      agentUsers,
    ] = await Promise.all([
      prisma.ticket.count(),
      prisma.ticket.count({ where: { status: TicketStatus.OPEN } }),
      prisma.ticket.count({ where: { status: TicketStatus.IN_PROGRESS } }),
      prisma.ticket.count({ where: { status: TicketStatus.WAITING_ON_CUSTOMER } }),
      prisma.ticket.count({ where: { status: { in: [TicketStatus.RESOLVED, TicketStatus.CLOSED] } } }),
      prisma.ticket.count({ where: { assigneeId: null, status: { notIn: [TicketStatus.RESOLVED, TicketStatus.CLOSED] } } }),
      prisma.user.count({ where: { role: UserRole.CUSTOMER } }),
      prisma.user.count({ where: { role: UserRole.AGENT } }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { actor: { select: { id: true, name: true, email: true, role: true } } },
      }),
      prisma.user.findMany({
        where: { role: UserRole.AGENT },
        select: {
          id: true,
          name: true,
          email: true,
          _count: {
            select: {
              assignedTickets: {
                where: { status: { notIn: [TicketStatus.CLOSED, TicketStatus.RESOLVED] } },
              },
            },
          },
        },
      }),
    ]);

    const workloadByAgent = agentUsers.map((a) => ({
      agentId: a.id,
      agentName: a.name,
      agentEmail: a.email,
      activeTickets: a._count.assignedTickets,
    }));

    return {
      role: "ADMIN",
      counts: {
        totalTickets,
        openCount,
        inProgressCount,
        pendingCount,
        resolvedCount,
        unassignedCount,
        totalCustomers,
        totalAgents,
      },
      workloadByAgent,
      recentActivity,
    };
  }
}

export const ticketsService = new TicketsService();
