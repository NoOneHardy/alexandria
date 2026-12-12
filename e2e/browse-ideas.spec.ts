import {expect, test} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'

test('a person browses Ideas by stage and finds one by its Title from the keyboard', async ({
  page
}) => {
  const run = randomSuffix()
  const explored = `${KETTLE_TITLE} ${run}`
  const spark = `Bedtime lamp ${run}`
  await logInAndCaptureExploredIdea(page, {
    title: explored,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM} ${run}`
  })
  await page.getByRole('link', {name: 'All Ideas', exact: true}).click()
  await captureIdea(page, spark, `A lamp that dims at bedtime ${run}`)

  const search = page.getByRole('searchbox', {
    name: 'Search Ideas',
    exact: true
  })
  await search.focus()
  await page.keyboard.type(run)

  await expect(
    page
      .getByRole('list', {name: 'Spark', exact: true})
      .getByRole('link', {name: spark, exact: true})
  ).toBeVisible()
  await expect(
    page
      .getByRole('list', {name: 'Explored', exact: true})
      .getByRole('link', {name: explored, exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {level: 2}).filter({hasText: /Spark|Explored/})
  ).toHaveText([/Spark/, /Explored/])

  await search.fill('')
  await page.keyboard.type(explored.toUpperCase())

  await expect(
    page.getByRole('status').filter({hasText: 'Ideas match.'})
  ).toHaveText(/^\s*1 of \d+ Ideas match\.\s*$/)
  await expect(page.getByRole('link', {name: spark, exact: true})).toBeHidden()
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('link', {name: explored, exact: true})
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', {level: 1, name: explored, exact: true})
  ).toBeVisible()
})
