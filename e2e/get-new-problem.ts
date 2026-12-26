import type {Locator} from '@playwright/test'

/** The two fields of a new Problem in the capture form. */
export function getNewProblem(
  form: Locator,
  name: 'New Problem' | 'Change the new Problem' = 'New Problem'
): Locator {
  return form.getByRole('group', {name, exact: true})
}
