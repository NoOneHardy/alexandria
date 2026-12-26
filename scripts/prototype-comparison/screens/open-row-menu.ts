import type {Locator} from '@playwright/test'

/** Opens the menu of a button in a row, with room below it for the menu. */
export async function openRowMenu(button: Locator): Promise<void> {
  await button.evaluate((element) => {
    element.scrollIntoView({block: 'center'})
  })
  await button.click()
}
