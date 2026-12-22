import {expect, test} from '@playwright/test'
import {logInThroughFake} from './log-in.ts'

test('a person logs in, sees their Account and logs out again', async ({
  page
}) => {
  await page.goto('/')
  await expect(page).toHaveURL('/login?returnTo=%2Fvillage')
  await expect(
    page.getByRole('heading', {name: 'Log in to Alexandria', exact: true})
  ).toBeVisible()

  await logInThroughFake(page, {name: 'Ada Lovelace'})

  await expect(page).toHaveURL('/village')
  await expect(page.getByText('Ada Lovelace', {exact: true})).toBeVisible()

  await page.getByRole('button', {name: 'Log out', exact: true}).click()

  await expect(page).toHaveURL('/login')
  await page.goto('/')
  await expect(page).toHaveURL(/\/login\?/)
})

test('a logged-out person on an unknown URL logs in and lands on the start page', async ({
  page
}) => {
  await page.goto('/nope?a=1')
  await expect(page).toHaveURL('/login?returnTo=%2Fvillage')

  await logInThroughFake(page)

  await expect(page).toHaveURL('/village')
})

test('an Account off the allow list lands on the "not allowed" page', async ({
  page
}) => {
  await page.goto('/')

  await logInThroughFake(page, {id: '2', name: 'Mallory'})

  await expect(page).toHaveURL('/not-allowed')
  await expect(
    page.getByRole('heading', {name: 'Not allowed', exact: true})
  ).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('the login page still alerts when the server is unavailable', async ({
  page
}) => {
  await page.route('**/api/health', (route) => route.fulfill({status: 503}))

  await page.goto('/login')

  await expect(page.getByRole('alert')).toHaveText('The server is unavailable.')
})
