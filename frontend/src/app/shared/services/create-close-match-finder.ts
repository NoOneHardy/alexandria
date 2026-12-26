import type {CloseMatch} from '../models/close-match'
import type {MatchedText} from '../models/matched-text'

const TITLE_WORD_POINTS = 2
// One rare word that both Titles have, or two that the texts share.
const CLOSE_MIN_POINTS = 1.5
// How many entries to count beside the real ones. Without them, a word would
// seem common as soon as two of three entries have it.
const SMOOTHING_COUNT = 10
const PREFIX_MIN_LENGTH = 4

const STOP_WORDS = new Set(
  (
    'about all and any are because been but can could does each every for from had has have ' +
    'how idea into its more not one only other our out over people should some someone ' +
    'something such than that the their them then there these they this those two was were ' +
    'what when where which while who whose will with would you your'
  ).split(' ')
)

type WrittenText = Pick<MatchedText, 'title' | 'text'>

/**
 * Finds the entries, such as Ideas, that share words with a text someone
 * writes, the closest first. The rarer a word is among the entries, the more it
 * counts.
 */
export function createCloseMatchFinder<Entry>(
  entries: readonly Entry[],
  readText: (entry: Entry) => MatchedText
): (written: WrittenText) => CloseMatch<Entry>[] {
  const wordsOfEntries = entries.map((entry) => {
    const {title, text, countsAs} = readText(entry)
    const titleWords = listWords(title)
    return {
      entry,
      countsAs,
      titleWords,
      allWords: [...new Set([...titleWords, ...listWords(text)])]
    }
  })

  // 1 for a word that only one entry has, towards 0 the more entries have it.
  function weighWord(word: string): number {
    const holderCount = new Set(
      wordsOfEntries
        .filter(({allWords}) => hasWord(allWords, word))
        .map(({countsAs}) => countsAs)
    ).size
    const size = entries.length + SMOOTHING_COUNT
    return Math.log(size / (1 + holderCount)) / Math.log(size / 2)
  }

  return ({title, text}) => {
    const titleWords = listWords(title)
    const words = new Set([...titleWords, ...listWords(text)])
    const weighedWords = [...words].map((word) => ({
      word,
      inTitle: titleWords.includes(word),
      weight: weighWord(word)
    }))
    return wordsOfEntries
      .map(({entry, titleWords: entryTitleWords, allWords}) => ({
        entry,
        points: weighedWords.reduce((points, {word, inTitle, weight}) => {
          if (inTitle && hasWord(entryTitleWords, word)) {
            return points + TITLE_WORD_POINTS * weight
          }
          return hasWord(allWords, word) ? points + weight : points
        }, 0)
      }))
      .filter(({points}) => points >= CLOSE_MIN_POINTS)
      .toSorted((match, other) => other.points - match.points)
  }
}

function listWords(text: string): string[] {
  const words = text
    .normalize('NFD')
    .replaceAll(/\p{M}/gu, '')
    .toLowerCase()
    .match(/[\p{L}\d]{3,}/gu)
  return [
    ...new Set(
      (words ?? [])
        .filter((word) => !STOP_WORDS.has(word))
        .map((word) => word.replace(/(?<=.{3})(?:es|s)$/, ''))
    )
  ]
}

// "Water" finds "watering" and the other way round.
function hasWord(words: readonly string[], sought: string): boolean {
  return words.some(
    (word) =>
      word === sought ||
      (sought.length >= PREFIX_MIN_LENGTH && word.startsWith(sought)) ||
      (word.length >= PREFIX_MIN_LENGTH && sought.startsWith(word))
  )
}
