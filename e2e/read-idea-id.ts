import type {Page} from '@playwright/test'

// Needs the Idea list to be open.
export async function readIdeaId(page: Page, title: string): Promise<string> {
  const href = await page
    .getByRole('link', {name: title, exact: true})
    .getAttribute('href')
  const ideaId = href?.split('/').at(-1)
  if (ideaId === undefined) throw new Error(`No link to ${title}`)
  return ideaId
}
