import type {ComparedScreen} from '../compared-screen.ts'
import {buildVillageControlParts} from './build-village-control-parts.ts'

export const villageScreen: ComparedScreen = {
  name: 'village',
  design: 'village',
  appAddress: () => '/village',
  prepareApp: (page) => page.locator('canvas').waitFor(),
  prototypeAddress: '#/village',
  preparePrototype: (page) => page.locator('canvas').waitFor(),
  parts: buildVillageControlParts()
}
