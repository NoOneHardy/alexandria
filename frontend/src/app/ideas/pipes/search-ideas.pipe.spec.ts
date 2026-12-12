import {describe, expect, it} from 'vitest'
import {buildIdea} from '../testing/build-idea'
import {SearchIdeasPipe} from './search-ideas.pipe'

const TITLED = buildIdea({id: 'titled', title: 'Kettle lamp'})
const STATED = buildIdea({
  id: 'stated',
  coreStatement: 'A kettle that remembers how each person takes tea'
})
const STEPPED = buildIdea({
  id: 'stepped',
  firstStep: 'Fill a kettle and time the watering'
})
const ASKING = buildIdea({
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
const IDEAS = [TITLED, STATED, STEPPED, ASKING]

describe('SearchIdeasPipe', () => {
  const pipe = new SearchIdeasPipe()

  it('keeps every Idea for an empty search', () => {
    expect(pipe.transform(IDEAS, '  ')).toEqual(IDEAS)
  })

  it('keeps only the Ideas whose Title, Core Statement or First Step contains the search, ignoring case', () => {
    expect(pipe.transform(IDEAS, ' KETTLE ')).toEqual([TITLED, STATED, STEPPED])
  })
})
