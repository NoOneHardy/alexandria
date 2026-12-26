import type {ComparedPart} from './compared-part.ts'

type Changes = Pick<ComparedPart, 'leaveOut' | 'leftToIssue'>

/** Changes some parts, by their names, of a list that several states share. */
export function changeParts(
  parts: readonly ComparedPart[],
  changesByName: Readonly<Record<string, Changes>>
): ComparedPart[] {
  const unknown = Object.keys(changesByName).filter(
    (name) => !parts.some((part) => part.name === name)
  )
  if (unknown.length > 0) {
    throw new Error(`There are no such parts to change: ${unknown.join(', ')}`)
  }
  return parts.map((part) => ({...part, ...changesByName[part.name]}))
}
