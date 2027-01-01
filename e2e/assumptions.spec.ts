import {getIdeaList} from './get-idea-list.ts'
import {getWayBack} from './get-way-back.ts'
import {expect} from '@playwright/test'
import {test} from './test.ts'
import {addAssumption} from './add-assumption.ts'
import {askQuestion} from './ask-question.ts'
import {captureIdea} from './capture-idea.ts'
import {chooseForEntry} from './choose-for-entry.ts'
import {getMessage} from './get-message.ts'
import {markAssumption} from './mark-assumption.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_REFUTING_NOTE} from './kettle-refuting-note.ts'
import {KETTLE_TITLE} from './kettle-title.ts'

const DETAIL_WARNING = 'An Assumption is Refuted'

test('a person adds an Assumption, refutes it with a note, sees the warning, rewords and confirms it', async ({
  page
}) => {
  const run = randomSuffix()
  const idea = `${KETTLE_STATEMENT} ${run}`
  const title = `${KETTLE_TITLE} ${run}`
  const assumption = `People tell the kettle how they take tea ${run}`
  const reworded = `The kettle can learn how each person takes tea ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, idea)
  await page.getByRole('link', {name: title, exact: true}).click()
  const assumptions = page.getByRole('list', {
    name: 'Assumptions',
    exact: true
  })

  await addAssumption(page, assumption)
  await expect(
    assumptions.getByText('State: Untested', {exact: true})
  ).toBeVisible()
  await expect(getMessage(page, 'Assumption added')).toBeVisible()
  await expect(
    page.getByRole('heading', {name: DETAIL_WARNING, exact: true})
  ).toBeHidden()

  await markAssumption(page, assumption, 'Refuted', KETTLE_REFUTING_NOTE)
  await expect(
    assumptions.getByText(KETTLE_REFUTING_NOTE, {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('button', {name: `More for “${assumption}”`, exact: true})
  ).toBeFocused()
  await expect(
    page.getByRole('heading', {name: DETAIL_WARNING, exact: true})
  ).toBeVisible()

  await getWayBack(page).click()
  await getIdeaList(page).getByRole('link', {name: title, exact: true}).click()

  const row = page.getByRole('button', {name: 'Assumptions', exact: true})
  await expect(row).toHaveAttribute('aria-expanded', 'false')
  await expect(row).toHaveAccessibleDescription('1 Refuted')
  await row.click()
  await chooseForEntry(page, assumption, 'Reword')
  await page.getByLabel('Reword the Assumption', {exact: true}).fill(reworded)
  await page.getByRole('button', {name: 'Save Assumption', exact: true}).click()
  await expect(assumptions.getByText(reworded, {exact: true})).toBeVisible()
  await expect(
    assumptions.getByText('State: Refuted', {exact: true})
  ).toBeVisible()

  await markAssumption(page, reworded, 'Confirmed')
  await expect(
    assumptions.getByText(KETTLE_REFUTING_NOTE, {exact: true})
  ).toBeHidden()
  await expect(
    page.getByRole('heading', {name: DETAIL_WARNING, exact: true})
  ).toBeHidden()

  await getMessage(page, 'Assumption is Confirmed')
    .getByRole('button', {name: 'Undo', exact: true})
    .click()
  await expect(
    assumptions.getByText('State: Refuted', {exact: true})
  ).toBeVisible()
  await expect(
    assumptions.getByText(KETTLE_REFUTING_NOTE, {exact: true})
  ).toBeVisible()
})

test('the warning about a Refuted Assumption leads to its state and to the Core Statement, and is one line while a Blocking Question waits', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const assumption = `People tell the kettle how they take tea ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  await page.getByRole('link', {name: title, exact: true}).click()
  await addAssumption(page, assumption)
  await markAssumption(page, assumption, 'Refuted', KETTLE_REFUTING_NOTE)
  await page.reload()

  await page
    .getByRole('button', {
      name: `Change state or note: ${assumption}`,
      exact: true
    })
    .press('Enter')
  const note = page.getByRole('textbox', {name: 'Note', exact: true})
  await expect(note).toBeFocused()
  await expect(note).toHaveValue(KETTLE_REFUTING_NOTE)
  await page.keyboard.press('Escape')
  const rewrite = page.getByRole('button', {
    name: 'Rewrite the Core Statement',
    exact: true
  })
  await rewrite.press('Enter')
  await expect(
    page.getByRole('textbox', {name: 'Core Statement', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(rewrite).toBeFocused()

  await askQuestion(page, KETTLE_QUESTION, {blocking: true})
  await page.reload()

  await expect(
    page.getByText('An Assumption is Refuted.', {exact: true})
  ).toBeVisible()
  await expect(rewrite).toHaveCount(0)
  await page
    .getByRole('button', {name: 'Show the Assumptions', exact: true})
    .press('Enter')
  const row = page.getByRole('button', {name: 'Assumptions', exact: true})
  await expect(row).toBeFocused()
  await expect(row).toHaveAttribute('aria-expanded', 'true')
})
