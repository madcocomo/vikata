import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  test: {
    environment: 'node',
    globals: true,
    passWithNoTests: true,
    include: [
      'tests/core/**/*.test.ts',
      'tests/services/**/*.test.ts',
      'tests/cloudfunctions/**/*.test.ts',
      'tests/architecture/**/*.test.ts',
      'tests/contracts/**/*.test.ts',
      'tests/integration/**/*.test.ts'
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html']
    }
  },
  resolve: {
    alias: [
      { find: /^@\/interaction\/contracts$/, replacement: fileURLToPath(new URL('./src/interaction/contracts/index.ts', import.meta.url)) },
      { find: /^@\/interaction$/, replacement: fileURLToPath(new URL('./src/interaction/index.ts', import.meta.url)) },
      { find: /^@\/rendering$/, replacement: fileURLToPath(new URL('./src/rendering/index.ts', import.meta.url)) },
      { find: /^@\/rules$/, replacement: fileURLToPath(new URL('./src/rules/index.ts', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url)) }
    ]
  }
})
