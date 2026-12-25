import type {ComparedPart} from './compared-part.ts'

/** For a part that the app and the prototype name the same way. */
export function findOnBothSides(
  find: ComparedPart['app']
): Pick<ComparedPart, 'app' | 'prototype'> {
  return {app: find, prototype: find}
}
