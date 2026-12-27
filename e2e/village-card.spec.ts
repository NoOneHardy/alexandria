import {type Page, expect, test} from '@playwright/test'
import {TITLE_MAX_LENGTH} from '../common/src/title-max-length.ts'
import {buildRefutedVillageIdea} from './build-refuted-village-idea.ts'
import {buildVillageBuilding} from './build-village-building.ts'
import {buildVillageIdea} from './build-village-idea.ts'
import {fillCaptureForm} from './fill-capture-form.ts'
import {getVillageCard} from './get-village-card.ts'
import {hoverVillageBuilding} from './hover-village-building.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {logInThroughFake} from './log-in.ts'
import {openCapture} from './open-capture.ts'
import {openScreen} from './open-screen.ts'
import {openVillageWithOnlyBuilding} from './open-village-with-only-building.ts'
import {randomSuffix} from './random-suffix.ts'
import {selectVillageBuilding} from './select-village-building.ts'
import {serveVillage} from './serve-village.ts'

const MIDDLE = buildVillageBuilding({ideaId: 'middle', title: 'Middle kettle'})
const FAR_RIGHT = buildVillageBuilding({
  ideaId: 'far right',
  title: 'Far kettle',
  position: {x: 40, z: 0}
})
const FAR_LEFT = buildVillageBuilding({
  ideaId: 'far left',
  title: 'Left kettle',
  position: {x: -40, z: 0}
})
const WIDE_VILLAGE = {buildings: [MIDDLE, FAR_RIGHT, FAR_LEFT]}
const PHONE = {width: 390, height: 844}
const PHONE_HELD_SIDEWAYS = {width: 844, height: 390}

test('a person presses a Building, opens its Problem and its Idea from the card, and finds the same view on coming back', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem
  })
  const ideaId = new URL(page.url()).pathname.split('/').at(-1) ?? ''
  await openVillageWithOnlyBuilding(page, ideaId)
  await page.getByRole('button', {name: 'Zoom in', exact: true}).click()
  await page.getByRole('button', {name: 'Zoom out', exact: true}).click()

  const card = await selectVillageBuilding(page, {ideaId, title})

  await expect(
    card.getByRole('heading', {name: title, level: 2, exact: true})
  ).toBeVisible()
  await expect(card.getByText('Explored', {exact: true})).toBeVisible()
  await expect(card.getByText('Software', {exact: true})).toBeVisible()
  const seen = await hoverVillageBuilding(page, ideaId)

  await card.getByRole('link', {name: problem, exact: true}).click()
  await expect(page).toHaveURL(/\/problems\/[^/]+$/)
  await page.goBack()
  await expect(card).toBeVisible()
  expect(await hoverVillageBuilding(page, ideaId)).toEqual(expectAt(seen))

  await card.getByRole('link', {name: 'Open the Idea', exact: true}).click()
  await expect(
    page.getByRole('heading', {name: title, level: 1, exact: true})
  ).toBeVisible()
  await page
    .getByRole('main')
    .getByRole('link', {name: 'Village', exact: true})
    .click()
  await expect(page).toHaveURL('/village')
  await expect(card).toBeVisible()
  expect(await hoverVillageBuilding(page, ideaId)).toEqual(expectAt(seen))

  await card.getByRole('button', {name: 'Close', exact: true}).press('Enter')
  await expect(card).toBeHidden()
  await expect(
    page.getByRole('button', {name: 'Zoom in', exact: true})
  ).toBeFocused()
})

