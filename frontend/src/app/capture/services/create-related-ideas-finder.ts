import type {CaptureIdeaDraft} from '@alexandria/common/capture-idea-draft-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {isMergedOriginal} from '@alexandria/common/is-merged-original'
import type {RelatedMatch} from '../models/related-match'
import {followMerges} from './follow-merges'

const RELATED_IDEAS_MAX_COUNT = 3
const TITLE_WORD_POINTS = 2
// One rare word that both Titles have, or two that the texts share.
const RELATED_MIN_POINTS = 1.5
// How many Ideas to count beside the real ones. Without them, a word would
// seem common as soon as two of three Ideas have it.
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

interface IdeaWords {
  idea: Idea
  /** The Idea at the end of its Merges. */
  reached: Idea
  titleWords: string[]
  allWords: string[]
}

type WrittenText = Pick<CaptureIdeaDraft, 'title' | 'coreStatement'>

/**
 * Finds the Ideas that share words with a new one, the closest first. The
 * rarer a word is among the Ideas, the more it counts.
 */
export function createRelatedIdeasFinder(
  ideas: readonly Idea[]
): (text: WrittenText) => RelatedMatch[] {
  const wordsOfIdeas = ideas.map((idea): IdeaWords => {
    const titleWords = listWords(idea.title)
    return {
      idea,
      reached: followMerges(idea, ideas),
      titleWords,
      allWords: [...new Set([...titleWords, ...listWords(idea.coreStatement)])]
    }
  })

  // 1 for a word that only one Idea has, towards 0 the more Ideas have it.
  function weighWord(word: string): number {
    // An Idea and the originals merged into it repeat each other's words.
    const holderCount = new Set(
      wordsOfIdeas
        .filter(({allWords}) => hasWord(allWords, word))
        .map(({reached}) => reached.id)
    ).size
    const size = ideas.length + SMOOTHING_COUNT
    return Math.log(size / (1 + holderCount)) / Math.log(size / 2)
  }

  return ({title, coreStatement}) => {
    const titleWords = listWords(title)
    const words = new Set([...titleWords, ...listWords(coreStatement)])
    const weighedWords = [...words].map((word) => ({
      word,
      inTitle: titleWords.includes(word),
      weight: weighWord(word)
    }))
    const scoreCloseness = (ideaWords: IdeaWords) =>
      weighedWords.reduce((points, {word, inTitle, weight}) => {
        if (inTitle && hasWord(ideaWords.titleWords, word)) {
          return points + TITLE_WORD_POINTS * weight
        }
        return hasWord(ideaWords.allWords, word) ? points + weight : points
      }, 0)
    const matches = wordsOfIdeas
      .map((ideaWords) => ({ideaWords, points: scoreCloseness(ideaWords)}))
      .filter(({points}) => points >= RELATED_MIN_POINTS)
      .toSorted((match, other) => other.points - match.points)

    const related = new Map<string, RelatedMatch>()
    for (const {ideaWords} of matches) {
      const {idea: matched, reached: idea} = ideaWords
      if (isMergedOriginal(idea) || related.has(idea.id)) continue
      related.set(idea.id, {
        idea,
        mergedOriginalTitle: idea === matched ? null : matched.title
      })
      if (related.size === RELATED_IDEAS_MAX_COUNT) break
    }
    return [...related.values()]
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
