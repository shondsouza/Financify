import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${root}` },
      // Next.js normally provides this marker module; in tests it is a no-op.
      { find: 'server-only', replacement: `${root}tests/helpers/server-only-stub.js` },
    ],
  },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.js', 'tests/integration/**/*.test.js'],
    setupFiles: ['tests/helpers/load-env.js'],
    testTimeout: 30000,
    hookTimeout: 60000,
    // integration tests share one admin account; run files one at a time
    fileParallelism: false,
  },
})
