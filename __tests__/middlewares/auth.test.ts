import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { authenticate } from '../../src/middlewares/auth';
import { env } from '../../src/utils/env';

describe('Auth Middleware', () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockRequest = {
      headers: {},
    };
    mockResponse = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    mockNext = jest.fn();
    jest.clearAllMocks();
  });

  describe('authenticate', () => {
    it('should authenticate valid JWT token', () => {
      const payload = { id: 1, role: 'admin' };
      const token = jwt.sign(payload, env.jwtSecret);

      mockRequest.headers = {
        authorization: `Bearer ${token}`,
      };

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockRequest.user).toEqual({
        id: 1,
        role: 'Admin', // Should be capitalized
      });
      expect(mockNext).toHaveBeenCalled();
      expect(mockResponse.status).not.toHaveBeenCalled();
    });

    it('should handle role capitalization correctly', () => {
      const payload = { id: 1, role: 'manager' };
      const token = jwt.sign(payload, env.jwtSecret);

      mockRequest.headers = {
        authorization: `Bearer ${token}`,
      };

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockRequest.user).toEqual({
        id: 1,
        role: 'Manager', // Should be capitalized
      });
      expect(mockNext).toHaveBeenCalled();
    });

    it('should return 401 if no token provided', () => {
      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'No token provided',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 if authorization header is missing Bearer prefix', () => {
      const payload = { id: 1, role: 'admin' };
      const token = jwt.sign(payload, env.jwtSecret);

      mockRequest.headers = {
        authorization: token, // Missing 'Bearer ' prefix
      };

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'No token provided',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 if token is invalid', () => {
      mockRequest.headers = {
        authorization: 'Bearer invalid.token.here',
      };

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockResponse.status).toHaveBeenCalledWith(401);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Invalid/expired token',
      });
      expect(mockNext).not.toHaveBeenCalled();
    });

    it('should return 401 if token is expired', () => {
      const payload = { id: 1, role: 'admin' };
      const token = jwt.sign(payload, env.jwtSecret, { expiresIn: '0s' });

      // Wait a bit to ensure token expires
      setTimeout(() => {
        mockRequest.headers = {
          authorization: `Bearer ${token}`,
        };

        authenticate(mockRequest as Request, mockResponse as Response, mockNext);

        expect(mockResponse.status).toHaveBeenCalledWith(401);
        expect(mockResponse.json).toHaveBeenCalledWith({
          message: 'Invalid/expired token',
        });
        expect(mockNext).not.toHaveBeenCalled();
      }, 100);
    });

    it('should handle missing role in token', () => {
      const payload = { id: 1 }; // No role field
      const token = jwt.sign(payload, env.jwtSecret);

      mockRequest.headers = {
        authorization: `Bearer ${token}`,
      };

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockRequest.user).toEqual({
        id: 1,
        role: '', // Should handle missing role gracefully
      });
      expect(mockNext).toHaveBeenCalled();
    });

    it('should handle empty role in token', () => {
      const payload = { id: 1, role: '' };
      const token = jwt.sign(payload, env.jwtSecret);

      mockRequest.headers = {
        authorization: `Bearer ${token}`,
      };

      authenticate(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockRequest.user).toEqual({
        id: 1,
        role: '', // Should handle empty role gracefully
      });
      expect(mockNext).toHaveBeenCalled();
    });
  });
});
