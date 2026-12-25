import type {Locator} from '@playwright/test'

/** The row of an Idea among the related ones in the capture form. */
export function getRelatedIdea(form: Locator, title: string): Locator {
  return form
    .getByRole('region', {name: 'Related Ideas', exact: true})
    .getByRole('button')
    .filter({has: form.page().getByText(title, {exact: true})})
}
