import type {Idea} from '@alexandria/common/idea-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {describe, expect, it} from 'vitest'
import {buildContribution} from '../testing/build-contribution'
import {buildIdea} from '../testing/build-idea'
import {buildMergeProposal} from '../testing/build-merge-proposal'
import {buildProposal} from '../testing/build-proposal'
import {findIdeaNeed} from './find-idea-need'

const NOW = Date.parse('2026-12-20T12:00:00.000Z')
const WITHIN_14_DAYS = '2026-12-06T12:00:01.000Z'
const EXACTLY_14_DAYS_AGO = '2026-12-06T12:00:00.000Z'
const OPEN_BLOCKING_QUESTION = {
  id: 'question-1',
  text: 'Who shares a kettle?',
  blocking: true,
  answer: null
}
const REWRITE = buildProposal({id: 'rewrite', ideaId: 'kettle'})
const MERGE = buildMergeProposal({
  id: 'merge',
  originals: [
    {id: 'kettle', title: 'Tea-minded kettle'},
    {id: 'teapot', title: 'Self-warming teapot'}
  ]
})

function buildRefutedIdea(
  createdAt: string | null,
  changes: Partial<Idea> = {}
): Idea {
  return buildIdea({
    id: 'kettle',
    stage: 'explored',
    missingRequirements: ['scale'],
    assumptions: [
      {id: 'a1', text: 'Tea drinkers wait', state: 'refuted', note: null}
    ],
    contributions: [
      buildContribution({
        kind: 'assumption-state-changed',
        body: 'refuted',
        assumptionId: 'a1',
        createdAt
      })
    ],
    ...changes
  })
}

function findKind(idea: Idea, proposals: Proposal[] = []): string | undefined {
  return findIdeaNeed(idea, proposals, NOW)?.kind
}

describe('findIdeaNeed', () => {
  it('names the reason that comes first and goes on to the next once it is dealt with', () => {
    const everything = buildRefutedIdea(WITHIN_14_DAYS, {
      missingRequirements: [],
      questions: [OPEN_BLOCKING_QUESTION]
    })
    const answered = {...everything, questions: []}

    expect(findIdeaNeed(everything, [MERGE, REWRITE], NOW)).toEqual({
      kind: 'core-statement',
      proposal: REWRITE
    })
    expect(findIdeaNeed(everything, [MERGE], NOW)).toEqual({
      kind: 'merge',
      proposals: [MERGE]
    })
    expect(findIdeaNeed(everything, [], NOW)).toEqual({
      kind: 'question',
      openCount: 1
    })
    expect(findIdeaNeed(answered, [], NOW)).toEqual({
      kind: 'move',
      nextStage: 'shaped'
    })
    expect(
      findIdeaNeed({...answered, missingRequirements: ['scale']}, [], NOW)
    ).toEqual({kind: 'refuted'})
  })

  it('finds nothing at an Idea that only lacks something for its next stage', () => {
    const spark = buildIdea({id: 'kettle', missingRequirements: ['problem']})

    expect(findIdeaNeed(spark, [], NOW)).toBeNull()
  })

  it('leaves out the Proposals of other Ideas', () => {
    const cup = buildIdea({id: 'cup', missingRequirements: ['problem']})

    expect(findIdeaNeed(cup, [MERGE, REWRITE], NOW)).toBeNull()
  })

  it('counts the Blocking Questions without an answer, and no other ones', () => {
    const questions = [
      OPEN_BLOCKING_QUESTION,
      {...OPEN_BLOCKING_QUESTION, id: 'question-2'},
      {...OPEN_BLOCKING_QUESTION, id: 'answered', answer: 'Everyone'},
      {...OPEN_BLOCKING_QUESTION, id: 'not-blocking', blocking: false}
    ]
    const idea = buildIdea({id: 'kettle', stage: 'explored', questions})

    expect(findIdeaNeed(idea, [], NOW)).toEqual({
      kind: 'question',
      openCount: 2
    })
  })

  it('says that a Ready Idea can Graduate', () => {
    expect(
      findIdeaNeed(buildIdea({id: 'kettle', stage: 'ready'}), [], NOW)
    ).toEqual({kind: 'move', nextStage: 'graduated'})
  })

  it('finds only a new Core Statement at a Graduated Idea', () => {
    const graduated = buildRefutedIdea(WITHIN_14_DAYS, {
      stage: 'graduated',
      missingRequirements: [],
      questions: [OPEN_BLOCKING_QUESTION]
    })

    expect(findKind(graduated)).toBeUndefined()
    expect(findKind(graduated, [REWRITE])).toBe('core-statement')
  })

  it.each<{idea: string; changes: Partial<Idea>}>([
    {idea: 'a Shelved Idea', changes: {stage: 'shelved'}},
    {idea: 'a merged original', changes: {mergedIntoTitle: 'Warm tea set'}}
  ])('finds nothing at $idea', ({changes}) => {
    const idea = buildRefutedIdea(WITHIN_14_DAYS, {
      questions: [OPEN_BLOCKING_QUESTION],
      ...changes
    })

    expect(findIdeaNeed(idea, [REWRITE, MERGE], NOW)).toBeNull()
  })

  describe('a Refuted Assumption', () => {
    it('counts for less than 14 days', () => {
      expect(findKind(buildRefutedIdea(WITHIN_14_DAYS))).toBe('refuted')
      expect(findKind(buildRefutedIdea(EXACTLY_14_DAYS_AGO))).toBeUndefined()
    })

    it('counts as older without a date', () => {
      expect(findKind(buildRefutedIdea(null))).toBeUndefined()
    })

    it('counts from the latest time a still Refuted one was Refuted', () => {
      const idea = buildRefutedIdea(EXACTLY_14_DAYS_AGO)
      const again = buildContribution({
        kind: 'assumption-state-changed',
        body: 'refuted',
        assumptionId: 'a1',
        createdAt: WITHIN_14_DAYS
      })
      const undated = {...again, createdAt: null}
      const noLongerRefuted = {...again, assumptionId: 'confirmed-since'}

      expect(
        findKind({
          ...idea,
          contributions: [again, ...idea.contributions, undated]
        })
      ).toBe('refuted')
      expect(
        findKind({
          ...idea,
          contributions: [...idea.contributions, noLongerRefuted]
        })
      ).toBeUndefined()
    })

    it('does not count for a change to another state', () => {
      const {contributions, ...idea} = buildRefutedIdea(WITHIN_14_DAYS)
      const confirmed = contributions.map((contribution) => ({
        ...contribution,
        body: 'confirmed'
      }))

      expect(findKind({...idea, contributions: confirmed})).toBeUndefined()
    })

    it('counts at an Other Idea, which has no stage to block or to move to', () => {
      expect(
        findKind(
          buildRefutedIdea(WITHIN_14_DAYS, {
            ideaType: 'other',
            stage: null,
            missingRequirements: [],
            questions: [OPEN_BLOCKING_QUESTION]
          })
        )
      ).toBe('refuted')
    })
  })
})
