import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import uniModule from '@dcloudio/vite-plugin-uni'

const uni = typeof uniModule === 'function' ? uniModule : (uniModule as { default: typeof uniModule }).default

export default defineConfig({
  plugins: [uni()],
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
