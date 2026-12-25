import {Pipe, type PipeTransform} from '@angular/core'
import type {WordChange} from '../models/word-change'

/**
 * What of an old text a new one keeps, removes and adds, word by word, along
 * the longest run of words both have in the same order.
 */
@Pipe({name: 'wordChanges'})
export class WordChangesPipe implements PipeTransform {
  transform(oldText: string, newText: string): WordChange[] {
    const oldWords = splitIntoWords(oldText)
    const newWords = splitIntoWords(newText)
    const sharedCounts = countSharedWords(oldWords, newWords)
    const readSharedCount = (oldIndex: number, newIndex: number): number =>
      sharedCounts[oldIndex]?.[newIndex] ?? 0
    const changes: WordChange[] = []
    const add = (kind: WordChange['kind'], word: string): void => {
      const last = changes.at(-1)
      if (last?.kind === kind) last.text += ` ${word}`
      else changes.push({kind, text: word})
    }
    let oldIndex = 0
    let newIndex = 0
    for (;;) {
      const oldWord = oldWords[oldIndex]
      const newWord = newWords[newIndex]
      if (oldWord === undefined && newWord === undefined) return changes
      if (oldWord !== undefined && oldWord === newWord) {
        add('kept', oldWord)
        oldIndex++
        newIndex++
      } else if (
        oldWord !== undefined &&
        (newWord === undefined ||
          readSharedCount(oldIndex + 1, newIndex) >=
            readSharedCount(oldIndex, newIndex + 1))
      ) {
        add('removed', oldWord)
        oldIndex++
      } else if (newWord !== undefined) {
        add('added', newWord)
        newIndex++
      }
    }
  }
}

function splitIntoWords(text: string): string[] {
  return text.split(/\s+/).filter((word) => word !== '')
}

function countSharedWords(oldWords: string[], newWords: string[]): number[][] {
  const counts: number[][] = []
  let countsAfter: number[] = []
  for (const oldWord of oldWords.toReversed()) {
    const row = Array.from({length: newWords.length + 1}, () => 0)
    for (let index = newWords.length - 1; index >= 0; index--) {
      row[index] =
        oldWord === newWords[index]
          ? (countsAfter[index + 1] ?? 0) + 1
          : Math.max(countsAfter[index] ?? 0, row[index + 1] ?? 0)
    }
    counts.unshift(row)
    countsAfter = row
  }
  return counts
}
