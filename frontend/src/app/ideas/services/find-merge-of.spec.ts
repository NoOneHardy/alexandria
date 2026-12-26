import {describe, expect, it} from 'vitest'
import {buildIdea} from '../../shared/testing/build-idea'
import {findMergeOf} from './find-merge-of'

const KETTLE = buildIdea({id: 'kettle'})
const TEAPOT = buildIdea({id: 'teapot'})
const TEA_SET = buildIdea({id: 'tea-set', title: 'Tea set'})

describe('findMergeOf', () => {
  it('finds the Idea that all of them were merged into', () => {
    expect(
      findMergeOf([KETTLE, TEAPOT], 'Tea set', [
        {...KETTLE, mergedIntoTitle: 'Tea set'},
        {...TEAPOT, mergedIntoTitle: 'Tea set'},
        TEA_SET
      ])
    ).toBe(TEA_SET)
  })

  it('finds none when the Idea with that Title was made without one of them', () => {
    expect(
      findMergeOf([KETTLE, TEAPOT], 'Tea set', [
        {...KETTLE, mergedIntoTitle: 'Tea set'},
        TEAPOT,
        TEA_SET
      ])
    ).toBeNull()
  })
})
