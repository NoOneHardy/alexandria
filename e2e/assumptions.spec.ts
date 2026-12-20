import {expect, test} from '@playwright/test'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_REFUTING_NOTE} from './kettle-refuting-note.ts'
import {KETTLE_TITLE} from './kettle-title.ts'

const REFUTED_WARNING = 'Warning: an Assumption is Refuted'
const DETAIL_WARNING = `${REFUTED_WARNING}, so this Idea may need rethinking.`

test('a person adds an Assumption, refutes it with a note, sees the warning, rewords and confirms it', async ({
  page
}) => {
  const run = randomSuffix()
  const idea = `${KETTLE_STATEMENT} ${run}`
  const title = `${KETTLE_TITLE} ${run}`
  const assumption = `People tell the kettle how they take tea ${run}`
  const reworded = `The kettle can learn how each person takes tea ${run}`
  await logInAndOpenIdeas(page)
  await page.getByLabel('Title', {exact: true}).fill(title)
  await page.getByLabel('Core Statement', {exact: true}).fill(idea)
  await page.getByRole('radio', {name: 'Software', exact: true}).check()
  await page.getByRole('button', {name: 'Capture', exact: true}).click()
  await page.getByRole('link', {name: title, exact: true}).click()
  const assumptions = page.getByRole('list', {
    name: 'Assumptions',
    exact: true
  })

  await page.getByLabel('New Assumption', {exact: true}).fill(assumption)
  await page.getByRole('button', {name: 'Add Assumption', exact: true}).click()
  await expect(assumptions.getByText(assumption, {exact: true})).toBeVisible()
  await expect(
    assumptions.getByText('State: Untested', {exact: true})
  ).toBeVisible()
  await expect(page.getByLabel('New Assumption', {exact: true})).toHaveValue('')
  await expect(page.getByText(DETAIL_WARNING, {exact: true})).toBeHidden()

  await page
    .getByRole('button', {name: `Mark ${assumption}`, exact: true})
    .click()
  await page.getByRole('radio', {name: 'Refuted', exact: true}).check()
  await page.getByLabel('Note', {exact: true}).fill(KETTLE_REFUTING_NOTE)
  await page.getByRole('button', {name: 'Save state', exact: true}).click()
  await expect(
    assumptions.getByText('State: Refuted', {exact: true})
  ).toBeVisible()
  await expect(
    assumptions.getByText(`Note: ${KETTLE_REFUTING_NOTE}`, {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('button', {name: `Mark ${assumption}`, exact: true})
  ).toBeFocused()
  await expect(page.getByText(DETAIL_WARNING, {exact: true})).toBeVisible()

  await page.getByRole('link', {name: 'All Ideas', exact: true}).click()
  const entry = page
    .getByRole('list', {name: 'Spark', exact: true})
    .getByRole('listitem')
    .filter({has: page.getByRole('link', {name: title, exact: true})})
  await expect(entry.getByText(REFUTED_WARNING, {exact: true})).toBeVisible()
  await page.getByRole('link', {name: title, exact: true}).click()

  await page
    .getByRole('button', {name: `Edit ${assumption}`, exact: true})
    .click()
  await page.getByLabel('Assumption', {exact: true}).fill(reworded)
  await page.getByRole('button', {name: 'Save Assumption', exact: true}).click()
  await expect(assumptions.getByText(reworded, {exact: true})).toBeVisible()
  await expect(
    assumptions.getByText('State: Refuted', {exact: true})
  ).toBeVisible()

  await page
    .getByRole('button', {name: `Mark ${reworded}`, exact: true})
    .click()
  await page.getByRole('radio', {name: 'Confirmed', exact: true}).check()
  await page.getByLabel('Note', {exact: true}).fill('')
  await page.getByRole('button', {name: 'Save state', exact: true}).click()
  await expect(
    assumptions.getByText('State: Confirmed', {exact: true})
  ).toBeVisible()
  // eslint-disable-next-line no-restricted-syntax -- no note may be shown, whatever its text
  await expect(assumptions.getByText(/^Note:/)).toBeHidden()
  await expect(page.getByText(DETAIL_WARNING, {exact: true})).toBeHidden()
})
