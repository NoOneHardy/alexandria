import type {Idea} from '@alexandria/common/idea-schema'
import {describe, expect, it} from 'vitest'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildMergeProposal} from '../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../shared/testing/build-proposal'
import {listLooseEnds} from './list-loose-ends'

const KETTLE = buildIdea({id: 'kettle', stage: 'ready'})

function buildQuestion(
  text: string,
  answer: string | null
): Idea['questions'][number] {
  return {id: text, text, blocking: false, answer}
}

function buildAssumption(
  text: string,
  state: Idea['assumptions'][number]['state']
): Idea['assumptions'][number] {
  return {id: text, text, state, note: null}
}

describe('listLooseEnds', () => {
  it('finds nothing loose on an Idea whose Questions are answered and Assumptions Confirmed', () => {
    expect(
      listLooseEnds(
        {
          ...KETTLE,
          questions: [buildQuestion('Who shares it?', 'Everyone')],
          assumptions: [buildAssumption('Water boils', 'confirmed')]
        },
        []
      )
    ).toEqual([])
  })

  it('lists an open Proposal, unanswered Questions, then Refuted and Untested Assumptions, each with what becomes of it', () => {
    expect(
      listLooseEnds(
        {
          ...KETTLE,
          questions: [buildQuestion('Who shares it?', null)],
          assumptions: [
            buildAssumption('Tea is hot', 'untested'),
            buildAssumption('Everyone drinks tea', 'refuted'),
            buildAssumption('Kettles whistle', 'untested')
          ]
        },
        [buildProposal({id: 'rewrite', ideaId: 'kettle', agentName: 'Claude'})]
      )
    ).toEqual([
      {
        place: 'proposal',
        title: 'Claude proposes a new Core Statement',
        inSentence: 'an open Proposal',
        consequence: 'Approving it later no longer changes the Hand-off Brief.',
        texts: []
      },
      {
        place: 'questions',
        title: '1 unanswered Question',
        inSentence: '1 unanswered Question',
        consequence: 'Left out of the Hand-off Brief.',
        texts: ['Who shares it?']
      },
      {
        place: 'assumptions',
        title: '1 Refuted Assumption',
        inSentence: '1 Refuted Assumption',
        consequence: 'In the Hand-off Brief, marked Refuted.',
        texts: ['Everyone drinks tea']
      },
      {
        place: 'assumptions',
        title: '2 Untested Assumptions',
        inSentence: '2 Untested Assumptions',
        consequence: 'In the Hand-off Brief, marked Untested.',
        texts: ['Tea is hot', 'Kettles whistle']
      }
    ])
  })

  it('lists a Question asked meanwhile first, and the others as they were asked', () => {
    const [questions] = listLooseEnds(
      {
        ...KETTLE,
        questions: [
          buildQuestion('The first?', null),
          buildQuestion('Answered?', 'Yes'),
          buildQuestion('The second?', null),
          buildQuestion('Meanwhile?', null)
        ]
      },
      [],
      new Set(['Meanwhile?'])
    )

    expect(questions?.texts).toEqual([
      'Meanwhile?',
      'The first?',
      'The second?'
    ])
  })

  it('counts several new Core Statements as one', () => {
    expect(
      listLooseEnds(KETTLE, [
        buildProposal({id: 'one', ideaId: 'kettle'}),
        buildProposal({id: 'two', ideaId: 'kettle'})
      ])
    ).toMatchObject([
      {
        title: '2 new Core Statements are proposed',
        inSentence: '2 open Proposals'
      }
    ])
  })

  it('leaves out Merge Proposals, which turn stale, and Proposals for other Ideas', () => {
    expect(
      listLooseEnds(KETTLE, [
        buildMergeProposal({
          id: 'merge',
          originals: [{id: 'kettle', title: 'Kettle'}]
        }),
        buildProposal({id: 'elsewhere', ideaId: 'teapot'})
      ])
    ).toEqual([])
  })
})
