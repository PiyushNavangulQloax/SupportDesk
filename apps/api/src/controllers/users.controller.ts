import type { Request, Response, NextFunction } from "express";
import { usersService } from "../services/users.service.js";
import { successResponse } from "../utils/response.js";
import type {
  ListUsersQuery,
  CreateUserInput,
  UpdateUserInput,
  UpdateUserStatusInput,
} from "../schemas/user.schema.js";

export class UsersController {
  async listUsers(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const query = req.query as unknown as ListUsersQuery;
      const result = await usersService.listUsers(query);
      res.status(200).json(successResponse(result.users, result.pagination));
    } catch (err) {
      next(err);
    }
  }

  async getUserById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      const user = await usersService.getUserById(id);
      res.status(200).json(successResponse(user));
    } catch (err) {
      next(err);
    }
  }

  async createUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const body = req.body as CreateUserInput;
      const user = await usersService.createUser(body, req.user);
      res.status(201).json(successResponse(user));
    } catch (err) {
      next(err);
    }
  }

  async updateUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      const body = req.body as UpdateUserInput;
      const user = await usersService.updateUser(id, body, req.user);
      res.status(200).json(successResponse(user));
    } catch (err) {
      next(err);
    }
  }

  async updateUserStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { id } = req.params as { id: string };
      const { isActive } = req.body as UpdateUserStatusInput;
      const user = await usersService.updateUserStatus(id, isActive, req.user);
      res.status(200).json(successResponse(user));
    } catch (err) {
      next(err);
    }
  }
}

export const usersController = new UsersController();
