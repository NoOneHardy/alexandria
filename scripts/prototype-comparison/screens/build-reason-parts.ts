import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'

/** A line with an icon that says why someone is on a screen outside the app. */
export function buildReasonParts(
  name: string,
  text: string,
  below: string
): ComparedPart[] {
  const find = (selector: string) => (page: Page) =>
    page.locator(selector).filter({hasText: text})
  return [
    {name, app: find('.alx-reason'), prototype: find('.why'), below},
    {
      name: `Icon of ${name}`,
      app: (page) => find('.alx-reason')(page).locator('svg'),
      prototype: (page) => find('.why')(page).locator('svg'),
      alongside: name
    }
  ]
}
