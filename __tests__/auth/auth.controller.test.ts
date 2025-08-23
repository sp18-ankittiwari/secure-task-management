import { Request, Response } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { authController } from '../../src/auth/auth.controller';
import { env } from '../../src/utils/env';

// Mock models
jest.mock('../../models', () => ({
  User: {
    findOne: jest.fn(),
    create: jest.fn(),
  },
  Role: {
    findOne: jest.fn(),
  },
}));

const { User, Role } = require('../../models');

describe('AuthController', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: jest.Mock;

  beforeEach(() => {
    mockRequest = {
      body: {},
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    mockNext = jest.fn();
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
      };

      mockRequest.body = userData;

      const mockRole = { id: 1, name: 'Employee' };
      const mockUser = {
        id: 1,
        name: userData.name,
        email: userData.email,
        roleId: mockRole.id,
      };

      (User.findOne as jest.Mock).mockResolvedValue(null);
      (Role.findOne as jest.Mock).mockResolvedValue(mockRole);
      (User.create as jest.Mock).mockResolvedValue(mockUser);

      await authController.register(mockRequest as Request, mockResponse as Response);

      expect(User.findOne).toHaveBeenCalledWith({ where: { email: userData.email } });
      expect(Role.findOne).toHaveBeenCalledWith({ where: { name: 'Employee' } });
      expect(User.create).toHaveBeenCalledWith({
        name: userData.name,
        email: userData.email,
        password: expect.any(String), // Hashed password
        roleId: mockRole.id,
      });
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith({
        id: mockUser.id,
        name: mockUser.name,
        email: mockUser.email,
        roleId: mockUser.roleId,
      });
    });

    it('should return 400 if required fields are missing', async () => {
      mockRequest.body = { name: 'Test User' };

      await authController.register(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'name, email, password required',
      });
    });

    it('should return 409 if email already exists', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
      };

      mockRequest.body = userData;

      (User.findOne as jest.Mock).mockResolvedValue({ id: 1 });

      await authController.register(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(409);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Email already registered',
      });
    });

    it('should return 500 if role not found', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
      };

      mockRequest.body = userData;

      (User.findOne as jest.Mock).mockResolvedValue(null);
      (Role.findOne as jest.Mock).mockResolvedValue(null);

      await authController.register(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Seed roles first',
      });
    });
  });

  describe('login', () => {
    it('should login user successfully', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'password123',
      };

      mockRequest.body = loginData;

      const mockUser = {
        id: 1,
        name: 'Test User',
        email: loginData.email,
        password: await bcrypt.hash('password123', env.bcryptRounds),
        role: { name: 'Employee' },
      };

      (User.findOne as jest.Mock).mockResolvedValue(mockUser);

      await authController.login(mockRequest as Request, mockResponse as Response);

      expect(User.findOne).toHaveBeenCalledWith({
        where: { email: loginData.email },
        include: [{ model: Role, as: 'role' }],
      });
      expect(mockResponse.json).toHaveBeenCalledWith({
        token: expect.any(String),
        user: {
          id: mockUser.id,
          name: mockUser.name,
          email: mockUser.email,
          role: 'Employee',
        },
      });
    });

    it('should return 404 if user not found', async () => {
      const loginData = {
        email: 'nonexistent@example.com',
        password: 'password123',
      };

      mockRequest.body = loginData;

      (User.findOne as jest.Mock).mockResolvedValue(null);

      await authController.login(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'User not found',
      });
    });

    it('should return 401 if password is incorrect', async () => {
      const loginData = {
        email: 'test@example.com',
        password: 'wrongpassword',
      };

      mockRequest.body = loginData;

      const mockUser = {
        id: 1,
        name: 'Test User',
        email: loginData.email,
        password: await bcrypt.hash('password123', env.bcryptRounds),
        role: { name: 'Employee' },
      };

      (User.findOne as jest.Mock).mockResolvedValue(mockUser);

      await authController.login(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Invalid credentials',
      });
    });
  });
});
