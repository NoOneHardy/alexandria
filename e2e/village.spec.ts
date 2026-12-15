import {expect, test} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInThroughFake} from './log-in.ts'
import {randomSuffix} from './random-suffix.ts'

test('a person opens the Village and finds the way back to the list of Ideas', async ({
  page
}) => {
  const run = randomSuffix()
  await page.goto('/login')
  await logInThroughFake(page)
  await captureIdea(
    page,
    `${KETTLE_TITLE} ${run}`,
    `${KETTLE_STATEMENT} ${run}`
  )

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Village', exact: true})
    .click()

  await expect(page).toHaveURL('/village')
  await expect(
    page.getByRole('heading', {name: 'Village', exact: true})
  ).toBeVisible()
  const canvas = page.locator('canvas[aria-hidden="true"]')
  await expect(canvas).toBeVisible()
  expect(
    await canvas.evaluate((element) => {
      const context =
        element instanceof HTMLCanvasElement
          ? element.getContext('webgl2')
          : null
      return context === null ? 0 : context.drawingBufferWidth
    })
  ).toBeGreaterThan(0)

  await page
    .getByRole('main')
    .getByRole('link', {name: 'list of Ideas', exact: true})
    .click()
  await expect(page).toHaveURL('/')
})
