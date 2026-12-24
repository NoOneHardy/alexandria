import {createPrivateKey, type webcrypto} from 'node:crypto'
import {dirname, join} from 'node:path'
import {z} from 'zod'

const commonSettingsSchema = z.object({
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  DATABASE_PATH: z.string().min(1),
  BUILDING_SETS_PATH: z.string().min(1).optional(),
  PUBLIC_BASE_URL: z
    .url({protocol: /^https?$/})
    .transform((url) => url.replace(/\/+$/, '')),
  ALLOWED_GITHUB_IDS: z
    .string()
    .transform((list) => list.split(',').map((id) => id.trim()))
    .pipe(z.array(z.string().regex(/^\d+$/, 'Expected a numeric GitHub ID'))),
  COOKIE_SECRET: z.string().min(32),
  OIDC_REGISTRATIONS_PER_HOUR: z.coerce.number().int().min(1).default(30),
  OIDC_SIGNING_KEY: z.string().transform((encoded, context) => {
    const jwk = parseRsaPrivateJwk(encoded)
    if (jwk === undefined) {
      context.addIssue({
        code: 'custom',
        message: 'Expected a base64-encoded PEM RSA private key'
      })
      return z.NEVER
    }
    return jwk
  })
})

const authProviderSchema = z.discriminatedUnion('AUTH_PROVIDER', [
  z.object({
    AUTH_PROVIDER: z.literal('github').default('github'),
    GITHUB_CLIENT_ID: z.string().trim().min(1),
    GITHUB_CLIENT_SECRET: z.string().trim().min(1)
  }),
  z.object({AUTH_PROVIDER: z.literal('fake')})
])

export const configSchema = commonSettingsSchema
  .transform((settings) => ({
    ...settings,
    BUILDING_SETS_PATH:
      settings.BUILDING_SETS_PATH ??
      join(dirname(settings.DATABASE_PATH), 'building-sets')
  }))
  .and(authProviderSchema)

export type Config = z.infer<typeof configSchema>

function parseRsaPrivateJwk(encoded: string): webcrypto.JsonWebKey | undefined {
  try {
    const key = createPrivateKey(Buffer.from(encoded, 'base64').toString())
    return key.asymmetricKeyType === 'rsa'
      ? key.export({format: 'jwk'})
      : undefined
  } catch {
    return undefined
  }
}
