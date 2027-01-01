import {getIdeaList} from './get-idea-list.ts'
import {expect} from '@playwright/test'
import {test} from './test.ts'
import {createAuthorizationRequest} from './create-authorization-request.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {getAddMore} from './get-add-more.ts'
import {KETTLE_ASSUMPTION} from './kettle-assumption.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureRichIdea} from './log-in-and-capture-rich-idea.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {openCapture} from './open-capture.ts'
import {randomSuffix} from './random-suffix.ts'
import {getAccountButton} from './get-account-button.ts'
import {logOut} from './log-out.ts'
import {openAccountMenu} from './open-account-menu.ts'
import {openMerge} from './open-merge.ts'
import {openAddProblem} from './open-add-problem.ts'
import {openScreen} from './open-screen.ts'
import {openVillageWithParkedCars} from './open-village-with-parked-cars.ts'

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
  await expect(getIdeaList(page)).toBeVisible()
  await page.evaluate(() => document.fonts.ready)

  const loaded = await page.evaluate(() =>
    [...document.fonts]
      .filter((font) => font.status === 'loaded')
      .map((font) => font.family.replaceAll(/["']/g, ''))
  )
  expect([...new Set(loaded)]).toEqual(['Figtree Variable'])
  expect([...fontOrigins]).toEqual([new URL(page.url()).origin])
})

test('the header names the current page to a screen reader', async ({page}) => {
  await logInAndOpenIdeas(page)
  const navigation = page.getByRole('navigation', {name: 'Main', exact: true})
  const current = navigation.getByRole('link', {name: 'Ideas', exact: true})
  const other = navigation.getByRole('link', {name: 'Problems', exact: true})

  await expect(current).toHaveAttribute('aria-current', 'page')
  await expect(other).not.toHaveAttribute('aria-current')

  await other.click()
  await expect(other).toHaveAttribute('aria-current', 'page')
  await expect(current).not.toHaveAttribute('aria-current')

  await page.goto('/problems/gone')
  await expect(other).toHaveAttribute('aria-current', 'page')
  await expect(current).not.toHaveAttribute('aria-current')

  await page.goto('/ideas/gone')
  await expect(
    page.getByRole('link', {name: 'Back to the Ideas', exact: true})
  ).toBeVisible()
  await expect(current).not.toHaveAttribute('aria-current')
})

test('content is at most 1240 px wide on a wide screen', async ({page}) => {
  await page.setViewportSize({width: 1920, height: 1080})
  await logInAndOpenIdeas(page)
  await expect(getIdeaList(page)).toBeVisible()

  const viewport = page.viewportSize()?.width ?? 0
  const leftEdge = (viewport - PAGE_WIDTH) / 2
  const main = await page.getByRole('main').boundingBox()
  expect(main?.width).toBeLessThanOrEqual(PAGE_WIDTH)
  const banner = page.getByRole('banner')
  const first = await banner
    .getByRole('link', {name: 'Alexandria', exact: true})
    .boundingBox()
  const last = await getAccountButton(page).boundingBox()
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

  const ideaUrl = page.url()
  await page.setViewportSize(NARROWEST_PHONE)
  await expectNoSidewaysScroll(page)
  await openAccountMenu(page)
  await expectNoSidewaysScroll(page)
  await page.keyboard.press('Escape')
  await openAddProblem(page)
  await expectNoSidewaysScroll(page)
  await page.keyboard.press('Escape')

  for (const name of ['Ideas', 'Problems', 'Proposals'] as const) {
    await openScreen(page, name)
    await expect(
      name === 'Ideas'
        ? getIdeaList(page)
        : page.getByRole('heading', {name, level: 1, exact: true})
    ).toBeVisible()
    await expectNoSidewaysScroll(page)
  }
  await openVillageWithParkedCars(page)
  await expect(
    page.getByRole('heading', {name: 'Village', level: 1, exact: true})
  ).toBeVisible()
  await expectNoSidewaysScroll(page)

  await openScreen(page, 'Problems')
  await page
    .getByRole('list', {name: 'Problems', exact: true})
    .getByRole('link', {name: problem, exact: true})
    .click()
  await expect(
    page.getByRole('heading', {name: problem, exact: true})
  ).toBeVisible()
  await expectNoSidewaysScroll(page)

  await openScreen(page, 'Ideas')
  const form = await openCapture(page)
  await getAddMore(form).click()
  await page.getByRole('button', {name: 'Add a Question', exact: true}).click()
  await page.getByLabel('Question 1', {exact: true}).fill(KETTLE_QUESTION)
  await page
    .getByRole('button', {name: 'Add an Assumption', exact: true})
    .click()
  await page.getByLabel('Assumption 1', {exact: true}).fill(KETTLE_ASSUMPTION)
  await expectNoSidewaysScroll(page)
  await form.getByRole('button', {name: 'Cancel', exact: true}).click()

  await page.goto(ideaUrl)
  await openMerge(page)
  await expectNoSidewaysScroll(page)

  await page.goto((await createAuthorizationRequest(request)).url)
  await expect(
    page.getByRole('heading', {name: 'Connect E2E Agent?', exact: true})
  ).toBeVisible()
  await expectNoSidewaysScroll(page)

  await page.goto('/ideas')
  await logOut(page)
  await expect(
    page.getByRole('link', {name: 'Log in with GitHub', exact: true})
  ).toBeVisible()
  await expectNoSidewaysScroll(page)
})
