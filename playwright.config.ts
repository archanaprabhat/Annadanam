import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3100",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "mobile-chrome",
      use: { ...devices["Pixel 5"] },
    },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        // Run the production build so the test does not fight a dev-server
        // cache. Port 3100 keeps it separate from a local `pnpm dev`.
        command: "pnpm build && pnpm exec next start -p 3100",
        url: "http://localhost:3100/ml",
        reuseExistingServer: false,
        timeout: 240_000,
      },
});
