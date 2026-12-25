import type {Page} from '@playwright/test'

// The tests share one Village. Once it is crowded, cars drive on its roads, and
// drawing them in software leaves the page too little time to answer a test.
// Parked, they are drawn once.
export async function openVillageWithParkedCars(page: Page): Promise<void> {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Village', exact: true})
    .click()
}
