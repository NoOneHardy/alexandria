import {expect, test} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {hoverVillageBuilding} from './hover-village-building.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureIdeaForVillage} from './log-in-and-capture-idea-for-village.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {logInThroughFake} from './log-in.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'

test('a person opens the Village and finds the way back to the list of Ideas', async ({
  page
}) => {
  const run = randomSuffix()
  await logInAndOpenIdeas(page)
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
  await expect(page).toHaveURL('/ideas')
})

test('a person finds the Ideas that address a Problem in its named Neighbourhood', async ({
  page
}) => {
  const run = randomSuffix()
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title: `${KETTLE_TITLE} ${run}`,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem
  })

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Village', exact: true})
    .click()

  const name = page.getByText(problem, {exact: true})
  await expect(name).toBeVisible()

  await name.hover()
  await expect(name).toHaveCSS('text-decoration-line', 'underline')
  await name.click()

  await expect(page).toHaveURL(/\/problems\/[^/]+$/)
  await expect(
    page
      .getByRole('list', {name: 'Linked Ideas', exact: true})
      .getByRole('link', {name: `${KETTLE_TITLE} ${run}`, exact: true})
  ).toBeVisible()
})

test('a person hovers a Building to identify its Idea and clicks it to open the Idea', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const statement = `${KETTLE_STATEMENT} ${run}`
  const ideaId = await logInAndCaptureIdeaForVillage(page, title, statement)

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Village', exact: true})
    .click()
  await expect(page.locator('canvas[aria-hidden="true"]')).toBeVisible()
  const building = await hoverVillageBuilding(page, ideaId)
  await expect(
    page.getByText(`${statement} Software · Spark`, {exact: true})
  ).toBeVisible()
  await page.mouse.click(building.x, building.y)

  await expect(page).toHaveURL(`/ideas/${ideaId}`)
  await expect(
    page.getByRole('heading', {name: title, exact: true})
  ).toBeVisible()
})

test('a stage change shows as a new Building when a person returns to the Village', async ({
  page
}) => {
  const run = randomSuffix()
  const statement = `${KETTLE_STATEMENT} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title: `${KETTLE_TITLE} ${run}`,
    idea: statement,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  const ideaId = new URL(page.url()).pathname.split('/').at(-1) ?? ''
  const openVillage = () =>
    page
      .getByRole('navigation', {name: 'Main', exact: true})
      .getByRole('link', {name: 'Village', exact: true})
      .click()

  await openVillage()
  const building = await hoverVillageBuilding(page, ideaId)
  await expect(
    page.getByText(`${statement} Software · Explored`, {exact: true})
  ).toBeVisible()
  await page.mouse.click(building.x, building.y)
  await page
    .getByRole('button', {name: 'Move back to Spark', exact: true})
    .click()
  await expect(
    page.getByText('Current stage: Spark', {exact: true})
  ).toBeVisible()

  await openVillage()
  await hoverVillageBuilding(page, ideaId)
  await expect(
    page.getByText(`${statement} Software · Spark`, {exact: true})
  ).toBeVisible()
})

test('an empty collection shows bare ground and the way to the first Idea, which leaves the Village the chosen view', async ({
  page
}) => {
  await page.route('**/api/village', (route) =>
    route.fulfill({
      json: {neighbourhoods: [], buildings: [], scenery: [], paths: []}
    })
  )
  await page.goto('/')
  await logInThroughFake(page)

  await expect(page.locator('canvas[aria-hidden="true"]')).toBeVisible()
  await page
    .getByRole('link', {name: 'Capture your first Idea', exact: true})
    .click()

  await expect(
    page.getByRole('region', {name: 'Capture an Idea', exact: true})
  ).toBeVisible()
  await page.goto('/')
  await expect(page).toHaveURL('/village')
})
