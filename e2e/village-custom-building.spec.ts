import {expect, type Page, test} from '@playwright/test'
import {attachBuildingSet} from './attach-building-set.ts'
import {hoverVillageBuilding} from './hover-village-building.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureReadyIdea} from './log-in-and-capture-ready-idea.ts'
import {openVillageWithParkedCars} from './open-village-with-parked-cars.ts'
import {randomSuffix} from './random-suffix.ts'
import {trackWebGlResources} from './track-web-gl-resources.ts'

const MODEL_URL = /\/api\/building-models\/[0-9a-f]{64}$/

async function captureReadyIdeaWithBuildingSet(page: Page) {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndCaptureReadyIdea(page, {
    title,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  await attachBuildingSet(page)
  return {title, ideaId: new URL(page.url()).pathname.split('/').at(-1) ?? ''}
}

test('a person finds the Building an Agent made for an Idea in the Village and opens the Idea from it', async ({
  page
}) => {
  const errors: string[] = []
  const {title, ideaId} = await captureReadyIdeaWithBuildingSet(page)
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  const answers: number[] = []
  page.on('response', (response) => {
    if (MODEL_URL.test(response.url())) answers.push(response.status())
  })

  await openVillageWithParkedCars(page)
  // Until the model has loaded, the Idea has no Building to hover.
  const building = await hoverVillageBuilding(page, ideaId)
  await expect(page.getByText(title, {exact: true})).toBeVisible()
  await expect(page.getByText('Software · Ready', {exact: true})).toBeVisible()
  expect(answers).toContain(200)
  await page.mouse.click(building.x, building.y)

  await expect(page).toHaveURL(`/ideas/${ideaId}`)
  expect(errors).toEqual([])
})

test('an Idea whose building model cannot be loaded stands in its default form', async ({
  page
}) => {
  const {title, ideaId} = await captureReadyIdeaWithBuildingSet(page)
  await page.route(MODEL_URL, (route) => route.abort())

  await openVillageWithParkedCars(page)
  const building = await hoverVillageBuilding(page, ideaId)
  await expect(page.getByText(title, {exact: true})).toBeVisible()
  await page.mouse.click(building.x, building.y)

  await expect(page).toHaveURL(`/ideas/${ideaId}`)
})

test('leaving a Village with a Custom Building Set frees what it was drawn with', async ({
  page
}) => {
  const countWebGlResources = await trackWebGlResources(page)
  const {ideaId} = await captureReadyIdeaWithBuildingSet(page)

  await openVillageWithParkedCars(page)
  await hoverVillageBuilding(page, ideaId)
  expect((await countWebGlResources())?.geometryBuffers).toBeGreaterThan(0)
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Problems', exact: true})
    .click()

  await expect(page).toHaveURL('/problems')
  await expect
    .poll(countWebGlResources)
    .toEqual({geometryBuffers: 0, materialPrograms: 0})
})
