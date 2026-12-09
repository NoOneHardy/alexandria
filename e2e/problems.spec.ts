import {expect, test} from '@playwright/test'
import {logInThroughFake} from './log-in.ts'

test('a person links an Idea to a Problem, unlinks it and then deletes the Problem', async ({
  page
}) => {
  const run = String(Date.now())
  const problem = `Tea goes cold before anyone drinks it ${run}`
  const idea = `A kettle that keeps tea warm ${run}`
  await page.goto('/login')
  await logInThroughFake(page)

  await page.getByLabel('Core Statement').fill(idea)
  await page.getByRole('radio', {name: 'Software'}).check()
  await page.getByRole('button', {name: 'Capture'}).click()

  await page
    .getByRole('navigation', {name: 'Main'})
    .getByRole('link', {name: 'Problems'})
    .click()
  await page.getByLabel('Problem statement').fill(problem)
  await page.getByRole('button', {name: 'Add Problem'}).click()
  await page.getByLabel('Search Problems').fill(run)
  await expect(
    page.getByRole('list', {name: 'Problems'}).getByRole('link')
  ).toHaveText([problem])

  await page
    .getByRole('navigation', {name: 'Main'})
    .getByRole('link', {name: 'Ideas'})
    .click()
  await page.getByRole('link', {name: idea}).click()
  await page.getByRole('combobox', {name: 'Problem to link'}).click()
  await page.getByRole('option', {name: problem}).click()
  await page.getByRole('button', {name: 'Link Problem'}).click()
  const linkedProblems = page.getByRole('list', {name: 'Problems'})
  await expect(linkedProblems.getByRole('link', {name: problem})).toBeVisible()

  await linkedProblems.getByRole('link', {name: problem}).click()
  await expect(page.getByRole('heading', {name: problem})).toBeVisible()
  await expect(
    page.getByRole('list', {name: 'Linked Ideas'}).getByRole('link')
  ).toHaveText([idea])
  await expect(
    page.getByText('Unlink every Idea before deleting this Problem.')
  ).toBeVisible()

  await page.getByRole('link', {name: idea}).click()
  await page.getByRole('button', {name: `Unlink ${problem}`}).click()
  await expect(page.getByText('No Problem is linked yet.')).toBeVisible()

  await page.goBack()
  await page.reload()
  await page.getByRole('button', {name: 'Delete Problem'}).click()
  await page
    .getByRole('dialog', {name: 'Delete this Problem?'})
    .getByRole('button', {name: 'Delete'})
    .click()
  await expect(
    page.getByRole('heading', {name: 'Problems', exact: true})
  ).toBeVisible()
  await page.getByLabel('Search Problems').fill(run)
  await expect(page.getByText('No Problem matches the search.')).toBeVisible()
})
