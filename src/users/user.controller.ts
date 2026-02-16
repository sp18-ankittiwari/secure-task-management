/* eslint-disable @typescript-eslint/no-var-requires */
import { Request, Response } from "express";
import bcrypt from "bcrypt";
import { env } from "../utils/env";
import { RoleName, Roles } from "../utils/roles";
import logger from "../utils/logger";

const { User, Role } = require("../../models");

class UserController {
  // Admin can list all users
  public list = async (req: Request, res: Response) => {
    try {
      logger.info('User list requested', {
        userId: req.user?.id,
        userRole: req.user?.role,
        endpoint: req.url
      });

      const users = await User.findAll({
        include: [{ model: Role, as: "role", attributes: ["id", "name"] }],
        attributes: { exclude: ["password"] },
      });

      logger.info('Users retrieved successfully', {
        userId: req.user?.id,
        userCount: users.length
      });

      return res.status(200).json(users);
    } catch (error: any) {
      logger.error('Error retrieving users', {
        error: error.message,
        userId: req.user?.id,
        endpoint: req.url
      });
      return res.status(500).json({ error: "Internal Server Error" });
    }
  };

  // Admin can create user with any role
  public create = async (req: Request, res: Response) => {
    try {
      const { name, email, password, roleName } = req.body as {
        name: string;
        email: string;
        password: string;
        roleName: RoleName;
      };

      if (!name || !email || !password || !roleName) {
        return res.status(400).json({ message: "name, email, password, and roleName are required" });
      }

      // Only Admin can create users
      if (req.user?.role !== Roles.Admin) {
        logger.warn('Non-admin user tried to create user', {
          userId: req.user?.id,
          userRole: req.user?.role,
          endpoint: req.url
        });
        return res.status(403).json({ message: "Only Admin can create users" });
      }

      const exists = await User.findOne({ where: { email } });
      if (exists) {
        logger.warn('User creation failed - email already exists', {
          email,
          createdBy: req.user?.id,
          endpoint: req.url
        });
        return res.status(409).json({ message: "Email already registered" });
      }

      const role = await Role.findOne({ where: { name: roleName } });
      if (!role) {
        logger.warn('User creation failed - invalid role', {
          roleName,
          createdBy: req.user?.id,
          endpoint: req.url
        });
        return res.status(400).json({ message: "Invalid roleName" });
      }

      const hash = await bcrypt.hash(password, env.bcryptRounds);

      const user = await User.create({
        name,
        email,
        password: hash,
        roleId: role.id,
        createdBy: req.user?.id
      });

      logger.info('User created successfully', {
        newUserId: user.id,
        newUserRole: role.name,
        createdBy: req.user?.id,
        endpoint: req.url
      });

      return res.status(201).json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: role.name,
      });
    } catch (error: any) {
      logger.error('Error creating user', {
        error: error.message,
        userId: req.user?.id,
        endpoint: req.url
      });
      return res.status(500).json({ error: "Internal Server Error" });
    }
  };

  // Admin can update user role
  public updateRole = async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const { roleName } = req.body as { roleName: RoleName };

      if (!roleName) {
        return res.status(400).json({ message: "roleName is required" });
      }

      // Only Admin can update user roles
      if (req.user?.role !== Roles.Admin) {
        logger.warn('Non-admin user tried to update user role', {
          userId: req.user?.id,
          userRole: req.user?.role,
          targetUserId: userId,
          endpoint: req.url
        });
        return res.status(403).json({ message: "Only Admin can update user roles" });
      }

      const user = await User.findByPk(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const role = await Role.findOne({ where: { name: roleName } });
      if (!role) {
        return res.status(400).json({ message: "Invalid roleName" });
      }

      await user.update({ roleId: role.id });

      logger.info('User role updated successfully', {
        targetUserId: userId,
        newRole: role.name,
        updatedBy: req.user?.id,
        endpoint: req.url
      });

      return res.json({
        id: user.id,
        name: user.name,
        email: user.email,
        role: role.name,
      });
    } catch (error: any) {
      logger.error('Error updating user role', {
        error: error.message,
        userId: req.user?.id,
        targetUserId: req.params.userId,
        endpoint: req.url
      });
      return res.status(500).json({ error: "Internal Server Error" });
    }
  };

  // Get user profile (own profile or Admin can view any)
  public getProfile = async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const requestingUserId = req.user?.id;
      const requestingUserRole = req.user?.role;

      if (requestingUserRole !== Roles.Admin && Number(userId) !== requestingUserId) {
        logger.warn('User tried to access another user profile', {
          userId: requestingUserId,
          userRole: requestingUserRole,
          targetUserId: userId,
          endpoint: req.url
        });
        return res.status(403).json({ message: "You can only view your own profile" });
      }

      const user = await User.findByPk(userId, {
        include: [{ model: Role, as: "role", attributes: ["id", "name"] }],
        attributes: { exclude: ["password"] },
      });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      logger.info('User profile retrieved', {
        requestingUserId,
        targetUserId: userId,
        endpoint: req.url
      });

      return res.json(user);
    } catch (error: any) {
      logger.error('Error retrieving user profile', {
        error: error.message,
        userId: req.user?.id,
        targetUserId: req.params.userId,
        endpoint: req.url
      });
      return res.status(500).json({ error: "Internal Server Error" });
    }
  };
}

export const userController = new UserController();
