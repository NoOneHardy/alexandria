import {generateKeyPairSync, type KeyObject} from 'node:crypto'
import {describe, expect, it} from 'vitest'
import {parseConfig} from './parse-config.ts'

function encodePrivateKey(key: KeyObject): string {
  return Buffer.from(key.export({type: 'pkcs8', format: 'pem'})).toString(
    'base64'
  )
}

const rsaKey = generateKeyPairSync('rsa', {modulusLength: 2048}).privateKey

const validEnv = {
  DATABASE_PATH: '/data/alexandria.db',
  PUBLIC_BASE_URL: 'https://alexandria.example',
  ALLOWED_GITHUB_IDS: '1',
  GITHUB_CLIENT_ID: 'Ov23liExampleClientId',
  GITHUB_CLIENT_SECRET: 'example-client-secret',
  COOKIE_SECRET: 'x'.repeat(32),
  OIDC_SIGNING_KEY: encodePrivateKey(rsaKey)
}

describe('parseConfig', () => {
  it('rejects invalid configuration with an error naming the bad setting', () => {
    expect(() =>
      parseConfig({...validEnv, PORT: 'not-a-port', LOG_LEVEL: 'loud'})
    ).toThrow(/Invalid configuration:[\s\S]*PORT[\s\S]*LOG_LEVEL/)
  })

  it('requires a database path, a public base URL, an allow list, a cookie secret and a signing key', () => {
    expect(() => parseConfig({})).toThrow(
      /Invalid configuration:[\s\S]*DATABASE_PATH[\s\S]*PUBLIC_BASE_URL[\s\S]*ALLOWED_GITHUB_IDS[\s\S]*COOKIE_SECRET[\s\S]*OIDC_SIGNING_KEY/
    )
  })

  it('rejects a cookie secret shorter than 32 characters', () => {
    expect(() =>
      parseConfig({...validEnv, COOKIE_SECRET: 'x'.repeat(31)})
    ).toThrow(/Invalid configuration:[\s\S]*COOKIE_SECRET/)
  })

  it('reads the signing key as a base64-encoded PEM private key', () => {
    const {OIDC_SIGNING_KEY} = parseConfig(validEnv)

    expect(OIDC_SIGNING_KEY).toMatchObject({
      kty: 'RSA',
      n: rsaKey.export({format: 'jwk'}).n
    })
    expect(OIDC_SIGNING_KEY).toHaveProperty('d')
  })

  it.each([
    ['not base64 of a key', 'bm90IGEga2V5'],
    [
      'a public key',
      Buffer.from(
        generateKeyPairSync('rsa', {modulusLength: 2048}).publicKey.export({
          type: 'spki',
          format: 'pem'
        })
      ).toString('base64')
    ],
    [
      'an EC key',
      encodePrivateKey(
        generateKeyPairSync('ec', {namedCurve: 'P-256'}).privateKey
      )
    ]
  ])('rejects %s as the signing key', (_description, key) => {
    expect(() => parseConfig({...validEnv, OIDC_SIGNING_KEY: key})).toThrow(
      /Invalid configuration:[\s\S]*OIDC_SIGNING_KEY/
    )
  })

  it('accepts a database path', () => {
    expect(parseConfig(validEnv)).toMatchObject({
      DATABASE_PATH: '/data/alexandria.db'
    })
  })

  it('keeps the Custom Building Sets beside the database unless told otherwise', () => {
    expect(parseConfig(validEnv)).toMatchObject({
      BUILDING_SETS_PATH: '/data/building-sets'
    })
    expect(
      parseConfig({...validEnv, BUILDING_SETS_PATH: '/models'})
    ).toMatchObject({BUILDING_SETS_PATH: '/models'})
  })

  it('reads the allow list as comma-separated numeric GitHub IDs', () => {
    expect(
      parseConfig({...validEnv, ALLOWED_GITHUB_IDS: ' 1, 583231 ,42'})
    ).toMatchObject({ALLOWED_GITHUB_IDS: ['1', '583231', '42']})
  })

  it.each(['octocat', '1,,2', '', '1.5', '-3'])(
    'rejects the allow list %j',
    (allowList) => {
      expect(() =>
        parseConfig({...validEnv, ALLOWED_GITHUB_IDS: allowList})
      ).toThrow(/Invalid configuration:[\s\S]*ALLOWED_GITHUB_IDS/)
    }
  )

  it('uses GitHub as the upstream provider unless the fake is chosen', () => {
    expect(parseConfig(validEnv)).toMatchObject({AUTH_PROVIDER: 'github'})
    expect(parseConfig({...validEnv, AUTH_PROVIDER: 'fake'})).toMatchObject({
      AUTH_PROVIDER: 'fake'
    })
    expect(() => parseConfig({...validEnv, AUTH_PROVIDER: 'gitlab'})).toThrow(
      /Invalid configuration:[\s\S]*AUTH_PROVIDER/
    )
  })

  it.each(['not a url', 'ftp://alexandria.example'])(
    'rejects the public base URL %j',
    (url) => {
      expect(() => parseConfig({...validEnv, PUBLIC_BASE_URL: url})).toThrow(
        /Invalid configuration:[\s\S]*PUBLIC_BASE_URL/
      )
    }
  )

  it('drops a trailing slash from the public base URL', () => {
    expect(
      parseConfig({...validEnv, PUBLIC_BASE_URL: 'http://localhost:8080/'})
    ).toMatchObject({PUBLIC_BASE_URL: 'http://localhost:8080'})
  })

  it('requires the GitHub OAuth app credentials when logging in through GitHub', () => {
    expect(() =>
      parseConfig({
        ...validEnv,
        GITHUB_CLIENT_ID: undefined,
        GITHUB_CLIENT_SECRET: ''
      })
    ).toThrow(
      /Invalid configuration:[\s\S]*GITHUB_CLIENT_ID[\s\S]*GITHUB_CLIENT_SECRET/
    )
  })

  it('does not need GitHub credentials with the fake provider', () => {
    expect(
      parseConfig({
        ...validEnv,
        AUTH_PROVIDER: 'fake',
        GITHUB_CLIENT_ID: undefined,
        GITHUB_CLIENT_SECRET: undefined
      })
    ).toMatchObject({AUTH_PROVIDER: 'fake'})
  })
})
