import {expect, type APIRequestContext} from '@playwright/test'
import type {createAuthorizationRequest} from './create-authorization-request.ts'

/** Exchanges the code in the Agent's callback address, as the Agent does. */
export async function fetchAccessToken(
  request: APIRequestContext,
  {
    clientId,
    redirectUri,
    codeVerifier
  }: Awaited<ReturnType<typeof createAuthorizationRequest>>,
  callback: URL
): Promise<string> {
  const response = await request.post('/oauth/token', {
    form: {
      grant_type: 'authorization_code',
      code: callback.searchParams.get('code') ?? '',
      redirect_uri: redirectUri,
      code_verifier: codeVerifier,
      client_id: clientId
    }
  })
  expect(response.status()).toBe(200)
  const {access_token} = (await response.json()) as {access_token: string}
  return access_token
}
