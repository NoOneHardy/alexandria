import {expect, test} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInThroughFake} from './log-in.ts'
import {randomSuffix} from './random-suffix.ts'

test('a person rewrites the Core Statement and reads the old and new wording in the history', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const idea = `${KETTLE_STATEMENT} ${run}`
  const rewritten = `A kettle that brews each person’s tea the way they like it ${run}`
  await page.goto('/login')
  await logInThroughFake(page)
  await captureIdea(page, title, idea)
  await page.getByRole('link', {name: title, exact: true}).click()
  const coreStatement = page.getByRole('textbox', {
    name: 'Core Statement',
    exact: true
  })
  await expect(coreStatement).toHaveValue(idea)

  await coreStatement.fill(rewritten)
  await page.getByRole('button', {name: 'Rewrite', exact: true}).click()

  await expect(page.getByText(rewritten, {exact: true})).toBeVisible()
  const entries = page
    .getByRole('list', {name: 'Notes and history', exact: true})
    .getByRole('listitem')
  await expect(entries).toHaveCount(2)
  await expect(
    entries
      .nth(1)
      .getByText(
        `Rewrote the Core Statement from "${idea}" to "${rewritten}"`,
        {exact: true}
      )
  ).toBeVisible()
  await expect(entries.nth(1)).toContainText('Ada Lovelace')

  await page.reload()
  await expect(coreStatement).toHaveValue(rewritten)
})

test('a person is told when a rewritten Core Statement is blank or too long', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const idea = `${KETTLE_STATEMENT} ${run}`
  await page.goto('/login')
  await logInThroughFake(page)
  await captureIdea(page, title, idea)
  await page.getByRole('link', {name: title, exact: true}).click()
  const coreStatement = page.getByRole('textbox', {
    name: 'Core Statement',
    exact: true
  })

  await coreStatement.fill('   ')
  await page.getByRole('button', {name: 'Rewrite', exact: true}).click()
  await expect(
    page.getByText('Write what the Idea is.', {exact: true})
  ).toBeVisible()

  await coreStatement.fill('x'.repeat(501))
  await expect(
    page.getByText('Keep it to 500 characters or fewer.', {exact: true})
  ).toBeVisible()

  await page.reload()
  await expect(coreStatement).toHaveValue(idea)
})
