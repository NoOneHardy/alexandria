import {describe, expect, it} from 'vitest'
import {parseConfig} from './config.ts'

const validEnv = {
  DATABASE_PATH: '/data/alexandria.db',
  PUBLIC_BASE_URL: 'https://alexandria.example',
  ALLOWED_GITHUB_IDS: '1',
  GITHUB_CLIENT_ID: 'Ov23liExampleClientId',
  GITHUB_CLIENT_SECRET: 'example-client-secret',
}

describe('parseConfig', () => {
  it('rejects invalid configuration with an error naming the bad setting', () => {
    expect(() =>
      parseConfig({...validEnv, PORT: 'not-a-port', LOG_LEVEL: 'loud'}),
    ).toThrow(/Invalid configuration:[\s\S]*PORT[\s\S]*LOG_LEVEL/)
  })

  it('requires a database path, a public base URL and an allow list', () => {
    expect(() => parseConfig({})).toThrow(
      /Invalid configuration:[\s\S]*DATABASE_PATH[\s\S]*PUBLIC_BASE_URL[\s\S]*ALLOWED_GITHUB_IDS/,
    )
  })

  it('accepts a database path', () => {
    expect(parseConfig(validEnv)).toMatchObject({
      DATABASE_PATH: '/data/alexandria.db',
    })
  })

  it('reads the allow list as comma-separated numeric GitHub IDs', () => {
    expect(
      parseConfig({...validEnv, ALLOWED_GITHUB_IDS: ' 1, 583231 ,42'}),
    ).toMatchObject({ALLOWED_GITHUB_IDS: ['1', '583231', '42']})
  })

  it.each(['octocat', '1,,2', '', '1.5', '-3'])(
    'rejects the allow list %j',
    (allowList) => {
      expect(() =>
        parseConfig({...validEnv, ALLOWED_GITHUB_IDS: allowList}),
      ).toThrow(/Invalid configuration:[\s\S]*ALLOWED_GITHUB_IDS/)
    },
  )

  it('uses GitHub as the upstream provider unless the fake is chosen', () => {
    expect(parseConfig(validEnv)).toMatchObject({AUTH_PROVIDER: 'github'})
    expect(parseConfig({...validEnv, AUTH_PROVIDER: 'fake'})).toMatchObject({
      AUTH_PROVIDER: 'fake',
    })
    expect(() => parseConfig({...validEnv, AUTH_PROVIDER: 'gitlab'})).toThrow(
      /Invalid configuration:[\s\S]*AUTH_PROVIDER/,
    )
  })

  it.each(['not a url', 'ftp://alexandria.example'])(
    'rejects the public base URL %j',
    (url) => {
      expect(() => parseConfig({...validEnv, PUBLIC_BASE_URL: url})).toThrow(
        /Invalid configuration:[\s\S]*PUBLIC_BASE_URL/,
      )
    },
  )

  it('drops a trailing slash from the public base URL', () => {
    expect(
      parseConfig({...validEnv, PUBLIC_BASE_URL: 'http://localhost:8080/'}),
    ).toMatchObject({PUBLIC_BASE_URL: 'http://localhost:8080'})
  })

  it('requires the GitHub OAuth app credentials when logging in through GitHub', () => {
    expect(() =>
      parseConfig({
        ...validEnv,
        GITHUB_CLIENT_ID: undefined,
        GITHUB_CLIENT_SECRET: '',
      }),
    ).toThrow(
      /Invalid configuration:[\s\S]*GITHUB_CLIENT_ID[\s\S]*GITHUB_CLIENT_SECRET/,
    )
  })

  it('does not need GitHub credentials with the fake provider', () => {
    expect(
      parseConfig({
        ...validEnv,
        AUTH_PROVIDER: 'fake',
        GITHUB_CLIENT_ID: undefined,
        GITHUB_CLIENT_SECRET: undefined,
      }),
    ).toMatchObject({AUTH_PROVIDER: 'fake'})
  })
})
