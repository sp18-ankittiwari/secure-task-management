import { Request, Response, NextFunction } from 'express';
import { allowRoles, requireAdmin, requireManager, canAssignHighPriority, canAccessTask } from '../../src/middlewares/rbac';

// Mock logger
jest.mock('../../src/utils/logger', () => ({
  warn: jest.fn(),
}));

describe('RBAC Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockRequest = {
      user: undefined,
      url: '/test',
      method: 'GET',
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    mockNext = jest.fn();
    jest.clearAllMocks();
  });

  describe('allowRoles', () => {
    it('should allow access when user has required role', () => {
      mockRequest.user = { id: 1, role: 'Admin' };

      allowRoles(['Admin'])(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should deny access when user has insufficient role', () => {
      mockRequest.user = { id: 1, role: 'Employee' };

      allowRoles(['Admin', 'Manager'])(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Access denied - insufficient role',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should deny access when no user is authenticated', () => {
      allowRoles(['Admin'])(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Access denied - insufficient role',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });
  });

  describe('requireAdmin', () => {
    it('should allow access for Admin users', () => {
      mockRequest.user = { id: 1, role: 'Admin' };

      requireAdmin(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should deny access for non-Admin users', () => {
      mockRequest.user = { id: 1, role: 'Manager' };

      requireAdmin(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Access denied - insufficient role',
      });
    });
  });

  describe('requireManager', () => {
    it('should allow access for Admin users', () => {
      mockRequest.user = { id: 1, role: 'Admin' };

      requireManager(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should allow access for Manager users', () => {
      mockRequest.user = { id: 1, role: 'Manager' };

      requireManager(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should deny access for Employee users', () => {
      mockRequest.user = { id: 1, role: 'Employee' };

      requireManager(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Access denied - insufficient role',
      });
    });
  });

  describe('canAssignHighPriority', () => {
    it('should allow Admin to assign high priority tasks', () => {
      mockRequest.user = { id: 1, role: 'Admin' };
      mockRequest.body = { priority: 'high' };

      canAssignHighPriority(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should allow Manager to assign high priority tasks', () => {
      mockRequest.user = { id: 1, role: 'Manager' };
      mockRequest.body = { priority: 'high' };

      canAssignHighPriority(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should deny Employee from assigning high priority tasks', () => {
      mockRequest.user = { id: 1, role: 'Employee' };
      mockRequest.body = { priority: 'high' };

      canAssignHighPriority(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Only Manager and Admin can assign high priority tasks',
      });
    });

    it('should allow any user to assign low priority tasks', () => {
      mockRequest.user = { id: 1, role: 'Employee' };
      mockRequest.body = { priority: 'low' };

      canAssignHighPriority(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should allow any user to assign medium priority tasks', () => {
      mockRequest.user = { id: 1, role: 'Employee' };
      mockRequest.body = { priority: 'medium' };

      canAssignHighPriority(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });
  });

  describe('canAccessTask', () => {
    it('should allow Admin to access any task', () => {
      mockRequest.user = { id: 1, role: 'Admin' };
      mockRequest.params = { id: '123' };

      canAccessTask(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should allow Manager to access any task', () => {
      mockRequest.user = { id: 1, role: 'Manager' };
      mockRequest.params = { id: '123' };

      canAccessTask(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should allow Employee to access tasks (ownership check will be done in controller)', () => {
      mockRequest.user = { id: 1, role: 'Employee' };
      mockRequest.params = { id: '123' };

      canAccessTask(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });
  });
});
