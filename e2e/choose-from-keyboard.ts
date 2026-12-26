import {expect, type Locator, type Page} from '@playwright/test'

// The select's typeahead settles after a debounce, so Enter waits until the
// typed option is the active one.
export async function chooseFromKeyboard(
  page: Page,
  select: Locator,
  option: string
): Promise<void> {
  await page.keyboard.press('Enter')
  await page.keyboard.type(option)
  const id = await page
    .getByRole('listbox')
    .getByRole('option', {name: option, exact: true})
    .getAttribute('id')
  await expect(select).toHaveAttribute('aria-activedescendant', id ?? '')
  await page.keyboard.press('Enter')
}
