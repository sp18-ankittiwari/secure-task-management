import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../utils/env";

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const raw = req.headers.authorization;
  const token = raw?.startsWith("Bearer ") ? raw.slice(7) : undefined;
  if (!token) return res.status(401).json({ message: "No token provided" });

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as { id: number; role: string };
    const role = (decoded.role || "").charAt(0).toUpperCase() + (decoded.role || "").slice(1);
    req.user = { id: decoded.id, role: role as any };
    next();
  } catch {
    return res.status(401).json({ message: "Invalid/expired token" });
  }
}
