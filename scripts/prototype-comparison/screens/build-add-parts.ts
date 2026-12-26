import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

/** The line that adds an entry to a row of an Idea, with its plus. */
export const buildAddParts = (name: string, below: string): ComparedPart[] => [
  {
    name,
    below,
    ...findOnBothSides((page) => page.getByRole('button', {name, exact: true}))
  },
  {
    name: `Icon of ${name}`,
    alongside: name,
    ...findOnBothSides((page) =>
      page.getByRole('button', {name, exact: true}).locator('svg')
    )
  }
]
