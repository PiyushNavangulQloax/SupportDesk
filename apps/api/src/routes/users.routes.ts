import { Router } from "express";
import { usersController } from "../controllers/users.controller.js";
import { authenticate, authorize, UserRole } from "../middleware/auth.middleware.js";
import { validateRequest } from "../middleware/validateRequest.js";
import {
  userIdParamSchema,
  listUsersQuerySchema,
  createUserBodySchema,
  updateUserBodySchema,
  updateUserStatusBodySchema,
} from "../schemas/user.schema.js";

export const usersRouter = Router();

// Protect all user management endpoints: strictly require authentication and ADMIN role
usersRouter.use(authenticate);
usersRouter.use(authorize(UserRole.ADMIN));

usersRouter.get(
  "/",
  validateRequest({ query: listUsersQuerySchema }),
  usersController.listUsers
);

usersRouter.post(
  "/",
  validateRequest({ body: createUserBodySchema }),
  usersController.createUser
);

usersRouter.get(
  "/:id",
  validateRequest({ params: userIdParamSchema }),
  usersController.getUserById
);

usersRouter.patch(
  "/:id",
  validateRequest({
    params: userIdParamSchema,
    body: updateUserBodySchema,
  }),
  usersController.updateUser
);

usersRouter.patch(
  "/:id/status",
  validateRequest({
    params: userIdParamSchema,
    body: updateUserStatusBodySchema,
  }),
  usersController.updateUserStatus
);
