import {errors} from 'oidc-provider'
import {describe, expect, it} from 'vitest'
import {openDatabase} from '../../db/open-database.ts'
import {createOidcAdapter} from './create-oidc-adapter.ts'

describe('consuming a refresh token another request already consumed', () => {
  it('revokes the grant and refuses with invalid_grant', async () => {
    const db = openDatabase(':memory:')
    const grants = createOidcAdapter(db, 'Grant')
    const accessTokens = createOidcAdapter(db, 'AccessToken')
    const refreshTokens = createOidcAdapter(db, 'RefreshToken')
    await grants.upsert('grant-1', {accountId: 'account-1'}, 3600)
    await accessTokens.upsert('access-1', {grantId: 'grant-1'}, 3600)
    await refreshTokens.upsert('refresh-1', {grantId: 'grant-1'}, 3600)
    await refreshTokens.consume('refresh-1')

    await expect(refreshTokens.consume('refresh-1')).rejects.toBeInstanceOf(
      errors.InvalidGrant
    )

    expect(await grants.find('grant-1')).toBeUndefined()
    expect(await accessTokens.find('access-1')).toBeUndefined()
    expect(await refreshTokens.find('refresh-1')).toBeUndefined()
  })
})
