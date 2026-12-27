import type {ComparedScreen} from '../compared-screen.ts'
import {buildTimelineParts} from './build-timeline-parts.ts'
import {buildVillageControlParts} from './build-village-control-parts.ts'
import {openGrownVillage} from './open-grown-village.ts'

export const villageScreen: ComparedScreen = {
  name: 'village',
  design: 'village',
  appAddress: () => '/ideas',
  prepareApp: openGrownVillage,
  prototypeAddress: '#/village',
  preparePrototype: (page) => page.locator('canvas').waitFor(),
  parts: [...buildVillageControlParts(), ...buildTimelineParts('today')]
}
