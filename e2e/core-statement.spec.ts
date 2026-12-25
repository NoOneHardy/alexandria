import {expect, test} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {chooseForIdea} from './choose-for-idea.ts'
import {getMessage} from './get-message.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'

test('a person rewrites the Core Statement and reads the old and new wording in the history', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const idea = `${KETTLE_STATEMENT} ${run}`
  const rewritten = `A kettle that brews each person’s tea the way they like it ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, idea)
  await page.getByRole('link', {name: title, exact: true}).click()
  const coreStatement = page.getByRole('textbox', {
    name: 'Core Statement',
    exact: true
  })
  await expect(coreStatement).toHaveCount(0)
  await chooseForIdea(page, 'Rewrite the Core Statement')
  await expect(coreStatement).toBeFocused()
  await expect(coreStatement).toHaveValue(idea)

  await coreStatement.fill(rewritten)
  await page.getByRole('button', {name: 'Rewrite', exact: true}).click()

  await expect(coreStatement).toHaveCount(0)
  await expect(getMessage(page, 'Core Statement rewritten')).toBeVisible()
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
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()
  await expect(page.getByText(rewritten, {exact: true})).toBeVisible()
})

test('a person is told when a rewritten Core Statement is blank or too long', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const idea = `${KETTLE_STATEMENT} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, idea)
  await page.getByRole('link', {name: title, exact: true}).click()
  const coreStatement = page.getByRole('textbox', {
    name: 'Core Statement',
    exact: true
  })

  await chooseForIdea(page, 'Rewrite the Core Statement')
  await coreStatement.fill('   ')
  await page.getByRole('button', {name: 'Rewrite', exact: true}).click()
  await expect(
    page.getByText('Write what the Idea is.', {exact: true})
  ).toBeVisible()

  await coreStatement.fill('x'.repeat(501))
  await expect(
    page.getByText('Keep it to 500 characters or fewer.', {exact: true})
  ).toBeVisible()

  await page.getByRole('button', {name: 'Cancel', exact: true}).click()
  await expect(coreStatement).toHaveCount(0)
  await expect(page.getByText(idea, {exact: true})).toBeVisible()
})
