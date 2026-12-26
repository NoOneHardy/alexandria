import type {Page} from '@playwright/test'

/** Searches a list and leaves the field, as what is focused has another border. */
export async function searchList(
  page: Page,
  list: 'Ideas' | 'Problems',
  text: string
): Promise<void> {
  const search = page.getByRole('searchbox', {
    name: `Search ${list}`,
    exact: true
  })
  await search.fill(text)
  await search.blur()
}
