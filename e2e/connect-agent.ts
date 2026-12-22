import {expect, type Page} from '@playwright/test'
import {answerConnectRequest} from './answer-connect-request.ts'
import {createAuthorizationRequest} from './create-authorization-request.ts'

// Returns the access token and leaves the page on the app's start page.
export async function connectAgent(page: Page): Promise<string> {
  const {url, clientId, redirectUri, codeVerifier} =
    await createAuthorizationRequest(page.request)
  await page.goto(url)
  const callback = await answerConnectRequest(page, 'Allow')
  const response = await page.request.post('/oauth/token', {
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
