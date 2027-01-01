import {getWayBack} from './get-way-back.ts'
import {expect} from '@playwright/test'
import {test} from './test.ts'
import {captureIdea} from './capture-idea.ts'
import {chooseForIdea} from './choose-for-idea.ts'
import {getMessage} from './get-message.ts'
import {TITLE_MAX_LENGTH} from '../common/src/title-max-length.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {openCapture} from './open-capture.ts'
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
  await getWayBack(page).click()
  await expect(
    page
      .getByRole('list', {name: 'Spark', exact: true})
      .getByRole('link', {name: renamed, exact: true})
  ).toBeVisible()
})

test('a person sees how much of the Title they used and is told when it is blank or too long', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)

  await form.getByLabel('Title', {exact: true}).fill('x'.repeat(50))
  await expect(
    form.getByText(`50 / ${TITLE_MAX_LENGTH.toString()}`, {
      exact: true
    })
  ).toBeVisible()

  await form.getByLabel('Title', {exact: true}).fill('   ')
  await form.getByRole('button', {name: 'Capture', exact: true}).click()
  await expect(
    form.getByText('Give the Idea a Title.', {exact: true})
  ).toBeVisible()

  await form.getByLabel('Title', {exact: true}).fill('x'.repeat(61))
  await expect(
    form.getByText(`Shorten it to ${TITLE_MAX_LENGTH.toString()} characters.`, {
      exact: true
    })
  ).toBeVisible()
})
