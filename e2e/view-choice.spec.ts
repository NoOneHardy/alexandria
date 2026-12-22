import {expect, test} from '@playwright/test'
import {disableWebGl} from './disable-web-gl.ts'
import {logInThroughFake} from './log-in.ts'

test('the root opens the Village, and the skip link is the first tab stop and goes to the list', async ({
  page
}) => {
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
  await page.goto('/')
  await logInThroughFake(page)
  await expect(page.locator('canvas[aria-hidden="true"]')).toBeVisible()

  const listLink = page.getByRole('link', {name: 'list of Ideas', exact: true})
  await listLink.focus()
  await page.keyboard.press('Tab')

  await expect(listLink).not.toBeFocused()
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

test('without WebGL the root falls back to the list and says why', async ({
  page
}) => {
  await disableWebGl(page)
  await page.goto('/')
  await logInThroughFake(page)

  await expect(page).toHaveURL('/ideas')
  await expect(page.getByRole('alert')).toHaveText(
    "This browser can't show the Village because WebGL isn't available. Here is the list of your Ideas instead."
  )

  const navigation = page.getByRole('navigation', {name: 'Main', exact: true})
  await navigation.getByRole('link', {name: 'Problems', exact: true}).click()
  await expect(page).toHaveURL('/problems')
  await navigation.getByRole('link', {name: 'Ideas', exact: true}).click()
  await expect(
    page.getByRole('heading', {name: 'Ideas', exact: true})
  ).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)

  await navigation.getByRole('link', {name: 'Village', exact: true}).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page).toHaveURL('/ideas')
})
