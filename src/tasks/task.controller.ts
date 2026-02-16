/* eslint-disable @typescript-eslint/no-var-requires */
import { Request, Response } from "express";
import { Roles } from "../utils/roles";
import logger from "../utils/logger";
const { Task, User } = require("../../models");

class TaskController {
  // Manager: view all; Employee: only own; Admin: view all
  public list = async (req: Request, res: Response) => {
    try {
      const userRole = req.user?.role;
      const userId = req.user?.id;

      logger.info('Task list requested', {
        userId,
        userRole,
        endpoint: req.url
      });

      let tasks;
      if (userRole === Roles.Employee) {
        tasks = await Task.findAll({ 
          where: { assignedTo: userId },
          include: [{ model: User, as: 'assignedUser', attributes: ['id', 'name', 'email'] }]
        });
        logger.info('Employee tasks retrieved', { userId, taskCount: tasks.length });
      } else {
        tasks = await Task.findAll({
          include: [{ model: User, as: 'assignedUser', attributes: ['id', 'name', 'email'] }]
        });
        logger.info('All tasks retrieved', { userId, userRole, taskCount: tasks.length });
      }

      return res.json(tasks);
    } catch (error: any) {
      logger.error('Error retrieving tasks', {
        error: error.message,
        userId: req.user?.id,
        endpoint: req.url
      });
      return res.status(500).json({ message: "Failed to retrieve tasks" });
    }
  };

  // Manager and Admin create 
  public create = async (req: Request, res: Response) => {
    try {
      const { title, description, priority, assignedTo } = req.body as {
        title: string; 
        description?: string; 
        priority: "low" | "medium" | "high"; 
        assignedTo: number;
      };

      if (!title || !priority || !assignedTo) {
        return res.status(400).json({ message: "title, priority, assignedTo required" });
      }

      // Verify assigned user exists
      const assignedUser = await User.findByPk(assignedTo);
      if (!assignedUser) {
        return res.status(400).json({ message: "Assigned user not found" });
      }

      // ABAC: only Manager and Admin can assign 'high' priority
      if (priority === "high" && req.user?.role !== Roles.Manager && req.user?.role !== Roles.Admin) {
        logger.warn('High priority task creation denied', {
          userId: req.user?.id,
          userRole: req.user?.role,
          priority,
          endpoint: req.url
        });
        return res.status(403).json({ message: "Only Manager and Admin can assign high priority tasks" });
      }

      const task = await Task.create({ 
        title, 
        description, 
        priority, 
        assignedTo,
        createdBy: req.user?.id
      });

      logger.info('Task created successfully', {
        taskId: task.id,
        createdBy: req.user?.id,
        priority,
        assignedTo
      });

      return res.status(201).json(task);
    } catch (error: any) {
      logger.error('Error creating task', {
        error: error.message,
        userId: req.user?.id,
        endpoint: req.url
      });
      return res.status(500).json({ message: "Failed to create task" });
    }
  };

  // Manager and Admin update (ABAC on priority again)
  public update = async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const { title, description, priority, assignedTo } = req.body as Partial<{
        title: string; 
        description: string; 
        priority: "low" | "medium" | "high"; 
        assignedTo: number;
      }>;

      const task = await Task.findByPk(id);
      if (!task) {
        return res.status(404).json({ message: "Task not found" });
      }

      // ABAC: Check if user can modify this task
      if (req.user?.role === Roles.Employee && task.assignedTo !== req.user?.id) {
        logger.warn('Employee tried to modify unassigned task', {
          userId: req.user?.id,
          taskId: id,
          endpoint: req.url
        });
        return res.status(403).json({ message: "You can only modify your assigned tasks" });
      }

      // ABAC: only Manager and Admin can assign 'high' priority
      if (priority === "high" && req.user?.role !== Roles.Manager && req.user?.role !== Roles.Admin) {
        logger.warn('High priority task update denied', {
          userId: req.user?.id,
          userRole: req.user?.role,
          priority,
          taskId: id,
          endpoint: req.url
        });
        return res.status(403).json({ message: "Only Manager and Admin can assign high priority tasks" });
      }

      await task.update({ title, description, priority, assignedTo });

      logger.info('Task updated successfully', {
        taskId: id,
        updatedBy: req.user?.id,
        priority,
        assignedTo
      });

      return res.json(task);
    } catch (error: any) {
      logger.error('Error updating task', {
        error: error.message,
        userId: req.user?.id,
        taskId: req.params.id,
        endpoint: req.url
      });
      return res.status(500).json({ message: "Failed to update task" });
    }
  };

  // Get single task with ABAC
  public getById = async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const task = await Task.findByPk(id, {
        include: [{ model: User, as: 'assignedUser', attributes: ['id', 'name', 'email'] }]
      });

      if (!task) {
        return res.status(404).json({ message: "Task not found" });
      }

      // ABAC: Check if user can access this task
      if (req.user?.role === Roles.Employee && task.assignedTo !== req.user?.id) {
        logger.warn('Employee tried to access unassigned task', {
          userId: req.user?.id,
          taskId: id,
          endpoint: req.url
        });
        return res.status(403).json({ message: "You can only view your assigned tasks" });
      }

      logger.info('Task retrieved successfully', {
        taskId: id,
        userId: req.user?.id,
        userRole: req.user?.role
      });

      return res.json(task);
    } catch (error: any) {
      logger.error('Error retrieving task', {
        error: error.message,
        userId: req.user?.id,
        taskId: req.params.id,
        endpoint: req.url
      });
      return res.status(500).json({ message: "Failed to retrieve task" });
    }
  };

  // Delete task (Admin and Manager only)
  public delete = async (req: Request, res: Response) => {
    try {
      const id = Number(req.params.id);
      const task = await Task.findByPk(id);

      if (!task) {
        return res.status(404).json({ message: "Task not found" });
      }

      await task.destroy();

      logger.info('Task deleted successfully', {
        taskId: id,
        deletedBy: req.user?.id,
        userRole: req.user?.role
      });

      return res.json({ message: "Task deleted successfully" });
    } catch (error: any) {
      logger.error('Error deleting task', {
        error: error.message,
        userId: req.user?.id,
        taskId: req.params.id,
        endpoint: req.url
      });
      return res.status(500).json({ message: "Failed to delete task" });
    }
  };
}

export const taskController = new TaskController();
