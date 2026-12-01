import { defineConfig } from "@playwright/test";
import path from "node:path";
import { fileURLToPath } from "node:url";

const frontendDirectory = path.dirname(fileURLToPath(import.meta.url));
const backendDirectory = path.resolve(frontendDirectory, "../backend");

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:5174",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "python -m uvicorn app.main:app --host 127.0.0.1 --port 8001",
      cwd: backendDirectory,
      url: "http://127.0.0.1:8001/health",
      timeout: 60_000,
      reuseExistingServer: false,
      env: {
        DATABASE_URL: "sqlite+pysqlite:///./playwright-test.db",
        SECRET_KEY: "playwright-only-test-secret",
        CORS_ORIGINS: "http://127.0.0.1:5174",
      },
    },
    {
      command: "npx vite --host 127.0.0.1 --port 5174",
      cwd: frontendDirectory,
      url: "http://127.0.0.1:5174",
      timeout: 60_000,
      reuseExistingServer: false,
      env: { VITE_API_URL: "http://127.0.0.1:8001/api" },
    },
  ],
});
