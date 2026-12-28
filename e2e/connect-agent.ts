import type {Page} from '@playwright/test'
import type {ConnectRedirect} from '../common/src/connect-redirect-schema.ts'
import {createAuthorizationRequest} from './create-authorization-request.ts'
import {fetchAccessToken} from './fetch-access-token.ts'
import {sendToApi} from './send-to-api.ts'

// Connects an Agent as the logged-in Account and returns its access token. The
// page stays where it is.
export async function connectAgent(page: Page): Promise<string> {
  const authorization = await createAuthorizationRequest(page.request)
  const login = await page.request.get(authorization.url)
  const consent = await page.request.get(
    await answerConnectStep(page, login.url(), 'login')
  )
  const resumed = await page.request.get(
    await answerConnectStep(page, consent.url(), 'consent', {
      decision: 'allow'
    }),
    {maxRedirects: 0}
  )
  return fetchAccessToken(
    page.request,
    authorization,
    new URL(resumed.headers()['location'] ?? '')
  )
}

// Answers with the address the Connect Request goes on at.
async function answerConnectStep(
  page: Page,
  connectPage: string,
  step: 'login' | 'consent',
  answer: Record<string, unknown> = {}
): Promise<string> {
  const {redirectTo} = await sendToApi<ConnectRedirect>(
    page,
    'POST',
    `${new URL(connectPage).pathname}/api/${step}`,
    answer
  )
  return redirectTo
}
