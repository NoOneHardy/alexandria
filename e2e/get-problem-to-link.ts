import type {Locator} from '@playwright/test'

/** A Problem that the search in the capture form lists. */
export function getProblemToLink(form: Locator, title: string): Locator {
  return form
    .getByRole('list', {name: 'Problems to link', exact: true})
    .getByRole('button')
    .filter({has: form.page().getByText(title, {exact: true})})
}
