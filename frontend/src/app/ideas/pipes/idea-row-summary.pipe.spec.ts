import type {Assumption} from '@alexandria/common/assumption-schema'
import type {Question} from '@alexandria/common/question-schema'
import {describe, expect, it} from 'vitest'
import {buildContribution} from '../../shared/testing/build-contribution'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildIdeaProblem} from '../../shared/testing/build-idea-problem'
import {buildLink} from '../testing/build-link'
import {IdeaRowSummaryPipe} from './idea-row-summary.pipe'

function buildQuestion(id: string, answer: string | null): Question {
  return {id, text: `Question ${id}`, blocking: false, answer}
}

function buildAssumption(id: string, state: Assumption['state']): Assumption {
  return {id, text: `Assumption ${id}`, state, note: null}
}

describe('IdeaRowSummaryPipe', () => {
  const pipe = new IdeaRowSummaryPipe()
  const EMPTY_IDEA = buildIdea({id: 'kettle'})

  it('says of every part of an Idea that holds nothing that it does', () => {
    expect(pipe.transform(EMPTY_IDEA, 'problems')).toBe('None yet')
    expect(pipe.transform(EMPTY_IDEA, 'scale')).toBe('Not set yet')
    expect(pipe.transform(EMPTY_IDEA, 'questions')).toBe('None yet')
    expect(pipe.transform(EMPTY_IDEA, 'assumptions')).toBe('None yet')
    expect(pipe.transform(EMPTY_IDEA, 'first-step')).toBe('Not written yet')
    expect(pipe.transform(EMPTY_IDEA, 'notes')).toBe('None yet')
    expect(pipe.transform(EMPTY_IDEA, 'links')).toBe('None yet')
  })

  it('names the Problems by their Titles', () => {
    const idea = buildIdea({
      id: 'kettle',
      problems: [
        buildIdeaProblem({id: 'cold-tea', title: 'Cold tea'}),
        buildIdeaProblem({id: 'loud-kettle', title: 'Loud kettle'})
      ]
    })

    expect(pipe.transform(idea, 'problems')).toBe('Cold tea, Loud kettle')
  })

  it('names the Scale', () => {
    expect(
      pipe.transform(buildIdea({id: 'kettle', scale: 'large'}), 'scale')
    ).toBe('Large')
  })

  it('counts the Questions that are open and those answered', () => {
    const idea = buildIdea({
      id: 'kettle',
      questions: [
        buildQuestion('q1', null),
        buildQuestion('q2', 'Flatmates'),
        buildQuestion('q3', null)
      ]
    })

    expect(pipe.transform(idea, 'questions')).toBe('2 open, 1 answered')
  })

  it('counts the Assumptions by state and leaves out a state without any', () => {
    const idea = buildIdea({
      id: 'kettle',
      assumptions: [
        buildAssumption('a1', 'refuted'),
        buildAssumption('a2', 'untested'),
        buildAssumption('a3', 'untested')
      ]
    })

    expect(pipe.transform(idea, 'assumptions')).toBe('2 Untested, 1 Refuted')
  })

  it('gives the First Step itself', () => {
    expect(
      pipe.transform(
        buildIdea({id: 'kettle', firstStep: 'Ask five tea drinkers'}),
        'first-step'
      )
    ).toBe('Ask five tea drinkers')
  })

  it('counts the Notes and says when the last one was added', () => {
    const idea = buildIdea({
      id: 'kettle',
      contributions: [
        buildContribution({
          kind: 'note',
          body: 'It whistles',
          createdAt: '2025-03-01T12:00:00.000Z'
        }),
        buildContribution({
          kind: 'note',
          body: 'It sings',
          createdAt: '2025-03-04T12:00:00.000Z'
        }),
        buildContribution({
          kind: 'first-step-set',
          body: 'Ask five tea drinkers',
          createdAt: '2025-03-05T12:00:00.000Z'
        })
      ]
    })

    expect(pipe.transform(idea, 'notes')).toBe('2, last 4 Mar 2025')
  })

  it('only counts the Notes when the last one has no date', () => {
    const idea = buildIdea({
      id: 'kettle',
      contributions: [
        buildContribution({kind: 'note', body: 'It sings', createdAt: null})
      ]
    })

    expect(pipe.transform(idea, 'notes')).toBe('1')
  })

  it('leaves the Links of a Merge out, which the top of the Idea names', () => {
    const idea = buildIdea({
      id: 'kettle',
      links: [
        buildLink({id: 'l1', relationship: 'merged-from'}),
        buildLink({id: 'l2', relationship: 'merged-into'})
      ]
    })

    expect(pipe.transform(idea, 'links')).toBe('None yet')
  })

  it('names the linked Ideas by their Titles', () => {
    const idea = buildIdea({
      id: 'kettle',
      links: [
        buildLink({
          id: 'l1',
          relationship: 'builds-on',
          linkedIdea: {id: 'teapot', title: 'Teapot'}
        }),
        buildLink({
          id: 'l2',
          relationship: 'conflicts-with',
          linkedIdea: {id: 'cup', title: 'Cup'}
        })
      ]
    })

    expect(pipe.transform(idea, 'links')).toBe('Teapot, Cup')
  })
})
