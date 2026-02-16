import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import { userController } from '../../src/users/user.controller';
import { Roles } from '../../src/utils/roles';
import { env } from '../../src/utils/env';

// Mock models
jest.mock('../../models', () => ({
  User: {
    findAll: jest.fn(),
    findOne: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  Role: {
    findOne: jest.fn(),
  },
}));

// Mock logger
jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

const { User, Role } = require('../../models');

describe('UserController', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;

  beforeEach(() => {
    mockRequest = {
      user: undefined,
      body: {},
      params: {},
      url: '/test',
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    jest.clearAllMocks();
  });

  describe('list', () => {
    it('should return all users for Admin', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      const mockUsers = [
        { id: 1, name: 'User 1', email: 'user1@example.com' },
        { id: 2, name: 'User 2', email: 'user2@example.com' },
      ];

      (User.findAll as jest.Mock).mockResolvedValue(mockUsers);

      await userController.list(mockRequest as Request, mockResponse as Response);

      expect(User.findAll).toHaveBeenCalledWith({
        include: [{ model: Role, as: "role", attributes: ["id", "name"] }],
        attributes: { exclude: ["password"] },
      });
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(mockUsers);
    });

    it('should handle errors gracefully', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      const error = new Error('Database error');

      (User.findAll as jest.Mock).mockRejectedValue(error);

      await userController.list(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: 'Internal Server Error',
      });
    });
  });

  describe('create', () => {
    it('should create user successfully for Admin', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      mockRequest.body = {
        name: 'New User',
        email: 'newuser@example.com',
        password: 'password123',
        roleName: 'Manager',
      };

      const mockRole = { id: 2, name: 'Manager' };
      const mockUser = {
        id: 3,
        name: 'New User',
        email: 'newuser@example.com',
        role: 'Manager',
      };

      (User.findOne as jest.Mock).mockResolvedValue(null);
      (Role.findOne as jest.Mock).mockResolvedValue(mockRole);
      (User.create as jest.Mock).mockResolvedValue(mockUser);

      await userController.create(mockRequest as Request, mockResponse as Response);

      expect(User.findOne).toHaveBeenCalledWith({ where: { email: 'newuser@example.com' } });
      expect(Role.findOne).toHaveBeenCalledWith({ where: { name: 'Manager' } });
      expect(User.create).toHaveBeenCalledWith({
        name: 'New User',
        email: 'newuser@example.com',
        password: expect.any(String), // Hashed password
        roleId: 2,
        createdBy: 1,
      });
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith(mockUser);
    });

    it('should deny non-Admin users from creating users', async () => {
      mockRequest.user = { id: 1, role: Roles.Manager };
      mockRequest.body = {
        name: 'New User',
        email: 'newuser@example.com',
        password: 'password123',
        roleName: 'Employee',
      };

      await userController.create(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Only Admin can create users',
      });
    });

    it('should return 400 if required fields are missing', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      mockRequest.body = {
        name: 'User',
        email: 'user@example.com',
        // missing password and roleName
      };

      await userController.create(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'name, email, password, and roleName are required',
      });
    });

    it('should return 409 if email already exists', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      mockRequest.body = {
        name: 'New User',
        email: 'existing@example.com',
        password: 'password123',
        roleName: 'Employee',
      };

      (User.findOne as jest.Mock).mockResolvedValue({ id: 1 });

      await userController.create(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(409);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Email already registered',
      });
    });

    it('should return 400 if role not found', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      mockRequest.body = {
        name: 'New User',
        email: 'newuser@example.com',
        password: 'password123',
        roleName: 'InvalidRole',
      };

      (User.findOne as jest.Mock).mockResolvedValue(null);
      (Role.findOne as jest.Mock).mockResolvedValue(null);

      await userController.create(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Invalid roleName',
      });
    });
  });

  describe('updateRole', () => {
    it('should update user role successfully for Admin', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      mockRequest.params = { userId: '2' };
      mockRequest.body = { roleName: 'Manager' };

      const mockUser = {
        id: 2,
        name: 'User 2',
        email: 'user2@example.com',
        update: jest.fn(),
      };
      const mockRole = { id: 2, name: 'Manager' };

      (User.findByPk as jest.Mock).mockResolvedValue(mockUser);
      (Role.findOne as jest.Mock).mockResolvedValue(mockRole);

      await userController.updateRole(mockRequest as Request, mockResponse as Response);

      expect(User.findByPk).toHaveBeenCalledWith('2');
      expect(Role.findOne).toHaveBeenCalledWith({ where: { name: 'Manager' } });
      expect(mockUser.update).toHaveBeenCalledWith({ roleId: 2 });
      expect(mockResponse.json).toHaveBeenCalledWith({
        id: 2,
        name: 'User 2',
        email: 'user2@example.com',
        role: 'Manager',
      });
    });

    it('should deny non-Admin users from updating roles', async () => {
      mockRequest.user = { id: 1, role: Roles.Manager };
      mockRequest.params = { userId: '2' };
      mockRequest.body = { roleName: 'Employee' };

      await userController.updateRole(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Only Admin can update user roles',
      });
    });

    it('should return 400 if roleName is missing', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      mockRequest.params = { userId: '2' };
      mockRequest.body = {};

      await userController.updateRole(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'roleName is required',
      });
    });

    it('should return 404 if user not found', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      mockRequest.params = { userId: '999' };
      mockRequest.body = { roleName: 'Manager' };

      (User.findByPk as jest.Mock).mockResolvedValue(null);

      await userController.updateRole(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'User not found',
      });
    });

    it('should return 400 if role not found', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      mockRequest.params = { userId: '2' };
      mockRequest.body = { roleName: 'InvalidRole' };

      const mockUser = { id: 2, name: 'User 2' };

      (User.findByPk as jest.Mock).mockResolvedValue(mockUser);
      (Role.findOne as jest.Mock).mockResolvedValue(null);

      await userController.updateRole(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Invalid roleName',
      });
    });
  });

  describe('getProfile', () => {
    it('should return user profile for Admin viewing any user', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      mockRequest.params = { userId: '2' };

      const mockUser = {
        id: 2,
        name: 'User 2',
        email: 'user2@example.com',
        role: { id: 1, name: 'Employee' },
      };

      (User.findByPk as jest.Mock).mockResolvedValue(mockUser);

      await userController.getProfile(mockRequest as Request, mockResponse as Response);

      expect(User.findByPk).toHaveBeenCalledWith('2', {
        include: [{ model: Role, as: "role", attributes: ["id", "name"] }],
        attributes: { exclude: ["password"] },
      });
      expect(mockResponse.json).toHaveBeenCalledWith(mockUser);
    });

    it('should return user profile for user viewing their own profile', async () => {
      mockRequest.user = { id: 2, role: Roles.Employee };
      mockRequest.params = { userId: '2' };

      const mockUser = {
        id: 2,
        name: 'User 2',
        email: 'user2@example.com',
        role: { id: 1, name: 'Employee' },
      };

      (User.findByPk as jest.Mock).mockResolvedValue(mockUser);

      await userController.getProfile(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.json).toHaveBeenCalledWith(mockUser);
    });

    it('should deny user from viewing another user profile', async () => {
      mockRequest.user = { id: 1, role: Roles.Employee };
      mockRequest.params = { userId: '2' };

      await userController.getProfile(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'You can only view your own profile',
      });
    });

    it('should return 404 if user not found', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      mockRequest.params = { userId: '999' };

      (User.findByPk as jest.Mock).mockResolvedValue(null);

      await userController.getProfile(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'User not found',
      });
    });
  });
});
