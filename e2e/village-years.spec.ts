import {type Page, expect} from '@playwright/test'
import {test} from './test.ts'
import {buildGrownVillageIdea} from './build-grown-village-idea.ts'
import {buildVillageBuilding} from './build-village-building.ts'
import {buildVillageContribution} from './build-village-contribution.ts'
import {buildVillageIdea} from './build-village-idea.ts'
import {fillCaptureForm} from './fill-capture-form.ts'
import {getVillageCard} from './get-village-card.ts'
import {getVillageSign} from './get-village-sign.ts'
import {getVillageTimeline} from './get-village-timeline.ts'
import {hoverVillageBuilding} from './hover-village-building.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {locateVillageBuilding} from './locate-village-building.ts'
import {logInThroughFake} from './log-in.ts'
import {openCapture} from './open-capture.ts'
import {randomSuffix} from './random-suffix.ts'
import {selectVillageBuilding} from './select-village-building.ts'
import {serveVillage} from './serve-village.ts'

const COLD_TEA = {
  problemId: 'cold-tea',
  title: 'Tea gets cold',
  position: {x: 0, z: 0}
}
const KETTLE = buildVillageBuilding({
  title: 'Singing kettle',
  form: 'construction-site',
  homeProblemId: COLD_TEA.problemId
})
const TEAPOT = buildVillageBuilding({
  ideaId: 'teapot',
  title: 'Quiet teapot',
  position: {x: 6, z: 0}
})
const GROWN_VILLAGE = [
  buildGrownVillageIdea(KETTLE, {captured: 20, explored: 10}),
  buildVillageIdea(TEAPOT, {
    contributions: [
      buildVillageContribution({kind: 'captured', body: 'Tea for two'}, 30)
    ]
  })
]
const PHONE = {width: 390, height: 844}
const PHONE_HELD_SIDEWAYS = {width: 844, height: 390}

const getSlider = (page: Page) =>
  getVillageTimeline(page).getByRole('slider', {name: 'Date', exact: true})
const getButton = (page: Page, name: string) =>
  getVillageTimeline(page).getByRole('button', {name, exact: true})

async function goBackDays(page: Page, days: number): Promise<void> {
  await getSlider(page).focus()
  for (let day = 0; day < days; day++) await page.keyboard.press('ArrowLeft')
}

function formatDaysAgo(
  daysAgo: number,
  parts: Intl.DateTimeFormatOptions = {}
): string {
  const date = new Date()
  date.setDate(date.getDate() - daysAgo)
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    ...parts
  })
}

async function openGrownVillage(page: Page): Promise<void> {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await serveVillage(
    page,
    {neighbourhoods: [COLD_TEA], buildings: [KETTLE, TEAPOT]},
    GROWN_VILLAGE
  )
  await page.goto('/village')
  await logInThroughFake(page)
  await expect(getVillageTimeline(page)).toBeVisible()
}

test('a person goes back day by day with the arrow keys, sees what stood then, and returns to today', async ({
  page
}) => {
  await openGrownVillage(page)
  const timeline = getVillageTimeline(page)
  const pins = page.locator('.pins .pin')
  await expect(timeline.getByText('Today', {exact: true})).toBeVisible()
  await expect(timeline.getByText('needs you', {exact: true})).toBeVisible()
  await expect(pins).toHaveCount(1)
  await expect(getButton(page, 'Back to today')).toHaveCount(0)

  await goBackDays(page, 10)

  await expect(
    timeline.getByText(formatDaysAgo(10, {year: 'numeric'}), {exact: true})
  ).toBeVisible()
  await expect(
    timeline.getByText(`${KETTLE.title} became Explored`, {exact: true})
  ).toBeVisible()
  await expect(pins).toHaveCount(0)
  await expect(timeline.getByText('needs you', {exact: true})).toHaveCount(0)

  await goBackDays(page, 1)
  await expect(getSlider(page)).toHaveAttribute(
    'aria-valuetext',
    new RegExp(`Last: ${KETTLE.title} was captured, ${formatDaysAgo(20)}`)
  )
  await hoverVillageBuilding(page, KETTLE.ideaId)
  await expect(page.getByText('Spark, Software', {exact: true})).toBeVisible()
  await expect(getVillageSign(page, COLD_TEA.title)).toHaveCount(1)

  await page.mouse.move(0, 0)
  await goBackDays(page, 10)
  await expect(getVillageSign(page, COLD_TEA.title)).toHaveCount(0)
  await expect.poll(() => locateVillageBuilding(page, KETTLE.ideaId)).toBeNull()
  await expect
    .poll(() => locateVillageBuilding(page, TEAPOT.ideaId))
    .not.toBeNull()

  await page.keyboard.press('Home')
  await expect(
    timeline.getByText(formatDaysAgo(30, {year: 'numeric'}), {exact: true})
  ).toBeVisible()

  await getButton(page, 'Back to today').press('Enter')
  await expect(timeline.getByText('Today', {exact: true})).toBeVisible()
  await expect(getSlider(page)).toBeFocused()
  await expect(pins).toHaveCount(1)
})

