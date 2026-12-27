import {expect, type Page} from '@playwright/test'

/** Confirms an open Graduation, which ignores presses in the first half second. */
export async function graduateForGood(page: Page): Promise<void> {
  const confirmation = page.getByRole('dialog')
  await expect(async () => {
    await confirmation
      .getByRole('button', {name: 'Graduate for good', exact: true})
      .click({timeout: 200})
    await expect(
      confirmation.getByRole('button', {
        name: 'Graduate for good',
        exact: true
      })
    ).toBeHidden({timeout: 200})
  }).toPass()
  await expect(confirmation).toBeHidden()
}
