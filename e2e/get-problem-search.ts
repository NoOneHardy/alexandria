import type {Locator} from '@playwright/test'

/** The search for a Problem to link, in the capture form. */
export function getProblemSearch(form: Locator): Locator {
  return form.getByRole('searchbox', {
    name: 'Which Problem does it address?',
    exact: true
  })
}
