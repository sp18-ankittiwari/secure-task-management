import app from "./app";
import { env } from "./utils/env";
import logger from "./utils/logger";

const PORT = env.port || 3000;

app.listen(PORT, () => {
  logger.info(`Server running on http://localhost:${PORT}`, {
    port: PORT,
    nodeEnv: env.nodeEnv,
    timestamp: new Date().toISOString(),
  });

  if (env.isDevelopment) {
    console.log(`Server running on http://localhost:${PORT}`);
    console.log(`Environment: ${env.nodeEnv}`);
    console.log(
      `JWT Secret: ${
        env.jwtSecret === "supersecret"
          ? "Using default secret"
          : "Custom secret configured"
      }`
    );
  }
});
