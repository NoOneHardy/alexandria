import type {Config} from './config-schema.ts'
import {InvalidConfigError} from './errors/invalid-config.error.ts'
import {parseConfig} from './parse-config.ts'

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
