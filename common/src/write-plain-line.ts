import {foldLineBreaks} from './fold-line-breaks.ts'

export function writePlainLine(text: string): string {
  return foldLineBreaks(text).replaceAll(
    /[!-/:-@[-`{-~]/g,
    (punctuation) => `\\${punctuation}`
  )
}
