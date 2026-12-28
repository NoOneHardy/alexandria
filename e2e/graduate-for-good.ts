import {expect, type Page} from '@playwright/test'

/** Confirms an open Graduation, which ignores presses in the first half second. */
export async function graduateForGood(page: Page): Promise<void> {
  const confirmation = page.getByRole('dialog')
  const confirm = confirmation.getByRole('button', {
    name: 'Graduate for good',
    exact: true
  })
  await expect(confirm).toBeVisible()
  await expect(async () => {
    // On a busy machine a press may count although its click timed out.
    if (await confirm.isVisible()) await confirm.click({timeout: 200})
    await expect(confirm).toBeHidden({timeout: 200})
  }).toPass()
  await expect(confirmation).toBeHidden()
}
