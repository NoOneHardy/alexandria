import type {Assumption} from '@alexandria/common/assumption-schema'
import type {Question} from '@alexandria/common/question-schema'
import {describe, expect, it} from 'vitest'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildIdeaProblem} from '../../shared/testing/build-idea-problem'
import {listInheritance} from './list-inheritance'

const COLD_TEA = buildIdeaProblem({id: 'cold-tea'})
const LOST_LIDS = buildIdeaProblem({id: 'lost-lids'})
const OPEN_QUESTION: Question = {
  id: 'open',
  text: 'Who shares the kettle?',
  blocking: true,
  answer: null
}
const ANSWERED_QUESTION: Question = {
  id: 'answered',
  text: 'Does it whistle?',
  blocking: false,
  answer: 'Yes'
}
const REFUTED_ASSUMPTION: Assumption = {
  id: 'daily',
  text: 'People drink tea every day',
  state: 'refuted',
  note: 'Half of them drink coffee'
}

describe('listInheritance', () => {
  it('takes a Problem that several Ideas share once and counts who shares it', () => {
    const {problems} = listInheritance([
      buildIdea({id: 'kettle', problems: [COLD_TEA, LOST_LIDS]}),
      buildIdea({id: 'teapot', problems: [COLD_TEA]})
    ])

    expect(problems).toEqual([
      {problem: COLD_TEA, ideaCount: 2},
      {problem: LOST_LIDS, ideaCount: 1}
    ])
  })

  it('takes the Questions without an answer and leaves the answered ones', () => {
    const {questions} = listInheritance([
      buildIdea({id: 'kettle', questions: [ANSWERED_QUESTION, OPEN_QUESTION]})
    ])

    expect(questions).toEqual([OPEN_QUESTION])
  })

  it('takes every Assumption with its state', () => {
    const {assumptions} = listInheritance([
      buildIdea({id: 'kettle'}),
      buildIdea({id: 'teapot', assumptions: [REFUTED_ASSUMPTION]})
    ])

    expect(assumptions).toEqual([REFUTED_ASSUMPTION])
  })
})
