import { Router } from "express";
import { authRouter } from "./auth.routes.js";
import { ticketsRouter } from "./tickets.routes.js";
import { usersRouter } from "./users.routes.js";
import { auditRouter } from "./audit.routes.js";

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/tickets", ticketsRouter);
apiRouter.use("/users", usersRouter);
apiRouter.use("/audit-logs", auditRouter);
