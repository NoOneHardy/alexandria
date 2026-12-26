import type {Idea} from '@alexandria/common/idea-schema'
import {describe, expect, it} from 'vitest'
import {buildContribution} from '../../shared/testing/build-contribution'
import {buildIdea} from '../../shared/testing/build-idea'
import {needsRethinking} from './needs-rethinking'

const NOW = Date.parse('2026-12-20T12:00:00.000Z')
const WITHIN_14_DAYS = '2026-12-06T12:00:01.000Z'
const EXACTLY_14_DAYS_AGO = '2026-12-06T12:00:00.000Z'
const OPEN_BLOCKING_QUESTION = {
  id: 'question-1',
  text: 'Who shares a kettle?',
  blocking: true,
  answer: null
}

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

describe('needsRethinking', () => {
  it('is true for less than 14 days after an Assumption was Refuted', () => {
    expect(needsRethinking(buildRefutedIdea(WITHIN_14_DAYS), false, NOW)).toBe(
      true
    )
    expect(
      needsRethinking(buildRefutedIdea(EXACTLY_14_DAYS_AGO), false, NOW)
    ).toBe(false)
  })

  it('counts a Contribution without a date as older', () => {
    expect(needsRethinking(buildRefutedIdea(null), false, NOW)).toBe(false)
  })

  it('counts from the latest time a still Refuted Assumption was Refuted', () => {
    const idea = buildRefutedIdea(EXACTLY_14_DAYS_AGO)
    const again = buildContribution({
      kind: 'assumption-state-changed',
      body: 'refuted',
      assumptionId: 'a1',
      createdAt: WITHIN_14_DAYS
    })
    const contributions = [again, ...idea.contributions]

    expect(needsRethinking({...idea, contributions}, false, NOW)).toBe(true)
    expect(
      needsRethinking(
        {
          ...idea,
          contributions: [
            ...idea.contributions,
            {...again, assumptionId: 'confirmed-since'}
          ]
        },
        false,
        NOW
      )
    ).toBe(false)
  })

  it.each<{waits: string; changes: Partial<Idea>}>([
    {
      waits: 'a Blocking Question has no answer',
      changes: {questions: [OPEN_BLOCKING_QUESTION]}
    },
    {waits: 'it can move on', changes: {missingRequirements: []}},
    {waits: 'it is Shelved', changes: {stage: 'shelved'}},
    {waits: 'it is Graduated', changes: {stage: 'graduated'}}
  ])('is false while $waits', ({changes}) => {
    expect(
      needsRethinking(buildRefutedIdea(WITHIN_14_DAYS, changes), false, NOW)
    ).toBe(false)
  })

  it('is true while only a Question that is not Blocking is open', () => {
    const questions = [{...OPEN_BLOCKING_QUESTION, blocking: false}]

    expect(
      needsRethinking(buildRefutedIdea(WITHIN_14_DAYS, {questions}), false, NOW)
    ).toBe(true)
  })

  it('does not count a change of the Assumption to another state', () => {
    const {contributions, ...idea} = buildRefutedIdea(WITHIN_14_DAYS)
    const confirmed = contributions.map((contribution) => ({
      ...contribution,
      body: 'confirmed'
    }))

    expect(
      needsRethinking({...idea, contributions: confirmed}, false, NOW)
    ).toBe(false)
  })

  it('is false while a Proposal waits', () => {
    expect(needsRethinking(buildRefutedIdea(WITHIN_14_DAYS), true, NOW)).toBe(
      false
    )
  })

  it('is true for an Other Idea, which has no stage to move to', () => {
    expect(
      needsRethinking(
        buildRefutedIdea(WITHIN_14_DAYS, {
          ideaType: 'other',
          stage: null,
          missingRequirements: [],
          questions: [OPEN_BLOCKING_QUESTION]
        }),
        false,
        NOW
      )
    ).toBe(true)
  })
})
