import {z} from 'zod'
import {type Config, configSchema} from './config-schema.ts'
import {InvalidConfigError} from './errors/invalid-config.error.ts'

export function parseConfig(env: Record<string, string | undefined>): Config {
  const result = configSchema.safeParse(env)
  if (!result.success) {
    throw new InvalidConfigError(
      `Invalid configuration:\n${z.prettifyError(result.error)}`
    )
  }
  return result.data
}
