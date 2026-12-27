import type {Page} from '@playwright/test'
import type {ComparedScreen} from '../compared-screen.ts'
import {buildTimelineParts} from './build-timeline-parts.ts'
import {buildVillageControlParts} from './build-village-control-parts.ts'
import {openGrownVillage} from './open-grown-village.ts'

const NARROW_PHONE = {width: 340, height: 720}

const showNarrowWindow = async (page: Page): Promise<void> => {
  await page.setViewportSize(NARROW_PHONE)
  await page.locator('canvas').waitFor()
}

/** On the narrowest phones, whatever size is compared. */
export const villageNarrowWindowScreen: ComparedScreen = {
  name: 'village-narrow-window',
  design: 'village',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openGrownVillage(page)
    await showNarrowWindow(page)
  },
  prototypeAddress: '#/village',
  preparePrototype: showNarrowWindow,
  parts: [...buildVillageControlParts(), ...buildTimelineParts('today')]
}
