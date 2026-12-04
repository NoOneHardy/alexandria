import {describe, expect, it} from 'vitest'
import {parseConfig} from './config.ts'

describe('parseConfig', () => {
  it('rejects invalid configuration with an error naming the bad setting', () => {
    expect(() => parseConfig({PORT: 'not-a-port', LOG_LEVEL: 'loud'})).toThrow(
      /Invalid configuration:[\s\S]*PORT[\s\S]*LOG_LEVEL/,
    )
  })

  it('requires a database path', () => {
    expect(() => parseConfig({})).toThrow(
      /Invalid configuration:[\s\S]*DATABASE_PATH/,
    )
  })

  it('accepts a database path', () => {
    expect(parseConfig({DATABASE_PATH: '/data/alexandria.db'})).toMatchObject({
      DATABASE_PATH: '/data/alexandria.db',
    })
  })
})
