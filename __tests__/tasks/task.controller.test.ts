import { Request, Response } from 'express';
import { taskController } from '../../src/tasks/task.controller';
import { Roles } from '../../src/utils/roles';

// Mock models
jest.mock('../../models', () => ({
  Task: {
    findAll: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    destroy: jest.fn(),
  },
  User: {
    findByPk: jest.fn(),
  },
}));

// Mock logger
jest.mock('../../src/utils/logger', () => ({
  info: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
}));

const { Task, User } = require('../../models');

describe('TaskController', () => {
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
    it('should return all tasks for Admin users', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      const mockTasks = [
        { id: 1, title: 'Task 1', assignedTo: 2 },
        { id: 2, title: 'Task 2', assignedTo: 3 },
      ];

      (Task.findAll as jest.Mock).mockResolvedValue(mockTasks);

      await taskController.list(mockRequest as Request, mockResponse as Response);

      expect(Task.findAll).toHaveBeenCalledWith({
        include: [{ model: User, as: 'assignedUser', attributes: ['id', 'name', 'email'] }]
      });
      expect(mockResponse.json).toHaveBeenCalledWith(mockTasks);
    });

    it('should return only assigned tasks for Employee users', async () => {
      mockRequest.user = { id: 1, role: Roles.Employee };
      const mockTasks = [
        { id: 1, title: 'Task 1', assignedTo: 1 },
      ];

      (Task.findAll as jest.Mock).mockResolvedValue(mockTasks);

      await taskController.list(mockRequest as Request, mockResponse as Response);

      expect(Task.findAll).toHaveBeenCalledWith({
        where: { assignedTo: 1 },
        include: [{ model: User, as: 'assignedUser', attributes: ['id', 'name', 'email'] }]
      });
      expect(mockResponse.json).toHaveBeenCalledWith(mockTasks);
    });

    it('should handle errors gracefully', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      const error = new Error('Database error');

      (Task.findAll as jest.Mock).mockRejectedValue(error);

      await taskController.list(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Failed to retrieve tasks',
      });
    });
  });

  describe('create', () => {
    it('should create task successfully for Manager', async () => {
      mockRequest.user = { id: 1, role: Roles.Manager };
      mockRequest.body = {
        title: 'New Task',
        description: 'Task description',
        priority: 'medium',
        assignedTo: 2,
      };

      const mockAssignedUser = { id: 2, name: 'John Doe' };
      const mockTask = {
        id: 1,
        title: 'New Task',
        description: 'Task description',
        priority: 'medium',
        assignedTo: 2,
        createdBy: 1,
      };

      (User.findByPk as jest.Mock).mockResolvedValue(mockAssignedUser);
      (Task.create as jest.Mock).mockResolvedValue(mockTask);

      await taskController.create(mockRequest as Request, mockResponse as Response);

      expect(User.findByPk).toHaveBeenCalledWith(2);
      expect(Task.create).toHaveBeenCalledWith({
        title: 'New Task',
        description: 'Task description',
        priority: 'medium',
        assignedTo: 2,
        createdBy: 1,
      });
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith(mockTask);
    });

    it('should deny high priority task creation for Employee', async () => {
      mockRequest.user = { id: 1, role: Roles.Employee };
      mockRequest.body = {
        title: 'High Priority Task',
        priority: 'high',
        assignedTo: 2,
      };

      await taskController.create(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Only Manager and Admin can assign high priority tasks',
      });
    });

    it('should return 400 if required fields are missing', async () => {
      mockRequest.user = { id: 1, role: Roles.Manager };
      mockRequest.body = {
        title: 'Task',
        // missing priority and assignedTo
      };

      await taskController.create(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'title, priority, assignedTo required',
      });
    });

    it('should return 400 if assigned user not found', async () => {
      mockRequest.user = { id: 1, role: Roles.Manager };
      mockRequest.body = {
        title: 'Task',
        priority: 'medium',
        assignedTo: 999,
      };

      (User.findByPk as jest.Mock).mockResolvedValue(null);

      await taskController.create(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Assigned user not found',
      });
    });
  });

  describe('update', () => {
    it('should update task successfully for Manager', async () => {
      mockRequest.user = { id: 1, role: Roles.Manager };
      mockRequest.params = { id: '1' };
      mockRequest.body = {
        title: 'Updated Task',
        priority: 'high',
      };

      const mockTask = {
        id: 1,
        title: 'Original Task',
        assignedTo: 2,
        update: jest.fn(),
      };

      (Task.findByPk as jest.Mock).mockResolvedValue(mockTask);

      await taskController.update(mockRequest as Request, mockResponse as Response);

      expect(Task.findByPk).toHaveBeenCalledWith(1);
      expect(mockTask.update).toHaveBeenCalledWith({
        title: 'Updated Task',
        priority: 'high',
      });
      expect(mockResponse.json).toHaveBeenCalledWith(mockTask);
    });

    it('should deny Employee from updating unassigned task', async () => {
      mockRequest.user = { id: 1, role: Roles.Employee };
      mockRequest.params = { id: '1' };
      mockRequest.body = { title: 'Updated Task' };

      const mockTask = {
        id: 1,
        title: 'Original Task',
        assignedTo: 2, // Different user
      };

      (Task.findByPk as jest.Mock).mockResolvedValue(mockTask);

      await taskController.update(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'You can only modify your assigned tasks',
      });
    });

    it('should return 404 if task not found', async () => {
      mockRequest.user = { id: 1, role: Roles.Manager };
      mockRequest.params = { id: '999' };

      (Task.findByPk as jest.Mock).mockResolvedValue(null);

      await taskController.update(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Task not found',
      });
    });
  });

  describe('getById', () => {
    it('should return task for Admin', async () => {
      mockRequest.user = { id: 1, role: Roles.Admin };
      mockRequest.params = { id: '1' };

      const mockTask = {
        id: 1,
        title: 'Task 1',
        assignedTo: 2,
      };

      (Task.findByPk as jest.Mock).mockResolvedValue(mockTask);

      await taskController.getById(mockRequest as Request, mockResponse as Response);

      expect(Task.findByPk).toHaveBeenCalledWith(1, {
        include: [{ model: User, as: 'assignedUser', attributes: ['id', 'name', 'email'] }]
      });
      expect(mockResponse.json).toHaveBeenCalledWith(mockTask);
    });

    it('should deny Employee access to unassigned task', async () => {
      mockRequest.user = { id: 1, role: Roles.Employee };
      mockRequest.params = { id: '1' };

      const mockTask = {
        id: 1,
        title: 'Task 1',
        assignedTo: 2, // Different user
      };

      (Task.findByPk as jest.Mock).mockResolvedValue(mockTask);

      await taskController.getById(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(403);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'You can only view your assigned tasks',
      });
    });
  });

  describe('delete', () => {
    it('should delete task successfully for Manager', async () => {
      mockRequest.user = { id: 1, role: Roles.Manager };
      mockRequest.params = { id: '1' };

      const mockTask = {
        id: 1,
        title: 'Task 1',
        destroy: jest.fn(),
      };

      (Task.findByPk as jest.Mock).mockResolvedValue(mockTask);

      await taskController.delete(mockRequest as Request, mockResponse as Response);

      expect(Task.findByPk).toHaveBeenCalledWith(1);
      expect(mockTask.destroy).toHaveBeenCalled();
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Task deleted successfully',
      });
    });

    it('should return 404 if task not found', async () => {
      mockRequest.user = { id: 1, role: Roles.Manager };
      mockRequest.params = { id: '999' };

      (Task.findByPk as jest.Mock).mockResolvedValue(null);

      await taskController.delete(mockRequest as Request, mockResponse as Response);

      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        message: 'Task not found',
      });
    });
  });
});
