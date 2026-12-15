import {foldLineBreaks} from '@alexandria/common/fold-line-breaks'

export function writeSlot(text: string): string {
  return foldLineBreaks(text).replaceAll(
    /[!-/:-@[-`{-~]/g,
    (punctuation) => `\\${punctuation}`
  )
}
