import { describe, expect, it } from 'vitest'
import { parseConfig } from './config.ts'

describe('parseConfig', () => {
  it('rejects invalid configuration with an error naming the bad setting', () => {
    expect(() =>
      parseConfig({ PORT: 'not-a-port', LOG_LEVEL: 'loud' }),
    ).toThrow(/Invalid configuration:[\s\S]*PORT[\s\S]*LOG_LEVEL/)
  })
})
