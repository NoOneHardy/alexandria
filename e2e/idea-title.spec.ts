import {expect, test} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {chooseForIdea} from './choose-for-idea.ts'
import {getMessage} from './get-message.ts'
import {TITLE_MAX_LENGTH} from '../common/src/title-max-length.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'

test('a person sees the Title as the heading of an Idea, with its Core Statement underneath', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const idea = `${KETTLE_STATEMENT} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, idea)

  await page.getByRole('link', {name: title, exact: true}).click()

  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()
  await expect(page.getByText(idea, {exact: true})).toBeVisible()
})

test('a person renames an Idea in its detail view', async ({page}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const renamed = `Remembering kettle ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  await page.getByRole('link', {name: title, exact: true}).click()

  const titleField = page.getByRole('textbox', {name: 'Title', exact: true})
  await expect(titleField).toHaveCount(0)
  await chooseForIdea(page, 'Rename')
  await expect(titleField).toBeFocused()
  await expect(titleField).toHaveValue(title)
  await titleField.fill(renamed)
  await page.getByRole('button', {name: 'Rename', exact: true}).click()

  await expect(
    page.getByRole('heading', {level: 1, name: renamed, exact: true})
  ).toBeVisible()
  await expect(titleField).toHaveCount(0)
  await getMessage(page, 'Title changed')
    .getByRole('button', {name: 'Undo', exact: true})
    .click()
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()
  await chooseForIdea(page, 'Rename')
  await titleField.fill(renamed)
  await titleField.press('Enter')
  await expect(
    page.getByRole('heading', {level: 1, name: renamed, exact: true})
  ).toBeVisible()
  await page.getByRole('link', {name: 'All Ideas', exact: true}).click()
  await expect(
    page
      .getByRole('list', {name: 'Spark', exact: true})
      .getByRole('link', {name: renamed, exact: true})
  ).toBeVisible()
})

test('a person is told when another Idea already has the Title', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)

  await page.getByLabel('Title', {exact: true}).fill(title.toUpperCase())
  await page
    .getByLabel('Core Statement', {exact: true})
    .fill(`A second kettle ${run}`)
  await page.getByRole('radio', {name: 'Other', exact: true}).check()
  await page.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(
    page.getByText('Another Idea already has this Title.', {exact: true})
  ).toBeVisible()
  await expect(page.getByLabel('Title', {exact: true})).toHaveValue(
    title.toUpperCase()
  )
})

test('a person sees how much of the Title they used and is told when it is blank or too long', async ({
  page
}) => {
  await logInAndOpenIdeas(page)

  await page.getByLabel('Title', {exact: true}).fill(KETTLE_TITLE)
  await expect(
    page.getByText(
      `${String(KETTLE_TITLE.length)} / ${TITLE_MAX_LENGTH.toString()}`,
      {
        exact: true
      }
    )
  ).toBeVisible()

  await page.getByLabel('Title', {exact: true}).fill('   ')
  await page.getByRole('button', {name: 'Capture', exact: true}).click()
  await expect(
    page.getByText('Name the Idea in a few words.', {exact: true})
  ).toBeVisible()

  await page.getByLabel('Title', {exact: true}).fill('x'.repeat(61))
  await expect(
    page.getByText(
      `Keep it to ${TITLE_MAX_LENGTH.toString()} characters or fewer.`,
      {
        exact: true
      }
    )
  ).toBeVisible()
})
