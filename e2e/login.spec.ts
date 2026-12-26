import {getIdeaList} from './get-idea-list.ts'
import {expect, type Page, test} from '@playwright/test'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {logInThroughFake} from './log-in.ts'
import {submitLoginForm} from './submit-login-form.ts'
import {getLogOutEntry} from './get-log-out-entry.ts'
import {openAccountMenu} from './open-account-menu.ts'

test('a person logs in, sees their Account and logs out again', async ({
  page
}) => {
  await page.goto('/')
  await expect(page).toHaveURL('/login?returnTo=%2Fideas')
  await expect(
    page.getByRole('heading', {name: 'Log in to Alexandria', exact: true})
  ).toBeVisible()

  await logInThroughFake(page, {name: 'Ada Lovelace'})

  await expect(page).toHaveURL('/ideas')
  const menu = await openAccountMenu(page)
  await expect(menu.getByText('Ada Lovelace', {exact: true})).toBeVisible()

  await getLogOutEntry(page).click()

  await expect(page).toHaveURL('/login?reason=logged-out')
  await expect(page.getByRole('status')).toHaveText('You’re logged out.')
  await page.goto('/')
  await expect(page).toHaveURL(/\/login\?/)
})

test('a logged-out person on an unknown URL logs in and lands on the start page', async ({
  page
}) => {
  await page.goto('/nope?a=1')
  await expect(page).toHaveURL('/login?returnTo=%2Fideas')

  await logInThroughFake(page)

  await expect(page).toHaveURL('/ideas')
})

test('a person whose session ended is told so and gets back to their page', async ({
  page,
  context
}) => {
  await page.goto('/problems')
  await logInThroughFake(page)
  await expect(
    page.getByRole('heading', {name: 'Problems', exact: true})
  ).toBeVisible()
  await context.clearCookies()

  await page.goto('/problems')

  await expect(page).toHaveURL('/login?returnTo=%2Fproblems&reason=expired')
  await expect(page.getByRole('status')).toHaveText(
    'You were logged out. Log in again to go back to where you were.'
  )
  await logInThroughFake(page)
  await expect(page).toHaveURL('/problems')
})

test('a login finished in another browser leads back to the login page, and trying again to the page asked for', async ({
  page,
  context
}) => {
  await page.goto('/problems')
  await page
    .getByRole('link', {name: 'Log in with GitHub', exact: true})
    .click()
  await context.clearCookies()

  await submitLoginForm(page)

  await expect(page).toHaveURL(
    '/login?reason=other-browser&returnTo=%2Fproblems'
  )
  await expect(page.getByRole('alert')).toHaveText(
    'That login was started in another browser. Log in again here.'
  )
  await page
    .getByRole('link', {name: 'Try again with GitHub', exact: true})
    .click()
  await submitLoginForm(page)
  await expect(page).toHaveURL('/problems')
})

test('a login that no longer counts leads to the login page, never to raw JSON', async ({
  page
}) => {
  await page.goto('/api/auth/callback?state=made-up')

  await expect(page).toHaveURL('/login?reason=too-late')
  await expect(
    page.getByRole('heading', {name: 'Log in to Alexandria', exact: true})
  ).toBeVisible()
  await expect(page.getByRole('alert')).toHaveText(
    'That login took longer than 10 minutes, so it no longer counts. Log in again.'
  )
})

test('the login page shows no text that its address made up', async ({
  page
}) => {
  await page.goto('/login?reason=Call%20555%20to%20log%20in')

  await expect(
    page.getByRole('link', {name: 'Log in with GitHub', exact: true})
  ).toBeVisible()
  await expect(page.getByText('Call 555 to log in', {exact: true})).toHaveCount(
    0
  )
  await expect(page.getByRole('status')).toHaveCount(0)
  await expect(page.getByRole('alert')).toHaveCount(0)
})

test('a session that runs out while the page stays open leads to the login page and back', async ({
  page,
  context
}) => {
  await logInAndOpenIdeas(page)
  await expect(getIdeaList(page)).toBeVisible()
  // Every answer to a logged-in request sets the session cookie again, so an
  // answer that arrives after the cookies were cleared would log the page
  // back in.
  await page.waitForLoadState('networkidle')
  await context.clearCookies()

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Problems', exact: true})
    .click()

  await expect(page).toHaveURL('/login?returnTo=%2Fproblems&reason=expired')
  await expect(page.getByRole('status')).toHaveText(
    'You were logged out. Log in again to go back to where you were.'
  )
  await logInThroughFake(page)
  await expect(
    page.getByRole('heading', {name: 'Problems', exact: true})
  ).toBeVisible()
})

test('an Account off the allow list sees its GitHub name and user ID, copies the ID and gets back to the login page', async ({
  page
}) => {
  await page.goto('/')

  await logInThroughFake(page, {id: '20514', name: 'Mallory'})

  await expect(page).toHaveURL('/not-allowed')
  await expect(
    page.getByRole('heading', {name: 'This account isn’t let in', exact: true})
  ).toBeVisible()
  await expect(page.getByText('fake-user-20514', {exact: true})).toBeVisible()
  await expect(page.getByText('20514', {exact: true})).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)

  await page.getByRole('button', {name: 'Copy ID', exact: true}).click()
  await expect(
    page.getByRole('button', {name: 'Copied', exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('button', {name: 'Copy ID', exact: true})
  ).toBeVisible()

  await page.getByRole('link', {name: 'Back to login', exact: true}).click()
  await expect(page).toHaveURL('/login')
})

test('the "not let in" page takes no name or ID from its address', async ({
  page
}) => {
  await page.goto('/not-allowed?login=octocat&githubId=1')

  await expect(
    page.getByText('The owner of this Alexandria hasn’t let that account in.', {
      exact: true
    })
  ).toBeVisible()
  await expect(page.getByText('octocat', {exact: true})).toHaveCount(0)
  await expect(
    page.getByRole('button', {name: 'Copy ID', exact: true})
  ).toHaveCount(0)
})

test('nothing scrolls sideways on the narrowest phone outside the app', async ({
  page
}) => {
  await page.setViewportSize({width: 320, height: 640})
  await page.goto('/')
  await logInThroughFake(page, {id: '20514'})
  await expect(page.getByText('fake-user-20514', {exact: true})).toBeVisible()
  await expectNoSidewaysScroll(page)

  await page.goto('/login?reason=too-late')
  await expect(page.getByRole('alert')).toBeVisible()
  await expectNoSidewaysScroll(page)
})

async function expectNoSidewaysScroll(page: Page): Promise<void> {
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <=
        document.documentElement.clientWidth
    )
  ).toBe(true)
}

test('the login page still alerts when the server is unavailable', async ({
  page
}) => {
  await page.route('**/api/health', (route) => route.fulfill({status: 503}))

  await page.goto('/login')

  await expect(page.getByRole('alert')).toHaveText('The server is unavailable.')
})
