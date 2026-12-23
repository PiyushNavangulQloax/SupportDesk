import { prisma } from "../config/database.js";

export interface LogAuditParams {
  actorId?: string | null;
  action: string;
  targetType: string;
  targetId: string;
  details?: Record<string, unknown> | null;
}

export class AuditService {
  /**
   * Records an immutable audit log entry.
   * Fails non-blockingly to preserve core business transaction safety.
   */
  async log(params: LogAuditParams) {
    try {
      return await prisma.auditLog.create({
        data: {
          actorId: params.actorId || null,
          action: params.action,
          targetType: params.targetType,
          targetId: params.targetId,
          details: (params.details ?? undefined) as any,
        },
      });
    } catch (err) {
      console.error("[AuditService] Failed to record audit log:", err);
      return null;
    }
  }
}

export const auditService = new AuditService();
