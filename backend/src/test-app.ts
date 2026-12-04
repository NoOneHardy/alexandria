import type {FastifyInstance} from 'fastify'
import {buildApp} from './app.ts'
import {parseConfig} from './config.ts'

export function buildTestApp(
  env: Record<string, string | undefined> = {},
): FastifyInstance {
  return buildApp(
    parseConfig({LOG_LEVEL: 'silent', DATABASE_PATH: ':memory:', ...env}),
  )
}
