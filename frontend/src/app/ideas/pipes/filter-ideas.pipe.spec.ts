import {describe, expect, it} from 'vitest'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildIdeaProblem} from '../../shared/testing/build-idea-problem'
import type {IdeaListFilter} from '../../shared/models/idea-list-filter'
import {FilterIdeasPipe} from './filter-ideas.pipe'

const NO_FILTER: IdeaListFilter = {search: '', ideaType: '', problemId: ''}
const TEA_PROBLEM = buildIdeaProblem({id: 'tea', title: 'Cold tea'})
const KETTLE_IN_TITLE = buildIdea({id: 'titled', title: 'Kettle lamp'})
const KETTLE_IN_CORE_STATEMENT = buildIdea({
  id: 'stated',
  coreStatement: 'A kettle that remembers how each person takes tea',
  problems: [TEA_PROBLEM]
})
const KETTLE_IN_FIRST_STEP = buildIdea({
  id: 'stepped',
  ideaType: 'business',
  firstStep: 'Fill a kettle and time the watering',
  problems: [TEA_PROBLEM]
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

describe('FilterIdeasPipe', () => {
  const pipe = new FilterIdeasPipe()

  it('keeps every Idea for an empty search and no filters', () => {
    expect(pipe.transform(IDEAS, {...NO_FILTER, search: '  '})).toEqual(IDEAS)
  })

  it('keeps only the Ideas whose Title, Core Statement or First Step contains the search, ignoring case', () => {
    expect(pipe.transform(IDEAS, {...NO_FILTER, search: ' KETTLE '})).toEqual([
      KETTLE_IN_TITLE,
      KETTLE_IN_CORE_STATEMENT,
      KETTLE_IN_FIRST_STEP
    ])
  })

  it('finds a Graduated Idea by its link', () => {
    const graduated = buildIdea({
      id: 'graduated',
      stage: 'graduated',
      graduationLink: 'https://github.com/ada/Tea-Timer'
    })

    expect(
      pipe.transform([...IDEAS, graduated], {
        ...NO_FILTER,
        search: 'github.com/ada/tea'
      })
    ).toEqual([graduated])
  })

  it('applies the search and filters to merged originals too', () => {
    const mergedIntoTitle = 'Warm tea set'
    const original = {...KETTLE_IN_FIRST_STEP, mergedIntoTitle}
    const originals = [original, buildIdea({id: 'lamp', mergedIntoTitle})]

    for (const filter of [
      {...NO_FILTER, search: 'kettle'},
      {...NO_FILTER, ideaType: original.ideaType},
      {...NO_FILTER, problemId: TEA_PROBLEM.id}
    ]) {
      expect(pipe.transform(originals, filter)).toEqual([original])
    }
  })

  it('keeps only the Ideas of the chosen Idea Type', () => {
    expect(pipe.transform(IDEAS, {...NO_FILTER, ideaType: 'business'})).toEqual(
      [KETTLE_IN_FIRST_STEP]
    )
  })

  it('keeps only the Ideas linked to the chosen Problem', () => {
    expect(
      pipe.transform(IDEAS, {...NO_FILTER, problemId: TEA_PROBLEM.id})
    ).toEqual([KETTLE_IN_CORE_STATEMENT, KETTLE_IN_FIRST_STEP])
  })

  it('keeps only the Ideas that pass the search and every chosen filter', () => {
    expect(
      pipe.transform(IDEAS, {
        search: 'kettle',
        ideaType: 'software',
        problemId: TEA_PROBLEM.id
      })
    ).toEqual([KETTLE_IN_CORE_STATEMENT])
  })
})
