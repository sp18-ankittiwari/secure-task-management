import { Request, Response, NextFunction } from "express";
import { requestLogger, errorLogger } from "../../src/middlewares/logging";

// Mock the logger
const mockLogger = {
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
};

jest.mock("../../src/utils/logger", () => ({
  __esModule: true,
  default: mockLogger,
}));

describe("Logging Middleware", () => {
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: jest.MockedFunction<NextFunction>;

  beforeEach(() => {
    mockRequest = {
      method: "GET",
      url: "/test",
      ip: "127.0.0.1",
      get: jest.fn().mockReturnValue("Mozilla/5.0 (Test Browser)"),
    };

    mockResponse = {
      statusCode: 200,
      end: jest.fn(),
    };

    mockNext = jest.fn();

    jest.clearAllMocks();
  });

  describe("requestLogger", () => {
    it("should log incoming request details", () => {
      requestLogger(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockLogger.info).toHaveBeenCalledWith("Incoming request", {
        method: "GET",
        url: "/test",
        ip: "127.0.0.1",
        userAgent: "Mozilla/5.0 (Test Browser)",
        timestamp: expect.any(String),
      });
      expect(mockNext).toHaveBeenCalled();
    });

    it("should handle missing user agent", () => {
      (mockRequest.get as jest.Mock).mockReturnValue(undefined);

      requestLogger(mockRequest as Request, mockResponse as Response, mockNext);

      expect(mockLogger.info).toHaveBeenCalledWith("Incoming request", {
        method: "GET",
        url: "/test",
        ip: "127.0.0.1",
        userAgent: undefined,
        timestamp: expect.any(String),
      });
    });

    it("should handle missing ip address", () => {
      const requestWithoutIp = { ...mockRequest, ip: undefined };

      requestLogger(
        requestWithoutIp as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockLogger.info).toHaveBeenCalledWith("Incoming request", {
        method: "GET",
        url: "/test",
        ip: undefined,
        userAgent: "Mozilla/5.0 (Test Browser)",
        timestamp: expect.any(String),
      });
    });
  });

  describe("errorLogger", () => {
    it("should log error details", () => {
      const error = new Error("Test error message");
      error.stack = "Error: Test error message\n    at test.js:1:1";

      errorLogger(
        error,
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockLogger.error).toHaveBeenCalledWith("Error occurred", {
        error: "Test error message",
        stack: "Error: Test error message\n    at test.js:1:1",
        method: "GET",
        url: "/test",
        ip: "127.0.0.1",
        timestamp: expect.any(String),
      });
      expect(mockNext).toHaveBeenCalledWith(error);
    });

    it("should handle error without stack trace", () => {
      const error = new Error("Test error message");
      // Create a new error object without stack
      const errorWithoutStack = Object.create(Error.prototype);
      Object.assign(errorWithoutStack, {
        name: error.name,
        message: error.message,
        stack: undefined,
      });

      errorLogger(
        errorWithoutStack as Error,
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockLogger.error).toHaveBeenCalledWith("Error occurred", {
        error: "Test error message",
        stack: undefined,
        method: "GET",
        url: "/test",
        ip: "127.0.0.1",
        timestamp: expect.any(String),
      });
    });

    it("should handle missing request properties", () => {
      const error = new Error("Test error");
      const requestWithMissingProps = {
        ...mockRequest,
        method: undefined,
        url: undefined,
        ip: undefined,
      };

      errorLogger(
        error,
        requestWithMissingProps as unknown as Request,
        mockResponse as Response,
        mockNext
      );

      expect(mockLogger.error).toHaveBeenCalledWith("Error occurred", {
        error: "Test error",
        stack: expect.any(String),
        method: undefined,
        url: undefined,
        ip: undefined,
        timestamp: expect.any(String),
      });
    });
  });

  describe("requestLogger response end override", () => {
    it("should properly override res.end method", () => {
      const originalEnd = mockResponse.end;
      let capturedEnd: any;

      requestLogger(mockRequest as Request, mockResponse as Response, mockNext);

      // The middleware should have overridden res.end
      expect(mockResponse.end).not.toBe(originalEnd);

      // Capture the overridden function
      capturedEnd = mockResponse.end;

      // Test that the overridden function calls the original
      const mockChunk = "response data";
      const mockEncoding = "utf8";

      if (capturedEnd && typeof capturedEnd === "function") {
        capturedEnd.call(mockResponse, mockChunk, mockEncoding);
      }

      // Should call the original end method
      expect(originalEnd).toHaveBeenCalledWith(mockChunk, mockEncoding);
    });

    it("should handle res.end call without parameters", () => {
      const originalEnd = mockResponse.end;

      requestLogger(mockRequest as Request, mockResponse as Response, mockNext);

      const capturedEnd = mockResponse.end;

      // Call without parameters
      if (capturedEnd && typeof capturedEnd === "function") {
        // Use apply instead of call to avoid type issues
        capturedEnd.apply(mockResponse, []);
      }

      expect(originalEnd).toHaveBeenCalledWith();
    });
  });
});
