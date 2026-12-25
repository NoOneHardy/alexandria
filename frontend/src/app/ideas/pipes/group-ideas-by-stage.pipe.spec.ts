import {describe, expect, it} from 'vitest'
import {buildIdea} from '../../shared/testing/build-idea'
import {GroupIdeasByStagePipe} from './group-ideas-by-stage.pipe'

describe('GroupIdeasByStagePipe', () => {
  const pipe = new GroupIdeasByStagePipe()

  it('groups Ideas by stage up to Ready, then Other, Graduated, Shelved and Merged, and keeps empty groups', () => {
    const shelved = buildIdea({
      id: 'shelved',
      stage: 'shelved',
      shelvedFrom: 'explored'
    })
    const other = buildIdea({id: 'other', ideaType: 'other', stage: null})
    const graduated = buildIdea({id: 'graduated', stage: 'graduated'})
    const ready = buildIdea({id: 'ready', stage: 'ready'})
    const firstSpark = buildIdea({id: 'first-spark'})
    const explored = buildIdea({id: 'explored', stage: 'explored'})
    const secondSpark = buildIdea({id: 'second-spark'})

    expect(
      pipe.transform([
        shelved,
        other,
        graduated,
        ready,
        firstSpark,
        explored,
        secondSpark
      ])
    ).toEqual([
      {key: 'spark', label: 'Spark', ideas: [firstSpark, secondSpark]},
      {key: 'explored', label: 'Explored', ideas: [explored]},
      {key: 'shaped', label: 'Shaped', ideas: []},
      {key: 'ready', label: 'Ready', ideas: [ready]},
      {key: 'other', label: 'Other', ideas: [other]},
      {key: 'graduated', label: 'Graduated', ideas: [graduated]},
      {key: 'shelved', label: 'Shelved', ideas: [shelved]},
      {key: 'merged-originals', label: 'Merged', ideas: []}
    ])
  })

  it('keeps merged originals in a group of their own, whatever their stage', () => {
    const spark = buildIdea({id: 'spark'})
    const shelved = buildIdea({id: 'shelved', stage: 'shelved'})
    const mergedSpark = buildIdea({
      id: 'merged-spark',
      mergedIntoTitle: spark.title
    })
    const mergedShelved = buildIdea({
      id: 'merged-shelved',
      stage: 'shelved',
      mergedIntoTitle: spark.title
    })

    const groups = pipe.transform([mergedSpark, mergedShelved, shelved, spark])

    expect(
      groups
        .filter(({ideas}) => ideas.length > 0)
        .map(({key, ideas}) => [key, ideas])
    ).toEqual([
      ['spark', [spark]],
      ['shelved', [shelved]],
      ['merged-originals', [mergedSpark, mergedShelved]]
    ])
  })
})