for (const {way, close} of [
  {
    way: 'Close',
    close: (page: Page) =>
      page.getByRole('button', {name: 'Close', exact: true}).click()
  },
  {way: 'Escape', close: (page: Page) => page.keyboard.press('Escape')},
  {
    way: 'a press on the ground',
    close: async (page: Page) => {
      const box = await page.locator('canvas').boundingBox()
      await page.mouse.click(
        (box?.x ?? 0) + 60,
        (box?.y ?? 0) + (box?.height ?? 0) - 40
      )
    }
  }
]) {
  test(`the view moves only for a Building the card would cover, and back with ${way}`, async ({
    page
  }) => {
    await openInventedVillage(page)
    const before = {
      middle: await hoverVillageBuilding(page, MIDDLE.ideaId),
      farRight: await hoverVillageBuilding(page, FAR_RIGHT.ideaId)
    }

    const middleCard = await selectVillageBuilding(page, MIDDLE)
    expect(await hoverVillageBuilding(page, MIDDLE.ideaId)).toEqual(
      expectAt(before.middle)
    )
    await close(page)
    await expect(middleCard).toBeHidden()

    const card = await selectVillageBuilding(page, FAR_RIGHT)
    const cardBox = await card.boundingBox()
    expect(before.farRight.x).toBeGreaterThan(cardBox?.x ?? Infinity)
    await expect
      .poll(async () => (await hoverVillageBuilding(page, FAR_RIGHT.ideaId)).x)
      .toBeLessThan(cardBox?.x ?? 0)

    await close(page)
    await expect(card).toBeHidden()
    await expect
      .poll(async () => (await hoverVillageBuilding(page, FAR_RIGHT.ideaId)).x)
      .toBeCloseTo(before.farRight.x)
  })
}

test('Escape closes what lies over the Village before the card', async ({
  page
}) => {
  await openInventedVillage(page)
  const card = await selectVillageBuilding(page, MIDDLE)
  const form = await openCapture(page)

  await page.keyboard.press('Escape')
  await expect(form).toBeHidden()
  await expect(card).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(card).toBeHidden()
})

test.describe('by touch', () => {
  test.use({hasTouch: true, viewport: PHONE})

  test('a tap beside a Building opens its card at the bottom edge, with the Building above it', async ({
    page
  }) => {
    const lowest = buildVillageBuilding({
      ideaId: 'lowest',
      title: 'Lowest kettle',
      position: {x: 0, z: 40}
    })
    await openInventedVillage(page, {
      buildings: [
        MIDDLE,
        lowest,
        {...MIDDLE, ideaId: 'highest', position: {x: 0, z: -40}}
      ]
    })
    const building = await hoverVillageBuilding(page, lowest.ideaId)

    await page.touchscreen.tap(building.x + 15, building.y)

    const card = getVillageCard(page, lowest.title)
    await expect(card).toBeVisible()
    await expect(page.locator('.hover-text')).toBeHidden()
    const box = await card.boundingBox()
    expect(box).toMatchObject({x: 10, width: PHONE.width - 20})
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBe(PHONE.height - 10)
    await expect
      .poll(async () => (await hoverVillageBuilding(page, lowest.ideaId)).y)
      .toBeLessThan(box?.y ?? 0)
  })
})

test('the card stands at the side of a phone held sideways, however long the Title is', async ({
  page
}) => {
  await page.setViewportSize(PHONE_HELD_SIDEWAYS)
  const wordy = {
    ...MIDDLE,
    title: KETTLE_TITLE.padEnd(TITLE_MAX_LENGTH, ' and pot')
  }
  await openInventedVillage(page, {buildings: [wordy, FAR_LEFT]})

  const card = await selectVillageBuilding(page, wordy)

  const box = await card.boundingBox()
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBe(PHONE_HELD_SIDEWAYS.width - 10)
  expect(box?.width).toBe(280)
  const open = card.getByRole('link', {name: 'Open the Idea', exact: true})
  await open.scrollIntoViewIfNeeded()
  await expect(open).toBeInViewport({ratio: 1})
})

