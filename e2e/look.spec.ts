import {expect, test} from '@playwright/test'
import {createAuthorizationRequest} from './create-authorization-request.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {KETTLE_ASSUMPTION} from './kettle-assumption.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureRichIdea} from './log-in-and-capture-rich-idea.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {openCapture} from './open-capture.ts'
import {randomSuffix} from './random-suffix.ts'

const PAGE_WIDTH = 1240
const NARROWEST_PHONE = {width: 320, height: 640}

test('every text is set in Figtree, which the app serves itself', async ({
  page
}) => {
  const fontOrigins = new Set<string>()
  page.on('request', (request) => {
    if (request.resourceType() === 'font') {
      fontOrigins.add(new URL(request.url()).origin)
    }
  })
  await logInAndOpenIdeas(page)
  await expect(
    page.getByRole('heading', {name: 'Ideas', exact: true})
  ).toBeVisible()
  await page.evaluate(() => document.fonts.ready)

  const loaded = await page.evaluate(() =>
    [...document.fonts]
      .filter((font) => font.status === 'loaded')
      .map((font) => font.family.replaceAll(/["']/g, ''))
  )
  expect([...new Set(loaded)]).toEqual(['Figtree Variable'])
  expect([...fontOrigins]).toEqual([new URL(page.url()).origin])
})

test('the header marks the current page by more than its colour', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  const navigation = page.getByRole('navigation', {name: 'Main', exact: true})
  const current = navigation.getByRole('link', {name: 'Ideas', exact: true})
  const other = navigation.getByRole('link', {name: 'Problems', exact: true})

  await expect(current).toHaveAttribute('aria-current', 'page')
  await expect(current).toHaveCSS('text-decoration-line', 'underline')
  await expect(other).toHaveCSS('text-decoration-line', 'none')
})

test('content is at most 1240 px wide on a wide screen', async ({page}) => {
  await page.setViewportSize({width: 1920, height: 1080})
  await logInAndOpenIdeas(page)
  await expect(
    page.getByRole('heading', {name: 'Ideas', exact: true})
  ).toBeVisible()

  const viewport = page.viewportSize()?.width ?? 0
  const leftEdge = (viewport - PAGE_WIDTH) / 2
  const main = await page.getByRole('main').boundingBox()
  expect(main?.width).toBeLessThanOrEqual(PAGE_WIDTH)
  const banner = page.getByRole('banner')
  const first = await banner
    .getByRole('heading', {name: 'Alexandria', exact: true})
    .boundingBox()
  const last = await banner
    .getByRole('button', {name: 'Log out', exact: true})
    .boundingBox()
  expect(first?.x).toBeGreaterThanOrEqual(leftEdge)
  expect((last?.x ?? 0) + (last?.width ?? 0)).toBeLessThanOrEqual(
    leftEdge + PAGE_WIDTH
  )
})

test('nothing scrolls sideways on a 320 px wide phone', async ({
  page,
  request
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  await logInAndCaptureRichIdea(page, {title, idea: KETTLE_STATEMENT, problem})
  await expect(
    page.getByRole('heading', {name: title, exact: true})
  ).toBeVisible()

  await page.setViewportSize(NARROWEST_PHONE)
  await expectNoSidewaysScroll(page)

  const navigation = page.getByRole('navigation', {name: 'Main', exact: true})
  for (const name of ['Ideas', 'Problems', 'Proposals', 'Village']) {
    await navigation.getByRole('link', {name, exact: true}).click()
    await expect(
      page.getByRole('heading', {name, level: 1, exact: true})
    ).toBeVisible()
    await expectNoSidewaysScroll(page)
  }

  await navigation.getByRole('link', {name: 'Problems', exact: true}).click()
  await page
    .getByRole('list', {name: 'Problems', exact: true})
    .getByRole('link', {name: problem, exact: true})
    .click()
  await expect(
    page.getByRole('heading', {name: problem, exact: true})
  ).toBeVisible()
  await expectNoSidewaysScroll(page)

  await navigation.getByRole('link', {name: 'Ideas', exact: true}).click()
  const form = await openCapture(page)
  await form.getByRole('button', {name: 'Add more', exact: true}).click()
  await page.getByRole('button', {name: 'Add a Question', exact: true}).click()
  await page.getByLabel('Question 1', {exact: true}).fill(KETTLE_QUESTION)
  await page
    .getByRole('button', {name: 'Add an Assumption', exact: true})
    .click()
  await page.getByLabel('Assumption 1', {exact: true}).fill(KETTLE_ASSUMPTION)
  await expectNoSidewaysScroll(page)
  await form.getByRole('button', {name: 'Cancel', exact: true}).click()

  await page.getByRole('button', {name: 'Merge Ideas', exact: true}).click()
  await expect(
    page.getByRole('region', {name: 'Merge Ideas', exact: true})
  ).toBeVisible()
  await expectNoSidewaysScroll(page)

  await page.goto((await createAuthorizationRequest(request)).url)
  await expect(
    page.getByRole('heading', {name: 'Connect E2E Agent?', exact: true})
  ).toBeVisible()
  await expectNoSidewaysScroll(page)

  await page.goto('/ideas')
  await page.getByRole('button', {name: 'Log out', exact: true}).click()
  await expect(
    page.getByRole('link', {name: 'Log in with GitHub', exact: true})
  ).toBeVisible()
  await expectNoSidewaysScroll(page)
})
