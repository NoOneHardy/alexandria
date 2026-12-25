import type {Page} from '@playwright/test'
import {openScreen} from './open-screen.ts'

// The tests share one Village. Once it is crowded, cars drive on its roads, and
// drawing them in software leaves the page too little time to answer a test.
// Parked, they are drawn once.
export async function openVillageWithParkedCars(page: Page): Promise<void> {
  await page.emulateMedia({reducedMotion: 'reduce'})
  await openScreen(page, 'Village')
}
