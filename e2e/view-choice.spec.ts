import {expect, test} from '@playwright/test'
import {logInThroughFake} from './log-in.ts'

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
