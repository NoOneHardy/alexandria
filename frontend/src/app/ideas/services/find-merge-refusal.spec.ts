import {describe, expect, it} from 'vitest'
import {buildIdea} from '../../shared/testing/build-idea'
import {findMergeRefusal} from './find-merge-refusal'

describe('findMergeRefusal', () => {
  it.each([
    {stage: 'ready', mergedIntoTitle: null, refusal: null},
    {stage: 'shelved', mergedIntoTitle: null, refusal: null},
    {
      stage: 'graduated',
      mergedIntoTitle: null,
      refusal: 'Graduated, so it can’t be merged'
    },
    {
      stage: null,
      mergedIntoTitle: null,
      refusal: 'Type Other, so it can’t be merged'
    },
    {stage: 'spark', mergedIntoTitle: 'Tea set', refusal: 'Already merged'}
  ] as const)(
    'says $refusal at stage $stage, merged into $mergedIntoTitle',
    ({stage, mergedIntoTitle, refusal}) => {
      expect(
        findMergeRefusal(buildIdea({id: 'kettle', stage, mergedIntoTitle}))
      ).toBe(refusal)
    }
  )
})
