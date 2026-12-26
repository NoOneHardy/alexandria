import type {Page} from '@playwright/test'

/** Opens a row of an Idea, in the app and in the prototype. */
export async function openIdeaRow(page: Page, title: string): Promise<void> {
  // In the prototype its name goes on with its summary.
  const row = page.getByRole('button', {name: new RegExp(`^${title}`)}).first()
  if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click()
}
