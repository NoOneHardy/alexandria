import type {ComparedPart} from '../compared-part.ts'

/** The drawing in the head of the form for a new Problem. */
export const streetSignPart: ComparedPart = {
  name: 'Street sign',
  app: '.alx-sheet-header alx-street-sign svg',
  prototype: '.bricks > svg',
  alongside: 'Head of the sheet'
}
