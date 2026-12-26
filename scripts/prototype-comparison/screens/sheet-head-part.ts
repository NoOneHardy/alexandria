import type {ComparedPart} from '../compared-part.ts'

/** What the parts in a sheet are measured from. */
export const sheetHeadPart: ComparedPart = {
  name: 'Head of the sheet',
  app: '.alx-sheet-header',
  prototype: '.sheet header',
  below: 'window',
  leftToIssue: 555
}
