import {describe, expect, it} from 'vitest'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildIdeaProblem} from '../../shared/testing/build-idea-problem'
import {listInheritance} from './list-inheritance'
import {totalInheritance} from './total-inheritance'

describe('totalInheritance', () => {
  it('counts what goes along and names what stands out', () => {
    const coldTea = buildIdeaProblem({id: 'cold-tea'})
    const inheritance = listInheritance([
      buildIdea({
        id: 'kettle',
        problems: [coldTea],
        questions: [
          {id: 'one', text: 'Who?', blocking: true, answer: null},
          {id: 'two', text: 'Why?', blocking: false, answer: null}
        ],
        assumptions: [
          {id: 'daily', text: 'Daily', state: 'refuted', note: null}
        ]
      }),
      buildIdea({id: 'teapot', problems: [coldTea]})
    ])

    expect(totalInheritance(inheritance)).toEqual([
      {count: 1, noun: 'Problem', detail: '1 shared, counted once'},
      {count: 2, noun: 'open Questions', detail: '1 Blocking'},
      {count: 1, noun: 'Assumption', detail: '1 Refuted'}
    ])
  })

  it('counts a Problem of a single Idea without calling it shared', () => {
    const [problems] = totalInheritance(
      listInheritance([
        buildIdea({id: 'kettle', problems: [buildIdeaProblem({id: 'cold'})]})
      ])
    )

    expect(problems).toEqual({count: 1, noun: 'Problem', detail: null})
  })

  it('says nothing more when nothing stands out', () => {
    expect(
      totalInheritance(listInheritance([buildIdea({id: 'kettle'})]))
    ).toEqual([
      {count: 0, noun: 'Problems', detail: null},
      {count: 0, noun: 'open Questions', detail: null},
      {count: 0, noun: 'Assumptions', detail: null}
    ])
  })
})
