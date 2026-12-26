import type {ComparedPart} from '../compared-part.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'

type Position = {below: string} | {alongside: string}

/** A text or a button that has to say the same on both sides. */
export function buildTextPart(
  name: string,
  text: string,
  position: Position
): ComparedPart {
  return {
    name,
    ...findOnBothSides((page) => page.getByText(text, {exact: true})),
    ...position
  }
}
