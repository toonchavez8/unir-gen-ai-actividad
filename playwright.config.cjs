const path = require("node:path");
const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests/playwright",
  testMatch: "**/*.spec.cjs",
  fullyParallel: false,
  workers: 1,
  timeout: 120000,
  expect: { timeout: 10000 },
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
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: "retain-on-failure",
  },
});
