import {captureIdea} from './capture-idea.ts'
import {getIdeaList} from './get-idea-list.ts'
import {expect, type Locator, type Page} from '@playwright/test'
import {test} from './test.ts'
import {fillCaptureForm} from './fill-capture-form.ts'
import {getMessage} from './get-message.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {openCapture} from './open-capture.ts'
import {openHistory} from './open-history.ts'
import {openNewIdea} from './open-new-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {startDeletingShownIdea} from './start-deleting-shown-idea.ts'

// Only the first and the last control show whether Tab can leave.
async function expectTabToStayInside(
  page: Page,
  {first, last}: {first: Locator; last: Locator}
): Promise<void> {
  await first.focus()
  await page.keyboard.press('Shift+Tab')
  await expect(last).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(first).toBeFocused()
}

// Back then leads to the list, without loading the app again.
async function openNewIdeaFromList(page: Page): Promise<void> {
  const title = `${KETTLE_TITLE} ${randomSuffix()}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, KETTLE_STATEMENT)
  await page.getByRole('link', {name: title, exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()
}

test('a confirmation starts on the button that changes nothing, keeps the focus and gives it back', async ({
  page
}) => {
  await openNewIdeaFromList(page)
  const more = page.getByRole('button', {
    name: 'More for this Idea',
    exact: true
  })
  const confirmation = await startDeletingShownIdea(page)
  const keep = confirmation.getByRole('button', {name: 'Keep it', exact: true})

  await expect(keep).toBeFocused()
  await expectTabToStayInside(page, {
    first: keep,
    last: confirmation.getByRole('button', {
      name: 'Delete for good',
      exact: true
    })
  })
  await page.keyboard.press('Escape')
  await expect(confirmation).toBeHidden()
  await expect(more).toBeFocused()

  await startDeletingShownIdea(page)
  await keep.press('Enter')
  await expect(confirmation).toBeHidden()
  await expect(more).toBeFocused()

  await startDeletingShownIdea(page)
  await expect(confirmation).toBeVisible()
  await page.goBack()
  await expect(confirmation).toBeHidden()
  await expect(getIdeaList(page)).toBeVisible()
})

test('the History keeps the focus, and Back closes it with its page', async ({
  page
}) => {
  await openNewIdeaFromList(page)
  const title = page.getByRole('heading', {level: 1})
  await expect(title).toBeVisible()
  const history = await openHistory(page)
  const close = history.getByRole('button', {
    name: 'Close History',
    exact: true
  })
  await expect(close).toBeFocused()

  await history.getByRole('listitem').last().locator('summary').focus()
  await page.keyboard.press('Tab')
  await expect(close).toBeFocused()
  await page.keyboard.press('Shift+Tab')
  await expect(history.locator(':focus')).toHaveCount(1)
  await page.goBack()

  await expect(history).toBeHidden()
  await expect(getIdeaList(page)).toBeVisible()
})

test('a sheet keeps the focus and gives it back to "Capture"', async ({
  page
}) => {
  await openNewIdea(page, randomSuffix())
  const form = await openCapture(page)

  await expectTabToStayInside(page, {
    first: form.getByLabel('Title', {exact: true}),
    last: form.getByRole('button', {name: 'Capture', exact: true})
  })
  await page.keyboard.press('Escape')

  await expect(form).toBeHidden()
  await expect(
    page.getByRole('banner').getByRole('button', {name: 'Capture', exact: true})
  ).toBeFocused()
})

test('a sheet opened from a message, which is gone by then, gives the focus to "Capture"', async ({
  page
}) => {
  const title = `Violin stand ${randomSuffix()}`
  await logInAndOpenIdeas(page)
  const form = await openCapture(page)
  await fillCaptureForm(form, {title, coreStatement: 'It folds into its case'})
  await form.getByRole('button', {name: 'Capture', exact: true}).click()
  await getMessage(page, `“${title}” is captured as a Spark`)
    .getByRole('button', {name: 'Capture another', exact: true})
    .click()
  await expect(form.getByLabel('Title', {exact: true})).toBeFocused()

  await page.keyboard.press('Escape')

  await expect(form).toBeHidden()
  await expect(
    page.getByRole('banner').getByRole('button', {name: 'Capture', exact: true})
  ).toBeFocused()
})
