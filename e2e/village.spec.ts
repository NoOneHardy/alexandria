import {type Page, expect, test} from '@playwright/test'
import type {RoadStage} from '../common/src/road-stage-schema.ts'
import {TITLE_MAX_LENGTH} from '../common/src/title-max-length.ts'
import {villagePlanSchema} from '../common/src/village-plan-schema.ts'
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
import {trackVillageDrawing} from './track-village-drawing.ts'
import {trackWebGlResources} from './track-web-gl-resources.ts'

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
  const hoverTitle = page.getByText(title, {exact: true})
  const hoverDetails = page.getByText('Software · Spark', {exact: true})
  await expect(hoverTitle).toHaveCSS('font-weight', '600')
  await expect(hoverDetails).toHaveCSS('font-weight', '400')
  const titleBox = await hoverTitle.boundingBox()
  const detailsBox = await hoverDetails.boundingBox()
  expect(detailsBox?.y).toBeGreaterThanOrEqual(
    (titleBox?.y ?? Infinity) + (titleBox?.height ?? 0)
  )
  await expect(page.getByText(statement, {exact: true})).toHaveCount(0)
  await page.mouse.click(building.x, building.y)

  await expect(page).toHaveURL(`/ideas/${ideaId}`)
  await expect(
    page.getByRole('heading', {name: title, exact: true})
  ).toBeVisible()
})

