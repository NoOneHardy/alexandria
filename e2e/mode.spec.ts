import {expect} from '@playwright/test'
import {test} from './test.ts'
import {logInThroughFake} from './log-in.ts'

for (const [scheme, other] of [
  ['dark', 'light'],
  ['light', 'dark']
] as const) {
  test(`the first visit follows a ${scheme} system setting`, async ({page}) => {
    await page.emulateMedia({colorScheme: scheme})
    await page.goto('/login')
    await logInThroughFake(page)

    await expect(
      page.getByRole('button', {name: `Switch to ${other} mode`, exact: true})
    ).toBeVisible()
  })
}

test('a person switches the mode and it is remembered', async ({page}) => {
  await page.emulateMedia({colorScheme: 'light'})
  await page.goto('/login')
  await logInThroughFake(page)

  await page
    .getByRole('button', {name: 'Switch to dark mode', exact: true})
    .click()
  await expect(
    page.getByRole('button', {name: 'Switch to light mode', exact: true})
  ).toBeFocused()
  await page.reload()

  await expect(
    page.getByRole('button', {name: 'Switch to light mode', exact: true})
  ).toBeVisible()
})
