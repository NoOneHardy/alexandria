import {describe, expect, it} from 'vitest'
import {buildIdea} from '../testing/build-idea'
import {GroupIdeasByStagePipe} from './group-ideas-by-stage.pipe'

describe('GroupIdeasByStagePipe', () => {
  const pipe = new GroupIdeasByStagePipe()

  it('groups Ideas in Lifecycle order, followed by Other and Shelved, leaving out empty groups', () => {
    const shelved = buildIdea({
      id: 'shelved',
      stage: 'shelved',
      shelvedFrom: 'explored'
    })
    const other = buildIdea({id: 'other', ideaType: 'other', stage: null})
    const ready = buildIdea({id: 'ready', stage: 'ready'})
    const firstSpark = buildIdea({id: 'first-spark'})
    const explored = buildIdea({id: 'explored', stage: 'explored'})
    const secondSpark = buildIdea({id: 'second-spark'})

    expect(
      pipe.transform([shelved, other, ready, firstSpark, explored, secondSpark])
    ).toEqual([
      {key: 'spark', label: 'Spark', ideas: [firstSpark, secondSpark]},
      {key: 'explored', label: 'Explored', ideas: [explored]},
      {key: 'ready', label: 'Ready', ideas: [ready]},
      {key: 'other', label: 'Other', ideas: [other]},
      {key: 'shelved', label: 'Shelved', ideas: [shelved]}
    ])
  })

  it('keeps merged originals in a group of their own after the others, whatever their stage', () => {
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

    expect(
      pipe.transform([mergedSpark, mergedShelved, shelved, spark])
    ).toEqual([
      {key: 'spark', label: 'Spark', ideas: [spark]},
      {key: 'shelved', label: 'Shelved', ideas: [shelved]},
      {
        key: 'merged-originals',
        label: 'Merged',
        ideas: [mergedSpark, mergedShelved]
      }
    ])
  })

  it('makes no groups without Ideas', () => {
    expect(pipe.transform([])).toEqual([])
  })
})
