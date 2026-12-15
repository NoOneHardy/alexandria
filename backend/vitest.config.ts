import {defineConfig} from 'vitest/config'

// Each spec file in a fresh process pays Fastify's cold start in its first
// test, which outgrows the default timeout on a busy machine.
export default defineConfig({
  test: {isolate: false}
})
