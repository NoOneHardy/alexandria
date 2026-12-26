import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {findSheet} from './find-sheet.ts'

type Position = {below: string} | {alongside: string}

/** A field of the capture form with its label. */
export function buildFieldParts(
  label: string,
  position: Position
): ComparedPart[] {
  return [
    {
      name: `Label of ${label}`,
      ...findOnBothSides((page) =>
        findSheet(page).getByText(label, {exact: true})
      ),
      ...position,
      leaveOut: ['width']
    },
    {
      name: label,
      ...findOnBothSides((page) => page.getByLabel(label, {exact: true})),
      below: `Label of ${label}`
    }
  ]
}
