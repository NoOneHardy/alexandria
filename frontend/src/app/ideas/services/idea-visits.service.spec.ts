import {TestBed} from '@angular/core/testing'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildContribution} from '../../shared/testing/build-contribution'
import {buildIdea} from '../../shared/testing/build-idea'
import {IdeaVisitsService} from './idea-visits.service'

const FIRST_USE = '2026-12-10T08:00:00.000Z'
const BEFORE_FIRST_USE = '2026-12-09T08:00:00.000Z'
const AFTER_FIRST_USE = '2026-12-11T08:00:00.000Z'
const VISIT = '2026-12-12T08:00:00.000Z'
const AFTER_VISIT = '2026-12-13T08:00:00.000Z'

function buildAgentNote(createdAt: string | null) {
  return buildContribution({
    kind: 'note',
    body: 'Kettles lose heat fast',
    agentClientId: 'research-agent',
    agentName: 'Research Agent',
    createdAt
  })
}

describe('IdeaVisitsService', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers()
    vi.setSystemTime(new Date(FIRST_USE))
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('marks an Idea that an Agent changed since this browser first opened the app', () => {
    const visits = TestBed.inject(IdeaVisitsService)

    expect(
      visits.wasChangedByAgents(
        buildIdea({
          id: 'kettle',
          contributions: [buildAgentNote(AFTER_FIRST_USE)]
        })
      )
    ).toBe(true)
    expect(
      visits.wasChangedByAgents(
        buildIdea({
          id: 'teapot',
          contributions: [buildAgentNote(BEFORE_FIRST_USE)]
        })
      )
    ).toBe(false)
  })

  it('leaves out what a person changed and Contributions without a date', () => {
    const visits = TestBed.inject(IdeaVisitsService)

    expect(
      visits.wasChangedByAgents(
        buildIdea({
          id: 'kettle',
          contributions: [
            buildContribution({
              kind: 'note',
              body: 'My own thought',
              createdAt: AFTER_FIRST_USE
            }),
            buildAgentNote(null)
          ]
        })
      )
    ).toBe(false)
  })

  it('takes the mark off a visited Idea until an Agent changes it again', () => {
    const visits = TestBed.inject(IdeaVisitsService)
    const kettle = buildIdea({
      id: 'kettle',
      contributions: [buildAgentNote(AFTER_FIRST_USE)]
    })
    const teapot = buildIdea({
      id: 'teapot',
      contributions: [buildAgentNote(AFTER_FIRST_USE)]
    })

    vi.setSystemTime(new Date(VISIT))
    visits.rememberVisit(kettle.id)

    expect(visits.wasChangedByAgents(kettle)).toBe(false)
    expect(visits.wasChangedByAgents(teapot)).toBe(true)
    expect(
      visits.wasChangedByAgents({
        ...kettle,
        contributions: [...kettle.contributions, buildAgentNote(AFTER_VISIT)]
      })
    ).toBe(true)
  })

  it('keeps the visits for the browser', () => {
    const kettle = buildIdea({
      id: 'kettle',
      contributions: [buildAgentNote(AFTER_FIRST_USE)]
    })
    const teapot = buildIdea({
      id: 'teapot',
      contributions: [buildAgentNote(BEFORE_FIRST_USE)]
    })
    TestBed.inject(IdeaVisitsService)
    vi.setSystemTime(new Date(VISIT))
    TestBed.inject(IdeaVisitsService).rememberVisit(kettle.id)

    TestBed.resetTestingModule()
    vi.setSystemTime(new Date(AFTER_VISIT))
    const visits = TestBed.inject(IdeaVisitsService)

    expect(visits.wasChangedByAgents(kettle)).toBe(false)
    expect(
      visits.wasChangedByAgents({
        ...teapot,
        contributions: [buildAgentNote(AFTER_FIRST_USE)]
      })
    ).toBe(true)
  })

  it('forgets the visits of Ideas that are gone, also for the browser', () => {
    const kettle = buildIdea({
      id: 'kettle',
      contributions: [buildAgentNote(AFTER_FIRST_USE)]
    })
    const teapot = {...kettle, id: 'teapot'}
    const visits = TestBed.inject(IdeaVisitsService)
    vi.setSystemTime(new Date(VISIT))
    visits.rememberVisit(kettle.id)
    visits.rememberVisit(teapot.id)

    visits.forgetAllBut([teapot.id])

    expect(visits.wasChangedByAgents(kettle)).toBe(true)
    expect(visits.wasChangedByAgents(teapot)).toBe(false)
    TestBed.resetTestingModule()
    const reopened = TestBed.inject(IdeaVisitsService)
    expect(reopened.wasChangedByAgents(kettle)).toBe(true)
    expect(reopened.wasChangedByAgents(teapot)).toBe(false)
  })

  it('starts over when what the browser kept can not be read', () => {
    localStorage.setItem('alexandria-first-visit', 'long ago')

    const visits = TestBed.inject(IdeaVisitsService)

    expect(
      visits.wasChangedByAgents(
        buildIdea({
          id: 'kettle',
          contributions: [buildAgentNote(AFTER_FIRST_USE)]
        })
      )
    ).toBe(true)
    expect(
      visits.wasChangedByAgents(
        buildIdea({
          id: 'teapot',
          contributions: [buildAgentNote(BEFORE_FIRST_USE)]
        })
      )
    ).toBe(false)
  })
})
