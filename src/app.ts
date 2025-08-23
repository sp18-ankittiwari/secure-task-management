import express from "express";
import cors from "cors";

import authRoutes from "./auth/auth.routes";
import userRoutes from "./users/user.routes";
import taskRoutes from "./tasks/task.routes";
import { requestLogger, errorLogger } from "./middlewares/logging";
import logger from "./utils/logger";
import { env } from "./utils/env";

const app = express();

const corsOptions = {
  origin: env.corsOrigin,
  credentials: true,
  optionsSuccessStatus: 200,
};

app.use(requestLogger);

app.use(cors(corsOptions));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({
    ok: true,
    timestamp: new Date().toISOString(),
    environment: env.nodeEnv,
    version: process.env.npm_package_version || "1.0.0",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/tasks", taskRoutes);

app.use(errorLogger);

app.use(
  (
    err: Error,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    logger.error("Unhandled error", {
      error: err.message,
      stack: err.stack,
      url: req.url,
      method: req.method,
      timestamp: new Date().toISOString(),
    });

    res.status(500).json({ message: "Internal Server Error" });
  }
);

export default app;
