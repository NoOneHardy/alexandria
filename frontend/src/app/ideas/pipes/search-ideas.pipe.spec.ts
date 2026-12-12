import {describe, expect, it} from 'vitest'
import {buildIdea} from '../testing/build-idea'
import {SearchIdeasPipe} from './search-ideas.pipe'

const KETTLE_IN_TITLE = buildIdea({id: 'titled', title: 'Kettle lamp'})
const KETTLE_IN_CORE_STATEMENT = buildIdea({
  id: 'stated',
  coreStatement: 'A kettle that remembers how each person takes tea'
})
const KETTLE_IN_FIRST_STEP = buildIdea({
  id: 'stepped',
  firstStep: 'Fill a kettle and time the watering'
})
const KETTLE_IN_QUESTION = buildIdea({
  id: 'asking',
  questions: [
    {
      id: 'question-1',
      text: 'Could the kettle share this timer?',
      blocking: false,
      answer: null
    }
  ]
})
const IDEAS = [
  KETTLE_IN_TITLE,
  KETTLE_IN_CORE_STATEMENT,
  KETTLE_IN_FIRST_STEP,
  KETTLE_IN_QUESTION
]

describe('SearchIdeasPipe', () => {
  const pipe = new SearchIdeasPipe()

  it('keeps every Idea for an empty search', () => {
    expect(pipe.transform(IDEAS, '  ')).toEqual(IDEAS)
  })

  it('keeps only the Ideas whose Title, Core Statement or First Step contains the search, ignoring case', () => {
    expect(pipe.transform(IDEAS, ' KETTLE ')).toEqual([
      KETTLE_IN_TITLE,
      KETTLE_IN_CORE_STATEMENT,
      KETTLE_IN_FIRST_STEP
    ])
  })
})
