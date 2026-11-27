import { defineConfig, devices } from "@playwright/test";

const executablePath = process.env.VAREN_CHROMIUM;
export default defineConfig({
  testDir: "./tests",
  timeout: 90_000,
  retries: 0,
  workers: 1,
  reporter: "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: process.env.VAREN_TEST_URL ?? "http://127.0.0.1:4173",
    launchOptions: {
      executablePath,
      args: [
        "--enable-webgl",
        "--use-gl=angle",
        "--use-angle=swiftshader",
        "--enable-unsafe-swiftshader",
      ],
    },
  },
  webServer: process.env.VAREN_TEST_URL
    ? undefined
    : {
        command: "node scripts/serve.mjs",
        url: "http://127.0.0.1:4173",
        reuseExistingServer: true,
      },
});
