import type {FastifyInstance} from 'fastify'
import {parseConfig} from '../../config/parse-config.ts'
import {TEST_ORIGIN} from '../../shared/testing/test-origin.ts'
import {buildApp} from '../build-app.ts'
import {testSigningKey} from './test-signing-key.ts'

const encodedTestSigningKey = Buffer.from(
  testSigningKey.export({type: 'pkcs8', format: 'pem'})
).toString('base64')

export function buildTestApp(
  env: Record<string, string | undefined> = {},
  options: Parameters<typeof buildApp>[1] = {}
): FastifyInstance {
  return buildApp(
    parseConfig({
      LOG_LEVEL: 'silent',
      DATABASE_PATH: ':memory:',
      PUBLIC_BASE_URL: TEST_ORIGIN,
      ALLOWED_GITHUB_IDS: '1',
      AUTH_PROVIDER: 'fake',
      COOKIE_SECRET: 'test-cookie-secret-that-is-long-enough',
      OIDC_SIGNING_KEY: encodedTestSigningKey,
      ...env
    }),
    options
  )
}
