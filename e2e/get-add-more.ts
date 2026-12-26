import type {Locator} from '@playwright/test'

/** "Add more" in the capture form, whose name goes on with what it holds. */
export function getAddMore(form: Locator): Locator {
  return form
    .getByRole('button')
    .filter({has: form.page().getByText('Add more', {exact: true})})
}
