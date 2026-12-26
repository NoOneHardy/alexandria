import {FIRST_STEP_MAX_LENGTH} from '@alexandria/common/first-step-max-length'
import {expect, test} from '@playwright/test'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {openNewIdea} from './open-new-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {chooseScale} from './choose-scale.ts'
import {expectBelow} from './expect-below.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {getMessage} from './get-message.ts'
import {openRow} from './open-row.ts'
import {saveFirstStep} from './save-first-step.ts'

const REWRITTEN_FIRST_STEP = 'Ask five flatmates how they take their tea'

test('a person sets the First Step of a Shaped Idea and moves it to Ready', async ({
  page
}) => {
  const run = randomSuffix()
  await logInAndCaptureExploredIdea(page, {
    title: `${KETTLE_TITLE} ${run}`,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  await chooseScale(page, 'Small')
  await page.getByRole('button', {name: 'Move to Shaped', exact: true}).click()

  await expect(
    page
      .getByRole('list', {name: 'Needed for Ready', exact: true})
      .getByRole('listitem')
  ).toHaveText([
    'A Problem is linked',
    'The Scale is set',
    'No Blocking Question is open',
    'Write the First Step'
  ])
  await page
    .getByRole('list', {name: 'Needed for Ready', exact: true})
    .getByRole('button', {name: 'Write the First Step', exact: true})
    .click()
  const row = page.getByRole('region', {name: 'First Step', exact: true})
  const firstStep = row.getByRole('textbox', {name: 'First Step', exact: true})
  await expect(firstStep).toBeFocused()

  await firstStep.fill(KETTLE_FIRST_STEP)
  await row.getByRole('button', {name: 'Save First Step', exact: true}).click()
  await expect(firstStep).toBeHidden()
  await expect(row.getByText(KETTLE_FIRST_STEP, {exact: true})).toBeVisible()
  await expect(getMessage(page, 'First Step saved')).toBeVisible()

  await page.getByRole('button', {name: 'Move to Ready', exact: true}).click()
  await expect(
    page.getByText('Current stage: Ready', {exact: true})
  ).toBeVisible()
})

test('no form for the First Step is open until it is asked for, and the closed row says what it holds', async ({
  page
}) => {
  await openNewIdea(page, randomSuffix())
  const row = page.getByRole('button', {name: 'First Step', exact: true})

  await expect(row).toHaveAttribute('aria-expanded', 'false')
  await expect(row).toHaveAccessibleDescription('Not written yet')
  await expect(
    page.getByRole('textbox', {name: 'First Step', exact: true})
  ).toHaveCount(0)

  await saveFirstStep(page, KETTLE_FIRST_STEP)
  await row.click()

  await expect(row).toHaveAccessibleDescription(KETTLE_FIRST_STEP)
})

test('a person is told a First Step is too long', async ({page}) => {
  await openNewIdea(page, randomSuffix())
  const row = await openRow(page, 'First Step')
  await row
    .getByRole('button', {name: 'Write the First Step', exact: true})
    .click()

  await row
    .getByRole('textbox', {name: 'First Step', exact: true})
    .fill('a'.repeat(FIRST_STEP_MAX_LENGTH + 1))
  await row.getByRole('button', {name: 'Save First Step', exact: true}).click()

  await expect(
    row.getByText(
      `Keep it to ${String(FIRST_STEP_MAX_LENGTH)} characters or fewer.`,
      {exact: true}
    )
  ).toBeVisible()
})

test('a person rewrites and clears the First Step, and takes the clearing back', async ({
  page
}) => {
  await openNewIdea(page, randomSuffix())
  await saveFirstStep(page, KETTLE_FIRST_STEP)
  const row = page.getByRole('region', {name: 'First Step', exact: true})

  await row
    .getByRole('button', {name: 'Rewrite the First Step', exact: true})
    .click()
  const firstStep = row.getByRole('textbox', {name: 'First Step', exact: true})
  await expect(firstStep).toHaveValue(KETTLE_FIRST_STEP)
  await firstStep.fill(REWRITTEN_FIRST_STEP)
  await row.getByRole('button', {name: 'Save First Step', exact: true}).click()
  await expect(row.getByText(REWRITTEN_FIRST_STEP, {exact: true})).toBeVisible()

  await row.getByRole('button', {name: 'Clear First Step', exact: true}).click()

  const write = row.getByRole('button', {
    name: 'Write the First Step',
    exact: true
  })
  await expect(write).toBeFocused()
  await expect(row.getByText(REWRITTEN_FIRST_STEP, {exact: true})).toBeHidden()

  await getMessage(page, 'First Step cleared')
    .getByRole('button', {name: 'Undo', exact: true})
    .click()

  await expect(row.getByText(REWRITTEN_FIRST_STEP, {exact: true})).toBeVisible()
})

test('a First Step that could not be saved stays in its form, which says why', async ({
  page
}) => {
  await openNewIdea(page, randomSuffix())
  await page.route('**/api/ideas/*/first-step', (route) =>
    route.fulfill({status: 500})
  )
  const row = await openRow(page, 'First Step')
  await row
    .getByRole('button', {name: 'Write the First Step', exact: true})
    .click()
  const firstStep = row.getByRole('textbox', {name: 'First Step', exact: true})
  // Long enough for its count to show.
  const written = 'Ask a tea drinker. '.repeat(15).trim()
  await firstStep.fill(written)

  await row.getByRole('button', {name: 'Save First Step', exact: true}).click()

  const notSaved = row.getByText(
    'The change was not saved. What you wrote is still here.',
    {exact: true}
  )
  await expect(notSaved).toBeVisible()
  await expect(firstStep).toHaveValue(written)

  await page.setViewportSize({width: 320, height: 700})
  await expectBelow(
    notSaved,
    row.getByText('The one concrete action that starts the work.', {
      exact: true
    })
  )
  await expectBelow(
    notSaved,
    row.getByText(`${String(written.length)} / 300`, {exact: true})
  )
  await expectNoSidewaysScroll(page)
})

test('the First Step keeps the width of its row on a narrow phone, with its buttons below it', async ({
  page
}) => {
  await page.setViewportSize({width: 320, height: 700})
  await openNewIdea(page, randomSuffix())
  await saveFirstStep(page, KETTLE_FIRST_STEP)
  const row = page.getByRole('region', {name: 'First Step', exact: true})

  await expectBelow(
    row.getByRole('button', {name: 'Clear First Step', exact: true}),
    row.getByText(KETTLE_FIRST_STEP, {exact: true})
  )
  await expectNoSidewaysScroll(page)
})

test('clearing the First Step says that it is being saved while that takes long', async ({
  page
}) => {
  await openNewIdea(page, randomSuffix())
  await saveFirstStep(page, KETTLE_FIRST_STEP)
  let releaseSave = (): void => undefined
  const saveHeld = new Promise<void>((resolve) => {
    releaseSave = resolve
  })
  await page.route('**/api/ideas/*/first-step*', async (route) => {
    await saveHeld
    await route.continue()
  })

  await page
    .getByRole('button', {name: 'Clear First Step', exact: true})
    .click()

  await expect(getMessage(page, 'Saving …')).toBeVisible()
  releaseSave()
  await expect(getMessage(page, 'First Step cleared')).toBeVisible()
})

test('a First Step that is not saved yet stays when the Scale is set', async ({
  page
}) => {
  await openNewIdea(page, randomSuffix())
  const row = await openRow(page, 'First Step')
  await row
    .getByRole('button', {name: 'Write the First Step', exact: true})
    .click()
  const firstStep = row.getByRole('textbox', {name: 'First Step', exact: true})
  await firstStep.fill(KETTLE_FIRST_STEP)

  await chooseScale(page, 'Small')

  await expect(firstStep).toHaveValue(KETTLE_FIRST_STEP)
})
