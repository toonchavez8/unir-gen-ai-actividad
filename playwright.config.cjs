const path = require("node:path");
const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests/playwright",
  testMatch: "**/*.spec.cjs",
  // T-16 se registra como comprobación manual por indicación del usuario.
  testIgnore: ["**/history-exports.spec.cjs"],
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 300000,
  expect: { timeout: 15000 },
  outputDir: path.join("artifacts", "playwright", "test-results"),
  reporter: [
    ["list"],
    [
      "html",
      {
        outputFolder: path.join("artifacts", "playwright", "report"),
        open: "never",
      },
    ],
  ],
  use: {
    browserName: "chromium",
    headless: false,
    viewport: { width: 1440, height: 1000 },
    acceptDownloads: true,
    actionTimeout: 15000,
    navigationTimeout: 60000,
    serviceWorkers: "block",
    screenshot: "on",
    trace: "on",
    video: "retain-on-failure",
  },
});
