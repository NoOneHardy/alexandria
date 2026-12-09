import {createHash, randomBytes} from 'node:crypto'
import {expect, test, type APIRequestContext} from '@playwright/test'

const REDIRECT_URI = 'http://localhost:8080/e2e-agent-callback'

async function createAuthorizationUrl(
  request: APIRequestContext
): Promise<string> {
  const registration = await request.post('/oauth/register', {
    data: {
      client_name: 'E2E Agent',
      redirect_uris: [REDIRECT_URI],
      token_endpoint_auth_method: 'none'
    }
  })
  expect(registration.status()).toBe(201)
  const {client_id} = (await registration.json()) as {client_id: string}
  const query = new URLSearchParams({
    client_id,
    response_type: 'code',
    redirect_uri: REDIRECT_URI,
    scope: 'mcp',
    state: 'e2e',
    code_challenge: createHash('sha256')
      .update(randomBytes(32).toString('base64url'))
      .digest('base64url'),
    code_challenge_method: 'S256',
    resource: 'http://localhost:8080/mcp'
  })
  return `/oauth/authorize?${query.toString()}`
}

test('a person logs in and allows an Agent to connect', async ({
  page,
  request
}) => {
  await page.goto(await createAuthorizationUrl(request))

  await page.getByLabel('GitHub user ID', {exact: true}).fill('1')
  await page.getByLabel('Display name', {exact: true}).fill('Ada Lovelace')
  await page.getByRole('button', {name: 'Log in', exact: true}).click()

  await expect(
    page.getByRole('heading', {name: 'Connect E2E Agent?', exact: true})
  ).toBeVisible()
  await expect(page.getByText('localhost:8080', {exact: true})).toBeVisible()
  await page.getByRole('button', {name: 'Allow', exact: true}).click()

  await page.waitForURL(/\/e2e-agent-callback\?code=[^&]+&state=e2e/)
})

test('a person denies an Agent and it gets an error', async ({
  page,
  request
}) => {
  await page.goto(await createAuthorizationUrl(request))
  await page.getByLabel('GitHub user ID', {exact: true}).fill('1')
  await page.getByRole('button', {name: 'Log in', exact: true}).click()

  await page.getByRole('button', {name: 'Deny', exact: true}).click()

  await page.waitForURL(/\/e2e-agent-callback\?error=access_denied/)
})