test('a stage change and a new Title, wrapped if it is long, show on the Building when a person returns to the Village', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const statement = `${KETTLE_STATEMENT} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title,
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
  await expect(page.getByText(title, {exact: true})).toBeVisible()
  await expect(
    page.getByText('Software · Explored', {exact: true})
  ).toBeVisible()
  await expect(page.getByText(statement, {exact: true})).toHaveCount(0)
  await page.mouse.click(building.x, building.y)
  await page
    .getByRole('button', {name: 'Move back to Spark', exact: true})
    .click()
  await expect(
    page.getByText('Current stage: Spark', {exact: true})
  ).toBeVisible()
  const longWord = run.padEnd(TITLE_MAX_LENGTH, 'kettle')
  await page.getByRole('textbox', {name: 'Title', exact: true}).fill(longWord)
  await page.getByRole('button', {name: 'Rename', exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: longWord, exact: true})
  ).toBeVisible()

  await openVillage()
  await hoverVillageBuilding(page, ideaId)
  const hoverTitle = page.getByText(longWord, {exact: true})
  await expect(hoverTitle).toBeVisible()
  await expect(page.getByText('Software · Spark', {exact: true})).toBeVisible()
  await expect(page.getByText(statement, {exact: true})).toHaveCount(0)
  expect(
    await hoverTitle.evaluate(
      ({scrollWidth, clientWidth}) => scrollWidth > clientWidth
    )
  ).toBe(false)
})

test('a person can hover and click trees, a statue and a lamp post alike, also behind the decorations and driving cars of a busy road', async ({
  page
}) => {
  const scenery = ['trees', 'statue', 'lamp-post'].map(
    (variant, variationSeed) => ({
      ideaId: variant,
      form: 'scenery',
      modelHash: null,
      shelved: false,
      colourKey: 'other',
      position: {x: (variationSeed - 1) * 3, z: 0},
      variationSeed,
      homeProblemId: null,
      title: `${KETTLE_TITLE} ${variant}`,
      hoverDetails: 'Other'
    })
  )
  await page.route('**/api/village', (route) =>
    route.fulfill({
      json: {
        neighbourhoods: [],
        buildings: scenery,
        scenery: [],
        paths: [{from: {x: -9, z: 2.5}, to: {x: 9, z: 2.5}}],
        roadStage: 'busy-road'
      }
    })
  )
  const countDraws = await trackVillageDrawing(page)
  await logInAndOpenIdeas(page)

  for (const {ideaId, title} of scenery) {
    await page
      .getByRole('navigation', {name: 'Main', exact: true})
      .getByRole('link', {name: 'Village', exact: true})
      .click()
    const building = await hoverVillageBuilding(page, ideaId)
    await expect(page.getByText(title, {exact: true})).toBeVisible()
    const {draws} = await countDraws()
    await expect
      .poll(async () => (await countDraws()).draws)
      .toBeGreaterThan(draws)
    await expect(page.getByText(title, {exact: true})).toBeVisible()
    await page.mouse.click(building.x, building.y)

    await expect(page).toHaveURL(`/ideas/${ideaId}`)
  }
})

test('cars drive along a busy road, and park while a person prefers reduced motion', async ({
  page
}) => {
  const {canvas, waitForFrames} = await openVillageWithRoad(page, 'busy-road')
  const driving = await canvas.screenshot()
  await waitForFrames()
  expect((await canvas.screenshot()).equals(driving)).toBe(false)

  await page.emulateMedia({reducedMotion: 'reduce'})
  await waitForFrames()
  const parked = await canvas.screenshot()
  await waitForFrames()
  expect((await canvas.screenshot()).equals(parked)).toBe(true)

  await page.emulateMedia({reducedMotion: 'no-preference'})
  await waitForFrames()
  expect((await canvas.screenshot()).equals(parked)).toBe(false)
})

test('nothing is drawn any more once a person leaves a Village with driving cars', async ({
  page
}) => {
  const {countDraws, waitForFrames} = await openVillageWithRoad(
    page,
    'busy-road'
  )

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Problems', exact: true})
    .click()
  await expect(page).toHaveURL('/problems')
  await expect(page.locator('canvas')).toHaveCount(0)
  const {draws} = await countDraws()
  await waitForFrames()

  expect((await countDraws()).draws).toBe(draws)
})

test('a person who prefers reduced motion finds the cars of a busy road parked', async ({
  page
}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  const {canvas, countDraws, waitForFrames} = await openVillageWithRoad(
    page,
    'busy-road'
  )

  const parked = await canvas.screenshot()
  const {draws, instancedDraws} = await countDraws()
  await waitForFrames()

  expect(instancedDraws).toBeGreaterThan(0)
  expect((await countDraws()).draws).toBe(draws)
  expect((await canvas.screenshot()).equals(parked)).toBe(true)
})

test('a Village without a busy road has no cars and is drawn again only when something changes', async ({
  page
}) => {
  const {canvas, countDraws, waitForFrames} = await openVillageWithRoad(
    page,
    'decorated-road'
  )

  const {draws, instancedDraws} = await countDraws()
  await waitForFrames()
  expect(draws).toBeGreaterThan(0)
  expect(instancedDraws).toBe(0)
  expect((await countDraws()).draws).toBe(draws)

  await canvas.hover()
  await page.mouse.wheel(0, 100)
  await expect
    .poll(async () => (await countDraws()).draws)
    .toBeGreaterThan(draws)
})

test('leaving a Village with decorated roads and cars frees the geometries and materials it was drawn with', async ({
  page
}) => {
  const run = randomSuffix()
  const countWebGlResources = await trackWebGlResources(page)
  const ideaId = await logInAndCaptureIdeaForVillage(
    page,
    `${KETTLE_TITLE} ${run}`,
    `${KETTLE_STATEMENT} ${run}`
  )
  await page.route('**/api/village', async (route) => {
    const response = await route.fetch()
    const plan = villagePlanSchema.parse(await response.json())
    const paths = [{from: {x: 0, z: 0}, to: {x: 0, z: -9}}]
    await route.fulfill({json: {...plan, paths, roadStage: 'busy-road'}})
  })
  const navigation = page.getByRole('navigation', {name: 'Main', exact: true})

  await navigation.getByRole('link', {name: 'Village', exact: true}).click()
  await hoverVillageBuilding(page, ideaId)
  const drawn = await countWebGlResources()
  expect(drawn?.geometryBuffers).toBeGreaterThan(0)
  expect(drawn?.materialPrograms).toBeGreaterThan(0)

  await navigation.getByRole('link', {name: 'Problems', exact: true}).click()
  await expect(page).toHaveURL('/problems')
  await expect
    .poll(countWebGlResources)
    .toEqual({geometryBuffers: 0, materialPrograms: 0})
})

test('an empty collection shows bare ground and the way to the first Idea, which leaves the Village the chosen view', async ({
  page
}) => {
  await page.route('**/api/village', (route) =>
    route.fulfill({
      json: {
        neighbourhoods: [],
        buildings: [],
        scenery: [],
        paths: [],
        roadStage: 'dirt'
      }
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

// The road is too short for decorations and has no Buildings, so its cars are
// the only instanced meshes.
async function openVillageWithRoad(page: Page, roadStage: RoadStage) {
  await page.route('**/api/village', (route) =>
    route.fulfill({
      json: {
        neighbourhoods: [],
        buildings: [],
        scenery: [],
        paths: [{from: {x: -1.75, z: 0}, to: {x: 1.75, z: 0}}],
        roadStage
      }
    })
  )
  const countDraws = await trackVillageDrawing(page)
  await page.goto('/')
  await logInThroughFake(page)
  await expect.poll(async () => (await countDraws()).draws).toBeGreaterThan(0)
  const waitForFrames = () =>
    page.evaluate(async (frames) => {
      for (let frame = 0; frame < frames; frame++) {
        await new Promise(requestAnimationFrame)
      }
    }, 20)
  // Lets the canvas settle into its size.
  await waitForFrames()
  return {
    canvas: page.locator('canvas[aria-hidden="true"]'),
    countDraws,
    waitForFrames
  }
}
