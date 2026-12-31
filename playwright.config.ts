import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const PORT = 3100;
const baseURL = `http://localhost:${PORT}`;

// Sign-ups are limited per address. This file is evaluated once per worker, so each worker
// looks like a different visitor. In production Vercel sets this header and clients cannot.
const ip = `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 256)).join(".")}`;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL, extraHTTPHeaders: { "x-real-ip": ip }, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] }, grep: /@mobile/ },
  ],
  // The production build, not the dev server: that's what people will use.
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    env: { NEXT_PUBLIC_SITE_URL: baseURL },
  },
});
