import {showIdeaGroup} from './show-idea-group.ts'
import {expect, type Locator} from '@playwright/test'
import {test} from './test.ts'
import {openRow} from './open-row.ts'
import {captureIdea} from './capture-idea.ts'
import {getAccountButton} from './get-account-button.ts'
import {getIdeaGroupMenu} from './get-idea-group-menu.ts'
import {KETTLE_ASSUMPTION} from './kettle-assumption.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureRichIdea} from './log-in-and-capture-rich-idea.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'

const PHONE = {width: 390, height: 780}

// Two presses in one task: with a pause between them the menu could render.
async function expectFocusKeptByDoublePress(button: Locator): Promise<void> {
  await button.evaluate((element: HTMLElement) => {
    element.focus()
    element.click()
    element.click()
  })
  await expect(button.page().getByRole('menu')).toHaveCount(0)
  await expect(button).toBeFocused()
}

test('a menu closed before it has rendered leaves the focus where it belongs', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${SECOND_KETTLE_STATEMENT} ${run}`)
  await page.goto('/ideas')
  await showIdeaGroup(page, 'Spark')
  await page.getByRole('link', {name: title, exact: true}).press('Enter')
  const more = page.getByRole('button', {
    name: 'More for this Idea',
    exact: true
  })
  const menu = page.getByRole('menu')

  await expectFocusKeptByDoublePress(more)

  // Escape follows at once too: later, the dialog has the focus and gives it
  // back by itself.
  const wasDialogOpen = await more.evaluate((button: HTMLElement) => {
    button.focus()
    button.click()
    document
      .querySelector<HTMLElement>('[role="menuitem"].alx-menu-entry-delete')
      ?.click()
    const isOpen = document.querySelector('.cdk-dialog-container') !== null
    document.body.dispatchEvent(
      // eslint-disable-next-line @typescript-eslint/no-deprecated -- the CDK reads the key from it
      new KeyboardEvent('keydown', {key: 'Escape', keyCode: 27, bubbles: true})
    )
    return isOpen
  })
  expect(wasDialogOpen).toBe(true)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(menu).toHaveCount(0)
  await expect(more).toBeFocused()

  await more.evaluate((button: HTMLElement) => {
    button.focus()
    button.click()
    document.querySelector<HTMLElement>('[role="menuitem"]')?.click()
  })
  await expect(menu).toHaveCount(0)
  await expect(
    page.getByRole('textbox', {name: 'Title', exact: true})
  ).toBeFocused()
})

test('every menu keeps the focus on its button when it closes before it has rendered', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  await logInAndCaptureRichIdea(page, {title, idea: KETTLE_STATEMENT, problem})
  for (const row of ['Problems', 'Questions', 'Assumptions', 'First Step']) {
    await openRow(page, row)
  }
  for (const name of [
    `More for “${KETTLE_QUESTION}”`,
    `More for “${KETTLE_ASSUMPTION}”`,
    `More for ${problem}`,
    'More for the First Step',
    'Move back or shelve',
    'Capture an Idea or add a Problem',
    'Account'
  ]) {
    await expectFocusKeptByDoublePress(
      page.getByRole('button', {name, exact: true})
    )
  }

  await page.goto('/problems')
  await page.getByRole('link', {name: problem, exact: true}).click()
  await expectFocusKeptByDoublePress(
    page.getByRole('button', {name: 'More for this Problem', exact: true})
  )

  await page.setViewportSize(PHONE)
  await page.goto('/ideas')
  await expectFocusKeptByDoublePress(getIdeaGroupMenu(page))
  await expectFocusKeptByDoublePress(getAccountButton(page))
})

test('Tab in an open menu closes it and moves on to the next control', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${SECOND_KETTLE_STATEMENT} ${run}`)
  await page.goto('/ideas')
  await showIdeaGroup(page, 'Spark')
  await page.getByRole('link', {name: title, exact: true}).press('Enter')
  await page
    .getByRole('button', {name: 'More for this Idea', exact: true})
    .press('Enter')
  await expect(
    page.getByRole('menuitem', {name: 'Rename', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(
    page.getByRole('button', {name: 'Link a Problem', exact: true}).first()
  ).toBeFocused()
})
