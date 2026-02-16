import { Router } from "express";
import { taskController } from "./task.controller";
import { authenticate } from "../middlewares/auth";
import { requireManager, requireEmployee, canAssignHighPriority, canAccessTask } from "../middlewares/rbac";
import { Roles } from "../utils/roles";

const router = Router();

// All authenticated users can list tasks (RBAC enforced in controller)
router.get("/", authenticate, taskController.list);

// Get single task with ABAC
router.get("/:id", authenticate, canAccessTask, taskController.getById);

// Only Manager and Admin can create tasks
router.post("/", authenticate, requireManager, canAssignHighPriority, taskController.create);

// Only Manager and Admin can update tasks, Employees can update their own
router.put("/:id", authenticate, canAccessTask, canAssignHighPriority, taskController.update);

// Only Manager and Admin can delete tasks
router.delete("/:id", authenticate, requireManager, canAccessTask, taskController.delete);

export default router;
