import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildVillageControlParts} from './build-village-control-parts.ts'

const HELD_SIDEWAYS = {
  desktop: {width: 844, height: 390},
  phone: {width: 568, height: 320}
}

const showLowWindow = async (
  page: Page,
  size: keyof typeof HELD_SIDEWAYS
): Promise<void> => {
  await page.setViewportSize(HELD_SIDEWAYS[size])
  await page.locator('canvas').waitFor()
}

/** On a phone held sideways, a large one and a small one. */
export const villageLowWindowScreen: ComparedScreen = {
  name: 'village-low-window',
  design: 'village',
  appAddress: () => '/village',
  prepareApp: showLowWindow,
  prototypeAddress: '#/village',
  preparePrototype: showLowWindow,
  parts: buildVillageControlParts()
}
