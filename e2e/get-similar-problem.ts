import type {Locator} from '@playwright/test'

/** The row of a Problem among the similar ones in the form for a new one. */
export function getSimilarProblem(form: Locator, title: string): Locator {
  return form
    .getByRole('region', {name: 'Similar Problems', exact: true})
    .getByRole('button')
    .filter({has: form.page().getByText(title, {exact: true})})
}
