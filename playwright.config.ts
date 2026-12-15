import { defineConfig } from "@playwright/test";

const deployedUrl = process.env.TWINLOCK_URL;
const localUrl = "http://127.0.0.1:4173";

export default defineConfig({
  testDir: "./tests",
  retries: 0,
  workers: 1,
  use: {
    browserName: "chromium",
    headless: true,
    hasTouch: true,
    baseURL: deployedUrl ?? localUrl,
    viewport: { width: 1440, height: 900 },
  },
  webServer: deployedUrl
    ? undefined
    : {
        command: "npm run preview -- --host 127.0.0.1 --port 4173 --strictPort",
        url: localUrl,
      },
});
