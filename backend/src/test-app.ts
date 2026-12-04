import type {FastifyInstance} from 'fastify'
import {buildApp} from './app.ts'
import {parseConfig} from './config.ts'

export function buildTestApp(
  env: Record<string, string | undefined> = {},
): FastifyInstance {
  return buildApp(
    parseConfig({
      LOG_LEVEL: 'silent',
      DATABASE_PATH: ':memory:',
      PUBLIC_BASE_URL: 'http://localhost:8080',
      ALLOWED_GITHUB_IDS: '1',
      AUTH_PROVIDER: 'fake',
      ...env,
    }),
  )
}
