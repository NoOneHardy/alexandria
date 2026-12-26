import type {ComparedScreen} from '../compared-screen.ts'
import {buildMenuParts} from './build-menu-parts.ts'
import {getCaptureArrow} from '../../../e2e/get-capture-arrow.ts'

/** The menu of the arrow beside "Capture". */
export const captureMenuScreen: ComparedScreen = {
  name: 'capture-menu',
  design: 'problems',
  appAddress: () => '/problems',
  prepareApp: async (page) => {
    await getCaptureArrow(page).click()
  },
  prototypeAddress: '#/problems',
  preparePrototype: async (page) => {
    await getCaptureArrow(page).click()
  },
  parts: buildMenuParts(getCaptureArrow, [
    {name: 'Capture an Idea'},
    {name: 'Add a Problem'}
  ])
}
