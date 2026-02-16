import dotenv from "dotenv";
dotenv.config();

export const env = {
  // Application
  nodeEnv: process.env.NODE_ENV || "development",
  port: parseInt(process.env.PORT || "5000", 10),

  // JWT Configuration
  jwtSecret: process.env.JWT_SECRET || "supersecret",
  accessTtl: process.env.ACCESS_TTL || "1h",
  jwtIssuer: process.env.JWT_ISSUER || "secure-task-management",
  jwtAudience: process.env.JWT_AUDIENCE || "secure-task-users",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || "refresh-secret",
  jwtRefreshTtl: process.env.JWT_REFRESH_TTL || "7d",

  // Password Security
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || "10", 10),

  // Logging
  logLevel: process.env.LOG_LEVEL || "info",
  logMaxSize: parseInt(process.env.LOG_MAX_SIZE || "5242880", 10), // 5MB
  logMaxFiles: parseInt(process.env.LOG_MAX_FILES || "5", 10),
  logDir: process.env.LOG_DIR || "logs",

  // Security
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:3000",
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10), // 15 minutes
  rateLimitMaxRequests: parseInt(
    process.env.RATE_LIMIT_MAX_REQUESTS || "100",
    10
  ),

  // Database
  databaseUrl: process.env.DATABASE_URL,
  dbHost: process.env.DB_HOST || "127.0.0.1",
  dbPort: parseInt(process.env.DB_PORT || "5432", 10),
  dbName: process.env.DB_NAME || "secure_task_db",
  dbUsername: process.env.DB_USERNAME || "postgres",
  dbPassword: process.env.DB_PASSWORD || "admin",
  dbDialect: process.env.DB_DIALECT || "postgres",

  // Validation
  isDevelopment: process.env.NODE_ENV === "development",
  isProduction: process.env.NODE_ENV === "production",
  isTest: process.env.NODE_ENV === "test",
};
