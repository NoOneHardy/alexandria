import {fillCaptureForm} from './fill-capture-form.ts'
import {chooseForIdea} from './choose-for-idea.ts'
import {type Page, expect, test} from '@playwright/test'
import type {RoadStage} from '../common/src/road-stage-schema.ts'
import {TITLE_MAX_LENGTH} from '../common/src/title-max-length.ts'
import {getVillageSign} from './get-village-sign.ts'
import {hoverVillageBuilding} from './hover-village-building.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureIdeaForVillage} from './log-in-and-capture-idea-for-village.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {buildVillageBuilding} from './build-village-building.ts'
import {holdBackFailingVillage} from './hold-back-failing-village.ts'
import {logInThroughFake} from './log-in.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {locateVillageBuilding} from './locate-village-building.ts'
import {openVillageWithParkedCars} from './open-village-with-parked-cars.ts'
import {openIdeaFromVillage} from './open-idea-from-village.ts'
import {openVillageWithOnlyBuilding} from './open-village-with-only-building.ts'
import {randomSuffix} from './random-suffix.ts'
import {serveVillage} from './serve-village.ts'
import {trackVillageDrawing} from './track-village-drawing.ts'
import {trackWebGlResources} from './track-web-gl-resources.ts'
import {chooseMoveBackOrShelve} from './choose-move-back-or-shelve.ts'

// One after another: the browser draws the scenes on the CPU, and several busy
// roads at once take longer than a test may.
test.describe.configure({mode: 'default'})

interface Point {
  x: number
  y: number
}

interface Box extends Point {
  width: number
  height: number
}

test('a person opens the Village, which fills the screen below the header, and finds the way back to the list of Ideas', async ({
  page
}) => {
  await serveVillage(page, {buildings: [buildVillageBuilding()]})
  await logInAndOpenIdeas(page)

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
  const header = await page.getByRole('banner').boundingBox()
  const viewport = page.viewportSize()
  await expect
    .poll(() => canvas.boundingBox())
    .toEqual({
      x: 0,
      y: header?.height,
      width: viewport?.width,
      height: (viewport?.height ?? 0) - (header?.height ?? 0)
    })
  await expect(
    page.getByText('Every Idea as a Building', {exact: true})
  ).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('link')).toHaveCount(0)

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Ideas', exact: true})
    .click()
  await expect(page).toHaveURL('/ideas')
})

test('the Village is drawn in the colours of the mode, also when a person switches it', async ({
  page
}) => {
  const building = buildVillageBuilding({title: KETTLE_TITLE})
  await serveVillage(page, {buildings: [building]})
  await page.emulateMedia({colorScheme: 'dark'})
  await logInAndOpenIdeas(page)
  await openVillageWithParkedCars(page)
  await expect
    .poll(() => locateVillageBuilding(page, building.ideaId))
    .not.toBeNull()
  // Only the scene: what lies over and under it changes its colours by itself.
  const takeScene = () =>
    page.locator('canvas').screenshot({
      style:
        '* {visibility: hidden; background: none !important} canvas {visibility: visible}'
    })
  const dark = await takeScene()
  expect((await takeScene()).equals(dark)).toBe(true)

  await page
    .getByRole('button', {name: 'Switch to light mode', exact: true})
    .click()

  await expect.poll(async () => (await takeScene()).equals(dark)).toBe(false)
})

