#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const question = (query) =>
  new Promise((resolve) => rl.question(query, resolve));

async function setupEnvironment() {
  console.log("Secure Task Management System - Environment Setup\n");

  const envPath = path.join(process.cwd(), ".env");
  const examplePath = path.join(process.cwd(), "env.example");

  // Check if .env already exists
  if (fs.existsSync(envPath)) {
    const overwrite = await question(
      "env file already exists. Overwrite? (y/N): "
    );
    if (overwrite.toLowerCase() !== "y") {
      console.log("Setup cancelled.");
      rl.close();
      return;
    }
  }

  // Check if env.example exists
  if (!fs.existsSync(examplePath)) {
    console.log("env.example file not found. Please create it first.");
    rl.close();
    return;
  }

  try {
    // Read the example file
    const exampleContent = fs.readFileSync(examplePath, "utf8");

    // Generate .env content with user input
    const envContent = await generateEnvContent(exampleContent);

    // Write .env file
    fs.writeFileSync(envPath, envContent);

    console.log("\n✅ Environment file created successfully!");
    console.log("📁 Location:", envPath);
    console.log(
      "\n🔐 Important: Review and update sensitive values in .env file"
    );
    console.log(
      " Remember: .env is in .gitignore and should not be committed"
    );
  } catch (error) {
    console.error(" Error creating environment file:", error.message);
  }

  rl.close();
}

async function generateEnvContent(exampleContent) {
  let content = exampleContent;

  console.log("Please provide the following configuration values:\n");

  // JWT Secret
  const jwtSecret = await question("JWT Secret (leave empty for random): ");
  if (jwtSecret) {
    content = content.replace(
      "your-super-secret-jwt-key-change-in-production",
      jwtSecret
    );
  } else {
    const randomSecret = generateRandomSecret();
    content = content.replace(
      "your-super-secret-jwt-key-change-in-production",
      randomSecret
    );
    console.log(`Generated JWT Secret: ${randomSecret}`);
  }

  // Database configuration
  const dbHost =
    (await question("Database Host (127.0.0.1): ")) || "127.0.0.1";
  const dbPort = (await question("🔌 Database Port (5432): ")) || "5432";
  const dbName =
    (await question("Database Name (secure_task_db): ")) || "secure_task_db";
  const dbUsername =
    (await question("Database Username (postgres): ")) || "postgres";
  const dbPassword =
    (await question(" Database Password (admin): ")) || "admin";

  content = content.replace("127.0.0.1", dbHost);
  content = content.replace("5432", dbPort);
  content = content.replace("secure_task_db", dbName);
  content = content.replace("postgres", dbUsername);
  content = content.replace("admin", dbPassword);

  // CORS Origin
  const corsOrigin =
    (await question("🌐 CORS Origin (http://localhost:3000): ")) ||
    "http://localhost:3000";
  content = content.replace("http://localhost:3000", corsOrigin);

  // Port
  const port = (await question("🚪 Server Port (5000): ")) || "5000";
  content = content.replace("5000", port);

  return content;
}

function generateRandomSecret() {
  const chars =
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";
  let result = "";
  for (let i = 0; i < 32; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// Run the setup
setupEnvironment().catch(console.error);
