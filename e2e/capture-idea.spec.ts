import {expect, test} from '@playwright/test'
import {logInThroughFake} from './log-in.ts'

test('a person captures a Spark from the keyboard and sees it in the list', async ({
  page
}) => {
  await page.goto('/login')
  await logInThroughFake(page)
  await expect(
    page.getByRole('heading', {name: 'Ideas', exact: true})
  ).toBeVisible()

  await page
    .getByLabel('Core Statement', {exact: true})
    .fill('A kettle that remembers how each person takes tea')
  await page.getByRole('radio', {name: 'Software', exact: true}).focus()
  await page.keyboard.press('Space')
  await page.getByRole('button', {name: 'Capture', exact: true}).focus()
  await page.keyboard.press('Enter')

  const ideas = page.getByRole('list', {name: 'Ideas', exact: true})
  await expect(
    ideas.getByText('A kettle that remembers how each person takes tea', {
      exact: true
    })
  ).toBeVisible()
  await expect(ideas.getByText('Software · Spark', {exact: true})).toBeVisible()
})

test('a person captures an Other Idea outside the Lifecycle', async ({
  page
}) => {
  await page.goto('/login')
  await logInThroughFake(page)

  await page
    .getByLabel('Core Statement', {exact: true})
    .fill('A stray thought about rain')
  await page.getByRole('radio', {name: 'Other', exact: true}).check()
  await page.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(
    page
      .getByRole('list', {name: 'Ideas', exact: true})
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
