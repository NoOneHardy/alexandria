import {defineConfig} from 'vitest/config'

// Each spec file in a fresh process pays Fastify's cold start in its first
// test, which outgrows the default timeout on a busy machine. Spec files then
// share a process, so every test leaves timers, mocks and stubs as it found
// them.
export default defineConfig({
  test: {
    isolate: false,
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    setupFiles: ['src/shared/testing/use-real-timers-after-each.ts']
  }
})
