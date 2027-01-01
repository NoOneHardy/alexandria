import {getIdeaList} from './get-idea-list.ts'
import {getWayBack} from './get-way-back.ts'
import {getIdeaGroup} from './get-idea-group.ts'
import {openRow} from './open-row.ts'
import {expect, type Page} from '@playwright/test'
import {test} from './test.ts'
import {captureIdea} from './capture-idea.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {getAccountButton} from './get-account-button.ts'
import {getLogOutEntry} from './get-log-out-entry.ts'

const getPageHeading = (page: Page, name: string) =>
  page.getByRole('main').getByRole('heading', {level: 1, name, exact: true})

// The Title of the Idea the page leads with, or that nothing needs anyone.
const getStartPageHeading = (page: Page) =>
  page.getByRole('main').getByRole('heading', {level: 1})

test('the focus moves to the heading of each page a person opens from inside a page', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem
  })

  await getWayBack(page).press('Enter')
  await expect(getStartPageHeading(page)).toBeFocused()

  await getIdeaGroup(page, 'Explored').press('Enter')
  await page.getByRole('link', {name: title, exact: true}).press('Enter')
  await expect(getPageHeading(page, title)).toBeFocused()

  await openRow(page, 'Problems')
  await page.getByRole('link', {name: problem, exact: true}).press('Enter')
  await expect(getPageHeading(page, problem)).toBeFocused()

  await page.getByRole('link', {name: title, exact: true}).press('Enter')
  await expect(getPageHeading(page, title)).toBeFocused()

  await page
    .getByRole('link', {name: `Back to the Problem: ${problem}`, exact: true})
    .press('Enter')
  await expect(getPageHeading(page, problem)).toBeFocused()

  await page.getByRole('link', {name: title, exact: true}).press('Enter')
  await expect(getPageHeading(page, title)).toBeFocused()

  await page
    .getByRole('button', {name: 'More for this Idea', exact: true})
    .press('Enter')
  await page
    .getByRole('menuitem', {name: 'Delete …', exact: true})
    .press('Enter')
  const confirmation = page.getByRole('dialog', {
    name: `Delete “${title}”?`,
    exact: true
  })
  // The dialog opens on the safe choice, and only then takes a key.
  await expect(
    confirmation.getByRole('button', {name: 'Keep it', exact: true})
  ).toBeFocused()
  await confirmation
    .getByRole('button', {name: 'Delete for good', exact: true})
    .press('Enter')
  await expect(getStartPageHeading(page)).toBeFocused()
})

test('the focus moves to the error when the opened page cannot be loaded', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${SECOND_KETTLE_STATEMENT} ${run}`)
  await page.route('**/api/ideas/*', (route) => route.abort())

  await page.getByRole('link', {name: title, exact: true}).press('Enter')

  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'This Idea could not be loaded',
      exact: true
    })
  ).toBeFocused()
})

test('a person who tabs on while a page loads keeps the focus', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${SECOND_KETTLE_STATEMENT} ${run}`)
  const answerAllowed = Promise.withResolvers<undefined>()
  await page.route('**/api/ideas/*', async (route) => {
    await answerAllowed.promise
    await route.continue()
  })

  await page.getByRole('link', {name: title, exact: true}).press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await page.keyboard.press('Tab')
  const backLink = getWayBack(page)
  await expect(backLink).toBeFocused()
  answerAllowed.resolve(undefined)

  await expect(getPageHeading(page, title)).toBeVisible()
  await expect(backLink).toBeFocused()
})

test('Back leaves the focus alone, so that the browser can return to the old scroll position', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${SECOND_KETTLE_STATEMENT} ${run}`)
  const ideaLink = page.getByRole('link', {name: title, exact: true})
  await ideaLink.press('Enter')
  await expect(getPageHeading(page, title)).toBeFocused()

  await page.goBack()

  await expect(ideaLink).toBeVisible()
  await expect(page.locator('body')).toBeFocused()
})

test('the focus moves to the heading of the login page after logging out', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  await getAccountButton(page).press('Enter')
  await getLogOutEntry(page).press('Enter')
  await expect(getPageHeading(page, 'Log in to Alexandria')).toBeFocused()
})

test('the first page load and the main navigation leave the focus where it is', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  await expect(getIdeaList(page)).toBeVisible()
  await expect(page.locator('body')).toBeFocused()

  const problemsLink = page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Problems', exact: true})
  await problemsLink.press('Enter')
  await expect(getPageHeading(page, 'Problems')).toBeVisible()
  await expect(problemsLink).toBeFocused()
})