test('a person drags, scrolls and presses the buttons to move and zoom the Village, and gets the whole of it back', async ({
  page
}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  const {canvas, waitForFrames} = await openVillageWithRoad(page, 'busy-road')
  // The buttons lie on the canvas, and their edges are not always drawn alike.
  const photographScene = () =>
    canvas.screenshot({
      style: 'alx-village-scene [role=group] {visibility: hidden}'
    })
  const whole = await photographScene()
  const box = (await canvas.boundingBox()) ?? {x: 0, y: 0, width: 0, height: 0}
  const middle = {x: box.x + box.width / 2, y: box.y + box.height / 2}
  const showWhole = page.getByRole('button', {
    name: 'Show the whole Village',
    exact: true
  })
  const expectWholeVillageAfter = async (
    moveOrZoom: () => Promise<void>
  ): Promise<void> => {
    await moveOrZoom()
    await waitForFrames()
    expect((await photographScene()).equals(whole)).toBe(false)
    await showWhole.click()
    await page.mouse.move(middle.x, middle.y)
    await waitForFrames()
    expect((await photographScene()).equals(whole)).toBe(true)
  }

  await page.mouse.move(middle.x, middle.y)
  await expectWholeVillageAfter(async () => {
    await page.mouse.down()
    await page.mouse.move(middle.x + 150, middle.y + 60, {steps: 4})
    await page.mouse.up()
  })
  await expectWholeVillageAfter(() => page.mouse.wheel(0, -300))
  await expectWholeVillageAfter(() =>
    page.getByRole('button', {name: 'Zoom in', exact: true}).click()
  )
  await expectWholeVillageAfter(() =>
    page.getByRole('button', {name: 'Zoom out', exact: true}).press('Enter')
  )
})

for (const {place, viewport, isClear} of [
  {
    place: 'at the right edge of a desktop',
    viewport: {width: 1280, height: 720},
    isClear: (building: Point, controls: Box) => building.x < controls.x
  },
  {
    place: 'along the top of a phone',
    viewport: {width: 390, height: 844},
    isClear: (building: Point, controls: Box) =>
      building.y > controls.y + controls.height
  },
  {
    place: 'at the left edge of a phone held sideways',
    viewport: {width: 844, height: 390},
    isClear: (building: Point, controls: Box) =>
      building.x > controls.x + controls.width
  }
]) {
  test(`the whole Village stays clear of the buttons ${place}`, async ({
    page
  }) => {
    await page.setViewportSize(viewport)
    const isWide = viewport.width > viewport.height
    const buildings = [-90, 90].map((distance) =>
      buildVillageBuilding({
        ideaId: `outermost ${String(distance)}`,
        position: isWide ? {x: distance, z: 0} : {x: 0, z: distance}
      })
    )
    await serveVillage(page, {buildings})
    await page.goto('/village')
    await logInThroughFake(page)

    for (const {ideaId} of buildings) {
      const building = await hoverVillageBuilding(page, ideaId)
      const controls = await page
        .getByRole('group', {name: 'View', exact: true})
        .boundingBox()
      expect(controls).not.toBeNull()
      expect(controls !== null && isClear(building, controls)).toBe(true)
    }
  })
}

test('a Village dragged as far as it goes stays in sight', async ({page}) => {
  await page.emulateMedia({reducedMotion: 'reduce'})
  const {canvas} = await openVillageWithRoad(page, 'busy-road')
  const box = (await canvas.boundingBox()) ?? {x: 0, y: 0, width: 0, height: 0}
  const middle = {x: box.x + box.width / 2, y: box.y + box.height / 2}

  for (let drag = 0; drag < 6; drag++) {
    await page.mouse.move(middle.x, middle.y)
    await page.mouse.down()
    await page.mouse.move(box.x + 20, box.y + 20, {steps: 4})
    await page.mouse.up()
  }

  await hoverVillageBuilding(page, ROADSIDE_BUILDING.ideaId)
  await expect(
    page.getByText(ROADSIDE_BUILDING.title, {exact: true})
  ).toBeVisible()
})

test('a person finds the Ideas that address a Problem through the sign of its Neighbourhood', async ({
  page
}) => {
  const run = randomSuffix()
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title: `${KETTLE_TITLE} ${run}`,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem
  })

  // In the crowded Village all tests share, a sign may find no room.
  const ideaId = new URL(page.url()).pathname.split('/').at(-1) ?? ''
  await openVillageWithOnlyBuilding(page, ideaId)

  await getVillageSign(page, problem).click()

  await expect(page).toHaveURL(/\/problems\/[^/]+$/)
  await expect(
    page
      .getByRole('list', {name: '1 Idea', exact: true})
      .getByRole('link', {name: `${KETTLE_TITLE} ${run}`, exact: true})
  ).toBeVisible()
})

