import {expect, test} from '@playwright/test'
import {disableWebGl} from './disable-web-gl.ts'
import {logInThroughFake} from './log-in.ts'
import {buildVillageBuilding} from './build-village-building.ts'
import {serveVillage} from './serve-village.ts'

test('the root opens the Village, and the skip link is the first tab stop and goes to the list', async ({
  page
}) => {
  await serveVillage(page, {buildings: [buildVillageBuilding()]})
  await page.goto('/')
  await logInThroughFake(page)
  await expect(page).toHaveURL('/village')
  await expect(page.locator('canvas[aria-hidden="true"]')).toBeVisible()

  await page.keyboard.press('Tab')
  const skipLink = page.getByRole('link', {
    name: 'Skip to list view',
    exact: true
  })
  await expect(skipLink).toBeFocused()
  await expect(skipLink).toBeInViewport({ratio: 1})
  await page.keyboard.press('Enter')

  await expect(page).toHaveURL('/ideas')
  await expect(
    page.getByRole('heading', {name: 'Ideas', exact: true})
  ).toBeVisible()
  await page.keyboard.press('Tab')
  await expect(
    page
      .getByRole('region', {name: 'Capture an Idea', exact: true})
      .getByLabel('Title', {exact: true})
  ).toBeFocused()

  await page.goto('/')
  await expect(page).toHaveURL('/ideas')
})

test('a person moves through the Village with the keyboard without the canvas taking the focus', async ({
  page
}) => {
  await serveVillage(page, {buildings: [buildVillageBuilding()]})
  await page.goto('/')
  await logInThroughFake(page)
  await expect(page.locator('canvas[aria-hidden="true"]')).toBeVisible()

  await page.getByRole('button', {name: 'Zoom in', exact: true}).focus()
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('button', {name: 'Zoom out', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Tab')
  const showWhole = page.getByRole('button', {
    name: 'Show the whole Village',
    exact: true
  })
  await expect(showWhole).toBeFocused()
  await page.keyboard.press('Tab')

  await expect(showWhole).not.toBeFocused()
  await expect(page.locator('alx-village-scene :focus')).toHaveCount(0)
})

test('the chosen view is remembered on reload', async ({page}) => {
  await page.goto('/')
  await logInThroughFake(page)
  await expect(page).toHaveURL('/village')
  const navigation = page.getByRole('navigation', {name: 'Main', exact: true})

  await navigation.getByRole('link', {name: 'Ideas', exact: true}).click()
  await expect(page).toHaveURL('/ideas')
  await page.reload()
  await expect(page).toHaveURL('/ideas')
  await page.goto('/')
  await expect(page).toHaveURL('/ideas')

  await navigation.getByRole('link', {name: 'Village', exact: true}).click()
  await expect(page).toHaveURL('/village')
  await page.goto('/')
  await expect(page).toHaveURL('/village')
})

test('an unknown URL opens the remembered view without its query', async ({
  page
}) => {
  await serveVillage(page, {buildings: [buildVillageBuilding()]})
  await page.goto('/')
  await logInThroughFake(page)
  await expect(page).toHaveURL('/village')

  await page.goto('/nope?a=1')
  await expect(page).toHaveURL('/village')
  await expect(page.locator('canvas[aria-hidden="true"]')).toBeVisible()

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Ideas', exact: true})
    .click()
  await expect(page).toHaveURL('/ideas')

  await page.goto('/nope?a=1')
  await expect(page).toHaveURL('/ideas')
  await expect(
    page.getByRole('heading', {name: 'Ideas', exact: true})
  ).toBeVisible()
})

test('without WebGL the Village says why it can’t be drawn and leads to the list of Ideas', async ({
  page
}) => {
  await disableWebGl(page)
  await page.goto('/')
  await logInThroughFake(page)

  await expect(page).toHaveURL('/village')
  await expect(
    page.getByRole('heading', {
      name: 'This browser can’t draw the Village',
      exact: true
    })
  ).toBeVisible()
  await expect(
    page.getByText(
      'It needs 3D graphics (WebGL), which are missing or turned off here. All your Ideas are in the list.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)

  await page
    .getByRole('link', {name: 'Open the list of Ideas', exact: true})
    .click()

  await expect(page).toHaveURL('/ideas')
  await expect(
    page.getByRole('heading', {name: 'Ideas', exact: true})
  ).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await page.goto('/')
  await expect(page).toHaveURL('/ideas')
})
