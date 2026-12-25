import {foldTitle} from './fold-title.ts'

/** Whether two Titles can't stand side by side. */
export function isSameTitle(title: string, other: string): boolean {
  return foldTitle(title) === foldTitle(other)
}
