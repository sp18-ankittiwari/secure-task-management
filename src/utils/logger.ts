import winston from "winston";
import path from "path";
import fs from "fs";
import { env } from "./env";

// Create logs directory if it doesn't exist
const logsDir = path.join(process.cwd(), env.logDir);
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: "YYYY-MM-DD HH:mm:ss" }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Create logger instance
const logger = winston.createLogger({
  level: env.logLevel,
  format: logFormat,
  transports: [
    // Error logs
    new winston.transports.File({
      filename: path.join(logsDir, "error.log"),
      level: "error",
      maxsize: env.logMaxSize,
      maxFiles: env.logMaxFiles,
    }),
    // Combined logs
    new winston.transports.File({
      filename: path.join(logsDir, "combined.log"),
      maxsize: env.logMaxSize,
      maxFiles: env.logMaxFiles,
    }),
  ],
});

// Add console transport in development
if (!env.isProduction) {
  logger.add(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      ),
    })
  );
}

export default logger;
