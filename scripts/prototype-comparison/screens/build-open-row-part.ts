import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** The head of an opened row of an Idea, which what it holds stands below. */
export const buildOpenRowPart = (title: string): ComparedPart => ({
  name: 'Open row',
  below: 'window',
  ...findOnBothSides((page) =>
    page.getByRole('button', {name: new RegExp(`^${title}`)}).first()
  ),
  // Where it stands depends on the rows above it, and its name may say "new".
  leaveOut: ['space above', 'space beside the icon', 'space inside top']
})
