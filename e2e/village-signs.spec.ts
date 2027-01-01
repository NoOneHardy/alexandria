import {type Locator, type Page, expect} from '@playwright/test'
import {test} from './test.ts'
import {TITLE_MAX_LENGTH} from '../common/src/title-max-length.ts'
import {buildCrowdedVillage} from './build-crowded-village.ts'
import {buildVillageBuilding} from './build-village-building.ts'
import {getVillageCard} from './get-village-card.ts'
import {getVillageSign} from './get-village-sign.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {logInThroughFake} from './log-in.ts'
import {selectVillageBuilding} from './select-village-building.ts'
import {serveVillage} from './serve-village.ts'

const LOOSE = buildVillageBuilding({position: {x: 0, z: -9}})
const LONG_TITLE = 'Nobody knows when the kettle is ready '
  .repeat(2)
  .slice(0, TITLE_MAX_LENGTH)
  .trim()
const PHONE = {width: 390, height: 844}

test('a sign turns solid under the mouse and opens its Problem, and the one of the Brickyard only names it', async ({
  page
}) => {
  await openVillageWithSigns(page)
  const sign = getVillageSign(page, KETTLE_PROBLEM_TITLE)
  const brickyard = getVillageSign(page, 'Brickyard')
  await expectSeeThrough(sign)

  await brickyard.hover()
  await expectSolid(brickyard)
  await brickyard.click()
  await expect(page).toHaveURL('/village')

  await sign.hover()
  await expectSolid(sign)
  await expectSeeThrough(brickyard)
  await sign.click()
  await expect(page).toHaveURL('/problems/home')

  await page.goBack()
  await expect(sign).toBeVisible()
})

test('a sign shortens a long Title and shows all of it once it is solid', async ({
  page
}) => {
  await openVillageWithSigns(page, LONG_TITLE)
  const sign = getVillageSign(page, LONG_TITLE)
  const name = sign.locator('.name')
  const isCut = () =>
    name.evaluate(({scrollWidth, clientWidth}) => scrollWidth > clientWidth)
  await expect(name).toHaveCSS('text-overflow', 'ellipsis')
  await expect.poll(isCut).toBe(true)

  await sign.hover()

  await expectSolid(sign)
  expect(await isCut()).toBe(false)
  await expect(sign).toBeInViewport({ratio: 1})
})

test('a sign without room for its name is a small one that shows the name under the mouse', async ({
  page
}) => {
  await openVillage(page, buildCrowdedVillage(KETTLE_PROBLEM_TITLE))
  const sign = getVillageSign(page, KETTLE_PROBLEM_TITLE)
  const name = sign.locator('.name')
  await expect(sign.locator('svg')).toBeVisible()
  await expect(name).toBeHidden()

  await sign.hover()

  await expect(name).toBeVisible()
  await expect(sign.locator('svg')).toBeHidden()
})

test.describe('by touch', () => {
  test.use({hasTouch: true, viewport: PHONE})

  test('the first tap turns a sign solid, a tap on the ground turns it back, and the second tap in a row opens the Problem', async ({
    page
  }) => {
    await openVillageWithSigns(page)
    const card = getVillageCard(page, LOOSE.title)
    await selectVillageBuilding(page, LOOSE)
    const sign = getVillageSign(page, KETTLE_PROBLEM_TITLE)

    await sign.tap()
    await expectSolid(sign)
    await expect(page).toHaveURL('/village')

    await page.touchscreen.tap(20, 200)
    await expectSeeThrough(sign)
    await expect(card).toBeVisible()

    await sign.tap()
    await expectSolid(sign)
    await expect(page).toHaveURL('/village')
    await sign.tap()
    await expect(page).toHaveURL('/problems/home')
  })
})

async function openVillageWithSigns(
  page: Page,
  title: string = KETTLE_PROBLEM_TITLE
): Promise<void> {
  await openVillage(page, {
    neighbourhoods: [{problemId: 'home', title, position: {x: 0, z: 0}}],
    buildings: [
      LOOSE,
      buildVillageBuilding({
        ideaId: 'home',
        title: 'Kettle at home',
        homeProblemId: 'home'
      })
    ]
  })
}

async function openVillage(
  page: Page,
  plan: Parameters<typeof serveVillage>[1]
): Promise<void> {
  await serveVillage(page, plan)
  await page.goto('/village')
  await logInThroughFake(page)
}

async function expectSolid(sign: Locator): Promise<void> {
  await expect(sign).toHaveCSS('box-shadow', /30px/)
  await expect(sign.locator('.name')).toHaveCSS('opacity', '1')
}

async function expectSeeThrough(sign: Locator): Promise<void> {
  await expect(sign).toBeVisible()
  await expect(sign).toHaveCSS('box-shadow', 'none')
  await expect(sign.locator('.name')).toHaveCSS('opacity', '0.72')
}
