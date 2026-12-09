import {expect, test} from '@playwright/test'
import {logInThroughFake} from './log-in.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'

test('a person captures a Spark from the keyboard and sees it in the list', async ({
  page
}) => {
  const idea = `${KETTLE_STATEMENT} ${randomSuffix()}`
  await page.goto('/login')
  await logInThroughFake(page)
  await expect(
    page.getByRole('heading', {name: 'Ideas', exact: true})
  ).toBeVisible()

  await page.getByLabel('Core Statement', {exact: true}).fill(idea)
  await page.getByRole('radio', {name: 'Software', exact: true}).focus()
  await page.keyboard.press('Space')
  await page.getByRole('button', {name: 'Capture', exact: true}).focus()
  await page.keyboard.press('Enter')

  const entry = page
    .getByRole('list', {name: 'Ideas', exact: true})
    .getByRole('listitem')
    .filter({hasText: idea})
  await expect(entry.getByText(idea, {exact: true})).toBeVisible()
  await expect(entry.getByText('Software · Spark', {exact: true})).toBeVisible()
})

test('a person captures an Other Idea outside the Lifecycle', async ({
  page
}) => {
  const idea = `A stray thought about rain ${randomSuffix()}`
  await page.goto('/login')
  await logInThroughFake(page)

  await page.getByLabel('Core Statement', {exact: true}).fill(idea)
  await page.getByRole('radio', {name: 'Other', exact: true}).check()
  await page.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(
    page
      .getByRole('list', {name: 'Ideas', exact: true})
      .getByRole('listitem')
      .filter({hasText: idea})
      .getByText('Other · Outside the Lifecycle', {exact: true})
  ).toBeVisible()
})

test('a person is told to choose an Idea Type before capturing', async ({
  page
}) => {
  await page.goto('/login')
  await logInThroughFake(page)

  await page
    .getByLabel('Core Statement', {exact: true})
    .fill('Missing its type')
  await page.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(page.getByRole('alert')).toHaveText('Choose an Idea Type.')
})
