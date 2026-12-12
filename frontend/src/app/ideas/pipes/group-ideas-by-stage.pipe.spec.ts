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
      {group: 'spark', label: 'Spark', ideas: [firstSpark, secondSpark]},
      {group: 'explored', label: 'Explored', ideas: [explored]},
      {group: 'ready', label: 'Ready', ideas: [ready]},
      {group: 'other', label: 'Other', ideas: [other]},
      {group: 'shelved', label: 'Shelved', ideas: [shelved]}
    ])
  })

  it('makes no groups without Ideas', () => {
    expect(pipe.transform([])).toEqual([])
  })
})
