import {FIRST_STEP_MAX_LENGTH} from '@alexandria/common/first-step-max-length'
import {expect, test} from '@playwright/test'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {openNewIdea} from './open-new-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'

test('a person sets the First Step of a Shaped Idea and moves it to Ready', async ({
  page
}) => {
  const run = randomSuffix()
  await logInAndCaptureExploredIdea(page, {
    title: `${KETTLE_TITLE} ${run}`,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  await page.getByRole('combobox', {name: 'Scale', exact: true}).click()
  await page.getByRole('option', {name: 'Small', exact: true}).click()
  await page.getByRole('button', {name: 'Set Scale', exact: true}).click()
  await expect(page.getByText('Scale: Small', {exact: true})).toBeVisible()
  await page.getByRole('button', {name: 'Move to Shaped', exact: true}).click()

  await expect(
    page
      .getByRole('list', {name: 'Still missing for Ready:', exact: true})
      .getByRole('listitem')
  ).toHaveText(['A First Step'])
  await expect(
    page.getByText('No First Step is set yet.', {exact: true})
  ).toBeVisible()

  const firstStep = page.getByRole('textbox', {name: 'First Step', exact: true})
  await firstStep.fill(KETTLE_FIRST_STEP)
  await page.getByRole('button', {name: 'Save First Step', exact: true}).click()
  await expect(
    page.getByText('No First Step is set yet.', {exact: true})
  ).toBeHidden()
  await expect(firstStep).toHaveValue(KETTLE_FIRST_STEP)

  await page.getByRole('button', {name: 'Move to Ready', exact: true}).click()
  await expect(
    page.getByText('Current stage: Ready', {exact: true})
  ).toBeVisible()
})

test('a person is told a First Step is too long', async ({page}) => {
  const run = randomSuffix()
  await logInAndCaptureExploredIdea(page, {
    title: `${KETTLE_TITLE} ${run}`,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })

  await page
    .getByRole('textbox', {name: 'First Step', exact: true})
    .fill('a'.repeat(FIRST_STEP_MAX_LENGTH + 1))
  await page.getByRole('button', {name: 'Save First Step', exact: true}).click()

  await expect(
    page.getByText(
      `Keep it to ${String(FIRST_STEP_MAX_LENGTH)} characters or fewer.`,
      {exact: true}
    )
  ).toBeVisible()
})

test('a person clears the First Step with the cross in its field', async ({
  page
}) => {
  const run = randomSuffix()
  await logInAndCaptureExploredIdea(page, {
    title: `${KETTLE_TITLE} ${run}`,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  const firstStep = page.getByRole('textbox', {name: 'First Step', exact: true})
  await firstStep.fill(KETTLE_FIRST_STEP)
  await page.getByRole('button', {name: 'Save First Step', exact: true}).click()
  await expect(
    page.getByText('No First Step is set yet.', {exact: true})
  ).toBeHidden()

  await page
    .getByRole('button', {name: 'Clear First Step', exact: true})
    .click()

  await expect(
    page.getByText('No First Step is set yet.', {exact: true})
  ).toBeVisible()
  await expect(firstStep).toHaveValue('')
  await expect(firstStep).toBeFocused()
  await expect(
    page.getByRole('button', {name: 'Clear First Step', exact: true})
  ).toBeHidden()
})

test('a First Step that could not be saved stays in its field', async ({
  page
}) => {
  await openNewIdea(page, randomSuffix())
  await page.route('**/api/ideas/*/first-step', (route) =>
    route.fulfill({status: 500})
  )
  const firstStep = page.getByRole('textbox', {name: 'First Step', exact: true})
  await firstStep.fill(KETTLE_FIRST_STEP)

  await page.getByRole('button', {name: 'Save First Step', exact: true}).click()

  await expect(
    page.getByText('The change was not saved. Try again.', {exact: true})
  ).toBeVisible()
  await expect(firstStep).toHaveValue(KETTLE_FIRST_STEP)
})

test('a First Step that is not saved yet stays when the Scale is set', async ({
  page
}) => {
  await openNewIdea(page, randomSuffix())
  const firstStep = page.getByRole('textbox', {name: 'First Step', exact: true})
  await firstStep.fill(KETTLE_FIRST_STEP)

  await page.getByRole('combobox', {name: 'Scale', exact: true}).click()
  await page.getByRole('option', {name: 'Small', exact: true}).click()
  await page.getByRole('button', {name: 'Set Scale', exact: true}).click()

  await expect(page.getByText('Scale: Small', {exact: true})).toBeVisible()
  await expect(firstStep).toHaveValue(KETTLE_FIRST_STEP)
})
