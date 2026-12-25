import type {Page} from '@playwright/test'

// The Village keeps loading until the returned function is called, and then
// fails to load.
export async function holdBackFailingVillage(page: Page): Promise<() => void> {
  let releaseVillage = (): void => undefined
  const villageReleased = new Promise<void>((resolve) => {
    releaseVillage = resolve
  })
  await page.unroute('**/api/village')
  await page.route('**/api/village', async (route) => {
    await villageReleased
    await route.fulfill({status: 503, json: {}})
  })
  return releaseVillage
}
