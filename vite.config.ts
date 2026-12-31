import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'

// Serves docs/schema/product.schema.json at <base>product.schema.json, in dev and in the build, so the page can link to it.
const productSchema = (): Plugin => ({
  name: 'product-schema',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (!req.url?.split('?')[0].endsWith('/product.schema.json')) return next()
      res.setHeader('Content-Type', 'application/schema+json')
      res.end(readFileSync('docs/schema/product.schema.json'))
    })
  },
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: 'product.schema.json', source: readFileSync('docs/schema/product.schema.json') })
  },
})

export default defineConfig({
  plugins: [vue(), productSchema()],
  define: {
    __BUILD_TIMESTAMP__: JSON.stringify(new Date().toISOString()),
    __BUILD_COMMIT__: JSON.stringify(execSync('git rev-parse HEAD').toString().trim()),
  },
  test: {
    coverage: {
      provider: 'v8',
      // The TypeScript modules the tests exercise. The Vue components and the app's wiring (entry, router, start-over) have no tests, so they are left out rather than counted at zero.
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/**/*.fixtures.ts', 'src/**/*.d.ts', 'src/main.ts', 'src/router.ts', 'src/start-over.ts'],
      reporter: ['text-summary', 'text', 'html'],
      // Floors a little below the coverage measured when they were set, so a change that drops coverage fails.
      thresholds: { statements: 97, branches: 93, functions: 98, lines: 98 },
    },
  },
})
