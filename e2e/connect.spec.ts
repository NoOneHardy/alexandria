import {expect, test} from '@playwright/test'
import {answerConnectRequest} from './answer-connect-request.ts'
import {e2eOrigin} from './e2e-origin.ts'
import {createAuthorizationRequest} from './create-authorization-request.ts'
import {submitLoginForm} from './submit-login-form.ts'

test('a person logs in and allows an Agent to connect', async ({
  page,
  request
}) => {
  await page.goto((await createAuthorizationRequest(request)).url)

  await submitLoginForm(page)

  await expect(
    page.getByRole('heading', {name: 'Connect E2E Agent?', exact: true})
  ).toBeVisible()
  await expect(
    page.getByText(new URL(e2eOrigin).host, {exact: true})
  ).toBeVisible()
  const callback = await answerConnectRequest(page, 'Allow')

  expect(callback.search).toMatch(/^\?code=[^&]+&state=e2e/)
})

test('a person denies an Agent and it gets an error', async ({
  page,
  request
}) => {
  await page.goto((await createAuthorizationRequest(request)).url)
  await submitLoginForm(page)

  const callback = await answerConnectRequest(page, 'Deny')

  expect(callback.searchParams.get('error')).toBe('access_denied')
})
