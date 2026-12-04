import {createPrivateKey, type webcrypto} from 'node:crypto'
import {z} from 'zod'

const configSchema = z.object({
  HOST: z.string().min(1).default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  LOG_LEVEL: z
    .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
    .default('info'),
  DATABASE_PATH: z.string().min(1),
  PUBLIC_BASE_URL: z
    .url({protocol: /^https?$/})
    .transform((url) => url.replace(/\/+$/, '')),
  ALLOWED_GITHUB_IDS: z
    .string()
    .transform((list) => list.split(',').map((id) => id.trim()))
    .pipe(z.array(z.string().regex(/^\d+$/, 'Expected a numeric GitHub ID'))),
  AUTH_PROVIDER: z.enum(['github', 'fake']).default('github'),
  COOKIE_SECRET: z.string().min(32),
  OIDC_SIGNING_KEY: z.string().transform((encoded, context) => {
    const jwk = rsaPrivateJwk(encoded)
    if (jwk === undefined) {
      context.addIssue({
        code: 'custom',
        message: 'Expected a base64-encoded PEM RSA private key',
      })
      return z.NEVER
    }
    return jwk
  }),
})

export type Config = z.infer<typeof configSchema>

export class InvalidConfigError extends Error {
  override name = 'InvalidConfigError'
}

export function parseConfig(env: Record<string, string | undefined>): Config {
  const result = configSchema.safeParse(env)
  if (!result.success) {
    throw new InvalidConfigError(
      `Invalid configuration:\n${z.prettifyError(result.error)}`,
    )
  }
  return result.data
}

export function loadConfig(): Config {
  try {
    return parseConfig(process.env)
  } catch (error) {
    if (error instanceof InvalidConfigError) {
      process.stderr.write(`${error.message}\n`)
      process.exit(1)
    }
    throw error
  }
}

function rsaPrivateJwk(encoded: string): webcrypto.JsonWebKey | undefined {
  try {
    const key = createPrivateKey(Buffer.from(encoded, 'base64').toString())
    return key.asymmetricKeyType === 'rsa'
      ? key.export({format: 'jwk'})
      : undefined
  } catch {
    return undefined
  }
}
