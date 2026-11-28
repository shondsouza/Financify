import { defineConfig, devices } from '@playwright/test'

const baseURL = process.env.TEST_BASE_URL || 'http://localhost:3000'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1, // tests share the demo admin account
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
    viewport: { width: 1366, height: 900 },
  },
  webServer: {
    command: 'yarn dev',
    url: baseURL,
    reuseExistingServer: true,
    timeout: 180_000,
  },
})