test('the days go by only once a person plays them, and stop when paused', async ({
  page
}) => {
  await openGrownVillage(page)
  const timeline = getVillageTimeline(page)
  const readDay = async () => Number(await getSlider(page).inputValue())
  const today = await readDay()

  await getButton(page, 'Watch the Village grow').click()
  await expect.poll(readDay).toBeLessThan(today - 20)
  const early = await readDay()
  await expect.poll(readDay).toBeGreaterThan(early)
  await getButton(page, 'Pause').click()

  await expect(getButton(page, 'Watch the Village grow')).toBeVisible()
  const paused = await readDay()
  await expect(timeline.getByText('Today', {exact: true})).toHaveCount(0)
  // eslint-disable-next-line no-restricted-syntax -- nothing may happen for longer than a day takes to go by
  await page.waitForTimeout(700)
  expect(await readDay()).toBe(paused)
})

test('the card says what an Idea was then, leaves before its Building stands, and is there again after coming back from the Idea', async ({
  page
}) => {
  await openGrownVillage(page)
  const card = await selectVillageBuilding(page, KETTLE)
  await expect(
    card.getByText('Can move to Shaped', {exact: true})
  ).toBeVisible()

  await goBackDays(page, 25)
  await expect(card).toBeHidden()
  await getSlider(page).press('ArrowRight')
  for (let day = 0; day < 9; day++) {
    await getSlider(page).press('ArrowRight')
  }

  await expect(card).toBeVisible()
  await expect(
    card.getByText('Spark then, Explored today', {exact: true})
  ).toBeVisible()
  await expect(card.getByText('Can move to Shaped', {exact: true})).toHaveCount(
    0
  )

  const day = await getSlider(page).inputValue()
  await card.getByRole('link', {name: 'Open the Idea', exact: true}).click()
  await expect(page).toHaveURL(`/ideas/${KETTLE.ideaId}?from=village`)
  await page.goBack()
  await expect(getSlider(page)).toHaveValue(day)
  await expect(card.getByText('Spark then', {exact: true})).toBeVisible()
})

test('a Village in which everything was captured today has no timeline', async ({
  page
}) => {
  await serveVillage(page, {buildings: [TEAPOT]}, [
    buildVillageIdea(TEAPOT, {
      contributions: [
        buildVillageContribution({kind: 'captured', body: 'Tea for two'})
      ]
    })
  ])
  await page.goto('/village')
  await logInThroughFake(page)

  await hoverVillageBuilding(page, TEAPOT.ideaId)
  await expect(getVillageTimeline(page)).toHaveCount(0)
})

test('on the phone the card stands above the timeline, which gives way on little height', async ({
  page
}) => {
  await page.setViewportSize(PHONE)
  await openGrownVillage(page)
  const card = await selectVillageBuilding(page, TEAPOT)

  await expect(async () => {
    const cardBox = await card.boundingBox()
    const timelineBox = await getVillageTimeline(page).boundingBox()
    expect((cardBox?.y ?? 0) + (cardBox?.height ?? 0)).toBe(
      (timelineBox?.y ?? 0) - 8
    )
    expect((timelineBox?.y ?? 0) + (timelineBox?.height ?? 0)).toBe(
      PHONE.height - 10
    )
  }).toPass()

  await page.setViewportSize(PHONE_HELD_SIDEWAYS)
  await expect(getVillageTimeline(page)).toBeHidden()
  await getVillageCard(page, TEAPOT.title)
    .getByRole('button', {name: 'Close', exact: true})
    .click()
  await expect(getVillageTimeline(page)).toBeVisible()
})

test('the whole Village stays clear of the timeline', async ({page}) => {
  await openGrownVillage(page)
  const front = {...TEAPOT, position: {x: 0, z: 60}}
  await serveVillage(
    page,
    {
      buildings: [
        KETTLE,
        front,
        {...TEAPOT, ideaId: 'back', position: {x: 0, z: -60}}
      ]
    },
    [
      ...GROWN_VILLAGE,
      buildVillageIdea({...TEAPOT, ideaId: 'back', title: 'Back teapot'})
    ]
  )
  await page.reload()

  const building = await hoverVillageBuilding(page, front.ideaId)
  const timelineBox = await getVillageTimeline(page).boundingBox()

  expect(building.y).toBeLessThan(timelineBox?.y ?? 0)
})

test('an Idea captured while the past is shown stands there today, with the message above the timeline', async ({
  page
}) => {
  await openGrownVillage(page)
  await goBackDays(page, 15)
  await page.unroute('**/api/ideas')
  const title = `${KETTLE_TITLE} ${randomSuffix()}`
  const form = await openCapture(page)
  await fillCaptureForm(form, {title, coreStatement: KETTLE_STATEMENT})
  const brick = {...TEAPOT, ideaId: 'brick', title, position: {x: 0, z: 6}}
  await serveVillage(page, {buildings: [KETTLE, TEAPOT, brick]}, [
    ...GROWN_VILLAGE,
    buildVillageIdea(brick)
  ])

  await form.getByRole('button', {name: 'Capture', exact: true}).click()

  await expect(form).toBeHidden()
  const timeline = getVillageTimeline(page)
  await expect(timeline.getByText('Today', {exact: true})).toBeVisible()
  await hoverVillageBuilding(page, brick.ideaId)
  const dismiss = page.locator('alx-message').getByRole('button').last()
  await expect(dismiss).toBeVisible()
  const messageBox = await dismiss.boundingBox()
  const timelineBox = await timeline.boundingBox()
  expect((messageBox?.y ?? Infinity) + (messageBox?.height ?? 0)).toBeLessThan(
    timelineBox?.y ?? 0
  )
})
