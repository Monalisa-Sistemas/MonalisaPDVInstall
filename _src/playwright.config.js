import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3193";

export default defineConfig({
  testDir: "./tests",
  timeout: 90_000,
  workers: 1,
  use: {
    baseURL,
    channel: "chrome",
    reducedMotion: "reduce",
    launchOptions: {
      args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    },
  },
  webServer: {
    command:
      "npm run build && npx --no-install vite preview --host 127.0.0.1 --port 3193 --strictPort",
    url: baseURL,
    reuseExistingServer: false,
  },
});