test('a person hovers a Building to identify its Idea, and opens the Idea from its card', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const statement = `${KETTLE_STATEMENT} ${run}`
  const ideaId = await logInAndCaptureIdeaForVillage(page, title, statement)

  await openVillageWithOnlyBuilding(page, ideaId)
  await expect(page.locator('canvas[aria-hidden="true"]')).toBeVisible()
  await hoverVillageBuilding(page, ideaId)
  const hoverTitle = page.getByText(title, {exact: true})
  const hoverStageAndType = page.getByText('Spark, Software', {exact: true})
  await expect(hoverTitle).toHaveCSS('font-weight', '600')
  await expect(hoverStageAndType).toHaveCSS('font-weight', '400')
  const titleBox = await hoverTitle.boundingBox()
  const stageAndTypeBox = await hoverStageAndType.boundingBox()
  expect(stageAndTypeBox?.y).toBeGreaterThanOrEqual(
    (titleBox?.y ?? Infinity) + (titleBox?.height ?? 0)
  )
  await expect(page.getByText(statement, {exact: true})).toHaveCount(0)
  await openIdeaFromVillage(page, {ideaId, title})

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

  await openVillageWithOnlyBuilding(page, ideaId)
  await hoverVillageBuilding(page, ideaId)
  await expect(page.getByText(title, {exact: true})).toBeVisible()
  await expect(
    page.getByText('Explored, Software', {exact: true})
  ).toBeVisible()
  await expect(page.getByText(statement, {exact: true})).toHaveCount(0)
  await openIdeaFromVillage(page, {ideaId, title})
  await chooseMoveBackOrShelve(page, 'Move back to Spark')
  await expect(
    page.getByText('Current stage: Spark', {exact: true})
  ).toBeVisible()
  const longWord = run.padEnd(TITLE_MAX_LENGTH, 'kettle')
  await chooseForIdea(page, 'Rename')
  await page.getByRole('textbox', {name: 'Title', exact: true}).fill(longWord)
  await page.getByRole('button', {name: 'Rename', exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: longWord, exact: true})
  ).toBeVisible()

  await openVillageWithOnlyBuilding(page, ideaId)
  await hoverVillageBuilding(page, ideaId)
  // Its card is still open and names it too.
  const hoverTitle = page
    .locator('.hover-text')
    .getByText(longWord, {exact: true})
  await expect(hoverTitle).toBeVisible()
  await expect(
    page.getByText('Spark, Software. Can move to Explored', {exact: true})
  ).toBeVisible()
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
    (variant, variationSeed) =>
      buildVillageBuilding({
        ideaId: variant,
        form: 'scenery',
        colourKey: 'other',
        position: {x: (variationSeed - 1) * 3, z: 0},
        variationSeed,
        title: `${KETTLE_TITLE} ${variant}`
      })
  )
  await serveVillage(page, {
    buildings: scenery,
    paths: [{from: {x: -9, z: 2.5}, to: {x: 9, z: 2.5}}],
    roadStage: 'busy-road'
  })
  const countDraws = await trackVillageDrawing(page)
  await logInAndOpenIdeas(page)

  for (const {ideaId, title} of scenery) {
    await page
      .getByRole('navigation', {name: 'Main', exact: true})
      .getByRole('link', {name: 'Village', exact: true})
      .click()
    await hoverVillageBuilding(page, ideaId)
    await expect(page.getByText(title, {exact: true})).toBeVisible()
    const {draws} = await countDraws()
    await expect
      .poll(async () => (await countDraws()).draws)
      .toBeGreaterThan(draws)
    await expect(page.getByText(title, {exact: true})).toBeVisible()
    await openIdeaFromVillage(page, {ideaId, title})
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

test('a Village without a busy road is drawn again only when something changes', async ({
  page
}) => {
  const {canvas, countDraws, waitForFrames} = await openVillageWithRoad(
    page,
    'decorated-road'
  )

  const {draws} = await countDraws()
  await waitForFrames()
  expect(draws).toBeGreaterThan(0)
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
  const navigation = page.getByRole('navigation', {name: 'Main', exact: true})

  await openVillageWithOnlyBuilding(page, ideaId, {
    paths: [{from: {x: 0, z: 0}, to: {x: 0, z: -9}}],
    roadStage: 'busy-road'
  })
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

test('an empty collection says what a Building is and shows the way to the first Idea', async ({
  page
}) => {
  await serveVillage(page)
  await page.goto('/village')
  await logInThroughFake(page)

  await expect(
    page.getByRole('heading', {name: 'Nothing stands here yet', exact: true})
  ).toBeVisible()
  await expect(
    page.getByText(
      'Every Idea you capture becomes a Building. It starts as a Brick and grows with the Idea.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
  await page
    .getByRole('button', {name: 'Capture your first Idea', exact: true})
    .click()

  const form = page.getByRole('dialog', {
    name: 'Capture an Idea',
    exact: true
  })
  await expect(form).toBeVisible()
  await expect(page).toHaveURL('/village(sheet:capture)')
  await serveVillage(page, {buildings: [buildVillageBuilding()]})
  await fillCaptureForm(form, {
    title: `First Building ${randomSuffix()}`,
    coreStatement: 'What stands here first'
  })
  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(form).toBeHidden()
  await expect(page).toHaveURL('/village')
  await expect(page.locator('canvas')).toBeVisible()
})

test('a person is told that the Village is loading and, when it could not be loaded, tries again', async ({
  page
}) => {
  const releaseVillage = await holdBackFailingVillage(page)
  await page.goto('/village')
  await logInThroughFake(page)

  await expect(page.getByRole('main').getByRole('status')).toHaveText(
    'Loading the Village'
  )
  await expect(page.locator('alx-village .skyline')).toBeVisible()
  releaseVillage()

  await expect(
    page.getByRole('heading', {
      name: 'The Village could not be loaded',
      exact: true
    })
  ).toBeVisible()
  await expect(
    page.getByText('Alexandria can’t be reached right now. Nothing is lost.', {
      exact: true
    })
  ).toBeVisible()
  await serveVillage(page, {buildings: [ROADSIDE_BUILDING]})
  await page.getByRole('button', {name: 'Try again', exact: true}).click()

  await expect(page.locator('canvas[aria-hidden="true"]')).toBeVisible()
  await expect(
    page.getByRole('heading', {name: 'Village', exact: true})
  ).toBeVisible()
})

test('nothing scrolls sideways in the Village and its messages on a 320 px wide phone', async ({
  page
}) => {
  await page.setViewportSize({width: 320, height: 640})
  const {canvas} = await openVillageWithRoad(page, 'busy-road')
  const expectNoSidewaysScroll = () =>
    expect
      .poll(() =>
        page.evaluate(
          () =>
            document.documentElement.scrollWidth -
            document.documentElement.clientWidth
        )
      )
      .toBe(0)

  await expect(canvas).toBeVisible()
  await expectNoSidewaysScroll()
  await expect(
    page.getByRole('button', {name: 'Show the whole Village', exact: true})
  ).toBeInViewport({ratio: 1})

  const letVillageFail = await holdBackFailingVillage(page)
  letVillageFail()
  await page.reload()
  await expect(
    page.getByRole('heading', {
      name: 'The Village could not be loaded',
      exact: true
    })
  ).toBeVisible()
  await expectNoSidewaysScroll()
})

const ROADSIDE_BUILDING = buildVillageBuilding({
  ideaId: 'roadside',
  position: {x: 0, z: -3},
  title: `${KETTLE_TITLE} by the road`
})

// The road is too short for decorations.
async function openVillageWithRoad(page: Page, roadStage: RoadStage) {
  await serveVillage(page, {
    buildings: [ROADSIDE_BUILDING],
    paths: [{from: {x: -1.75, z: 0}, to: {x: 1.75, z: 0}}],
    roadStage
  })
  const countDraws = await trackVillageDrawing(page)
  await page.goto('/village')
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