test('a green pin marks the Buildings whose Idea needs the person, and leads to the reason', async ({
  page
}) => {
  await openInventedVillage(page, WIDE_VILLAGE, [
    buildVillageIdea(MIDDLE, {missingRequirements: []}),
    buildVillageIdea(FAR_LEFT),
    buildRefutedVillageIdea(FAR_RIGHT)
  ])
  const pins = page.locator('.pin')
  await expect(pins).toHaveCount(2)

  await hoverVillageBuilding(page, MIDDLE.ideaId)
  await expect(
    page.getByText('Spark, Software. Can move to Explored', {exact: true})
  ).toBeVisible()
  await hoverVillageBuilding(page, FAR_LEFT.ideaId)
  await expect(page.getByText('Spark, Software', {exact: true})).toBeVisible()

  const pin = await pins.first().boundingBox()
  await page.mouse.click(
    (pin?.x ?? 0) + (pin?.width ?? 0) / 2,
    (pin?.y ?? 0) + 4
  )
  const card = getVillageCard(page, MIDDLE.title)
  await expect(card).toBeVisible()
  await expect(
    card.getByText('Can move to Explored', {exact: true})
  ).toBeVisible()
  await expect(page.locator('.hover-text')).toBeHidden()
  await expect(
    card.getByText('In the Brickyard, no Problem yet', {exact: true})
  ).toBeVisible()

  const refutedCard = await selectVillageBuilding(page, FAR_RIGHT)
  await expect(
    refutedCard.getByText('Assumption Refuted', {exact: true})
  ).toBeVisible()
})

test('a note says that Ideas with a Proposal are not marked until the Proposals can be loaded', async ({
  page
}) => {
  await serveVillage(page, WIDE_VILLAGE)
  await page.route('**/api/proposals*', (route) =>
    route.fulfill({status: 503, json: {}})
  )
  await page.goto('/village')
  await logInThroughFake(page)
  const note = page.getByText(
    'The Proposals could not be loaded, so Ideas with one are not marked.',
    {exact: true}
  )
  await expect(note).toBeVisible()
  await expect(page.locator('canvas')).toBeVisible()

  await page.unroute('**/api/proposals*')
  await page.getByRole('button', {name: 'Try again', exact: true}).click()

  await expect(note).toBeHidden()
})

test('the card closes with a note once an Agent has deleted the selected Idea', async ({
  page
}) => {
  await openInventedVillage(page)
  const card = await selectVillageBuilding(page, MIDDLE)
  await openScreen(page, 'Problems')
  await expect(page).toHaveURL('/problems')
  await serveVillage(page, {buildings: [FAR_LEFT, FAR_RIGHT]})

  await openScreen(page, 'Village')

  const note = page.getByText(
    `“${MIDDLE.title}” was deleted, so its Building is gone.`,
    {exact: true}
  )
  await expect(note).toBeVisible()
  await expect(card).toBeHidden()

  await page.getByRole('button', {name: 'Close', exact: true}).click()
  await expect(note).toBeHidden()
})

test('an Idea captured over the Village stands there as its Brick, and the view stays', async ({
  page
}) => {
  await openInventedVillage(page)
  await page.getByRole('button', {name: 'Zoom in', exact: true}).click()
  const before = await hoverVillageBuilding(page, MIDDLE.ideaId)
  await page.unroute('**/api/ideas')
  const title = `${KETTLE_TITLE} ${randomSuffix()}`
  const form = await openCapture(page)
  await fillCaptureForm(form, {title, coreStatement: KETTLE_STATEMENT})
  const brick = {...FAR_LEFT, title, position: {x: 4, z: 0}}
  await serveVillage(page, {buildings: [MIDDLE, FAR_RIGHT, brick]})

  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(form).toBeHidden()
  await hoverVillageBuilding(page, brick.ideaId)
  await expect(page.getByText(title, {exact: true}).first()).toBeVisible()
  expect(await hoverVillageBuilding(page, MIDDLE.ideaId)).toEqual(
    expectAt(before)
  )
})

// The same view may put a Building a rounding error away from where it stood.
function expectAt({x, y}: {x: number; y: number}) {
  return {x: expect.closeTo(x), y: expect.closeTo(y)}
}

async function openInventedVillage(
  page: Page,
  plan: Parameters<typeof serveVillage>[1] = WIDE_VILLAGE,
  ideas?: Parameters<typeof serveVillage>[2]
): Promise<void> {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await serveVillage(page, plan, ideas)
  await page.goto('/village')
  await logInThroughFake(page)
}
