import { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { env } from "../utils/env";
import { Roles } from "../utils/roles";

const { User, Role } = require("../../models");

class AuthController {
  private signAccessToken(payload: { id: number; role: string }) {
    if (!env.jwtSecret) {
      throw new Error("JWT_SECRET is not configured");
    }
    return (jwt.sign as any)(payload, env.jwtSecret, {
      expiresIn: env.accessTtl,
    });
  }

  public register = async (req: Request, res: Response) => {
    try {
      const { name, email, password } = req.body;

      if (!name || !email || !password) {
        return res
          .status(400)
          .json({ message: "name, email, password required" });
      }

      const exists = await User.findOne({ where: { email } });
      if (exists) {
        return res.status(409).json({ message: "Email already registered" });
      }

      const employeeRole = await Role.findOne({
        where: { name: Roles.Employee },
      });
      if (!employeeRole) {
        return res.status(500).json({ message: "Seed roles first" });
      }

      const hash = await bcrypt.hash(password, env.bcryptRounds);
      const user = await User.create({
        name,
        email,
        password: hash,
        roleId: employeeRole.id,
      });

      return res.status(201).json({
        id: user.id,
        name: user.name,
        email: user.email,
        roleId: user.roleId,
      });
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  };

  public login = async (req: Request, res: Response) => {
    try {
      const { email, password } = req.body as {
        email: string;
        password: string;
      };

      const user = await User.findOne({
        where: { email },
        include: [{ model: Role, as: "role" }],
      });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      const ok = await bcrypt.compare(password, user.password);
      if (!ok) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const roleName: string = user.role?.name || Roles.Employee;
      const token = this.signAccessToken({ id: user.id, role: roleName });

      return res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: roleName,
        },
      });
    } catch (e: any) {
      return res.status(500).json({ error: e.message });
    }
  };
}

export const authController = new AuthController();
