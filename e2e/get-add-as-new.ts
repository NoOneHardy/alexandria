import type {Locator} from '@playwright/test'

/** The last row of the search for a Problem, which adds what was typed. */
export function getAddAsNew(form: Locator, title: string): Locator {
  return form.getByRole('button', {
    name: `Add “${title}” as a new Problem`,
    exact: true
  })
}
