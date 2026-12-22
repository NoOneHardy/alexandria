import {expect, test} from '@playwright/test'
import {answerConnectRequest} from './answer-connect-request.ts'
import {e2eOrigin} from './e2e-origin.ts'
import {createAuthorizationRequest} from './create-authorization-request.ts'

test('a person logs in and allows an Agent to connect', async ({
  page,
  request
}) => {
  await page.goto((await createAuthorizationRequest(request)).url)

  await page.getByLabel('GitHub user ID', {exact: true}).fill('1')
  await page.getByLabel('Display name', {exact: true}).fill('Ada Lovelace')
  await page.getByRole('button', {name: 'Log in', exact: true}).click()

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
  await page.getByLabel('GitHub user ID', {exact: true}).fill('1')
  await page.getByLabel('Display name', {exact: true}).fill('Ada Lovelace')
  await page.getByRole('button', {name: 'Log in', exact: true}).click()

  const callback = await answerConnectRequest(page, 'Deny')

  expect(callback.searchParams.get('error')).toBe('access_denied')
})
