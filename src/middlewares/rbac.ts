import { Request, Response, NextFunction } from "express";
import { RoleName } from "../utils/roles";
import logger from "../utils/logger";

export function allowRoles(roles: RoleName[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role as RoleName)) {
      logger.warn('Access denied - insufficient role', {
        userId: req.user?.id,
        userRole: req.user?.role,
        requiredRoles: roles,
        endpoint: req.url,
        method: req.method
      });
      return res.status(403).json({ message: "Access denied - insufficient role" });
    }
    next();
  };
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  return allowRoles(["Admin"])(req, res, next);
}

export function requireManager(req: Request, res: Response, next: NextFunction) {
  return allowRoles(["Admin", "Manager"])(req, res, next);
}

export function requireEmployee(req: Request, res: Response, next: NextFunction) {
  return allowRoles(["Admin", "Manager", "Employee"])(req, res, next);
}

// ABAC: Check if user can assign high priority tasks
export function canAssignHighPriority(req: Request, res: Response, next: NextFunction) {
  const { priority } = req.body;
  
  if (priority === "high" && req.user?.role !== "Manager" && req.user?.role !== "Admin") {
    logger.warn('Access denied - cannot assign high priority task', {
      userId: req.user?.id,
      userRole: req.user?.role,
      priority,
      endpoint: req.url,
      method: req.method
    });
    return res.status(403).json({ 
      message: "Only Manager and Admin can assign high priority tasks" 
    });
  }
  
  next();
}

// ABAC: Check if user can access task based on ownership and role
export function canAccessTask(req: Request, res: Response, next: NextFunction) {
  const taskId = req.params.id;
  const userRole = req.user?.role;
  const userId = req.user?.id;
  
  // Admin and Manager can access all tasks
  if (userRole === "Admin" || userRole === "Manager") {
    return next();
  }
  
  // Employee can only access assigned tasks
  if (userRole === "Employee") {
    return next();
  }
  
  logger.warn('Access denied - cannot access task', {
    userId,
    userRole,
    taskId,
    endpoint: req.url,
    method: req.method
  });
  
  return res.status(403).json({ message: "Access denied - cannot access this task" });
}
