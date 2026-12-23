import { Router, type Request, type Response, type NextFunction } from "express";
import { prisma } from "../config/database.js";
import { authenticate, authorize, UserRole } from "../middleware/auth.middleware.js";
import { successResponse } from "../utils/response.js";
import { z } from "zod";
import { validateRequest } from "../middleware/validateRequest.js";

export const auditRouter = Router();

// Strictly restrict audit log viewer to administrators
auditRouter.use(authenticate);
auditRouter.use(authorize(UserRole.ADMIN));

const listAuditLogsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  action: z.string().trim().optional(),
  targetType: z.string().trim().optional(),
});

auditRouter.get(
  "/",
  validateRequest({ query: listAuditLogsSchema }),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const page = Number(req.query.page) || 1;
      const limit = Number(req.query.limit) || 20;
      const skip = (page - 1) * limit;
      const action = req.query.action as string | undefined;
      const targetType = req.query.targetType as string | undefined;

      const where: any = {};
      if (action) where.action = action;
      if (targetType) where.targetType = targetType;

      const [logs, total] = await Promise.all([
        prisma.auditLog.findMany({
          where,
          include: {
            actor: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        }),
        prisma.auditLog.count({ where }),
      ]);

      const totalPages = Math.ceil(total / limit) || 1;

      res.status(200).json(
        successResponse(logs, {
          pagination: {
            page,
            limit,
            total,
            totalPages,
          },
        })
      );
    } catch (err) {
      next(err);
    }
  }
);
