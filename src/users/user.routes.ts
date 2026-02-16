import { Router } from "express";
import { userController } from "./user.controller";
import { authenticate } from "../middlewares/auth";
import { requireAdmin } from "../middlewares/rbac";

const router = Router();

// Only Admin can list all users
router.get("/", authenticate, requireAdmin, userController.list);

// Only Admin can create users
router.post("/", authenticate, requireAdmin, userController.create);

// Only Admin can update user roles
router.put("/:userId/role", authenticate, requireAdmin, userController.updateRole);

// Users can view their own profile, Admin can view any
router.get("/:userId", authenticate, userController.getProfile);

export default router;
