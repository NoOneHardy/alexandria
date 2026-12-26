import type {ComparedScreen} from '../compared-screen.ts'
import {openCapture} from '../../../e2e/open-capture.ts'
import {buildFieldParts} from './build-field-parts.ts'
import {sheetHeadPart} from './sheet-head-part.ts'

/** The empty fields of the capture form. */
export const captureFieldsScreen: ComparedScreen = {
  name: 'capture-fields',
  design: 'capture-an-idea',
  appAddress: () => '/ideas',
  prepareApp: async (page) => {
    await openCapture(page)
  },
  prototypeAddress: '#/capture',
  parts: [
    sheetHeadPart,
    ...buildFieldParts('Title', {below: 'Head of the sheet'}),
    ...buildFieldParts('Core Statement', {below: 'Title'})
  ]
}
