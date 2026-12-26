import {TestBed} from '@angular/core/testing'
import {describe, expect, it} from 'vitest'
import {buildProblem} from '../../shared/testing/build-problem'
import {CaptureDraftService} from './capture-draft.service'

const KETTLE = {id: 'kettle', title: 'Tea-minded kettle'}

it('gives an Idea one kind of Link at most, which the same kind again removes', () => {
  TestBed.configureTestingModule({providers: [CaptureDraftService]})
  const drafts = TestBed.inject(CaptureDraftService)
  expect(drafts.findLinkType(KETTLE.id)).toBeNull()

  drafts.toggleLink(KETTLE, 'builds-on')
  expect(drafts.links()).toEqual([{type: 'builds-on', linkedIdea: KETTLE}])

  drafts.toggleLink(KETTLE, 'conflicts-with')
  expect(drafts.links()).toEqual([{type: 'conflicts-with', linkedIdea: KETTLE}])

  drafts.toggleLink(KETTLE, 'conflicts-with')
  expect(drafts.links()).toEqual([])
})

describe('Problems of a new Idea', () => {
  const COLD_TEA = buildProblem({id: 'tea', title: 'Cold tea'})

  it('links a Problem once that was found and chosen before it turned out to be saved', () => {
    TestBed.configureTestingModule({providers: [CaptureDraftService]})
    const drafts = TestBed.inject(CaptureDraftService)
    drafts.keepNewProblem(COLD_TEA, null)
    const [placed] = drafts.newProblems()
    if (placed === undefined) throw new Error('No new Problem')
    drafts.linkProblem(COLD_TEA)

    drafts.replaceWithAdded(placed.id, COLD_TEA)

    expect(drafts.problems().map(({id}) => id)).toEqual([COLD_TEA.id])
    expect(drafts.addedTitles()).toEqual([COLD_TEA.title])
  })

  it('treats the Problem it was started for like any other once it is linked again', () => {
    TestBed.configureTestingModule({providers: [CaptureDraftService]})
    const drafts = TestBed.inject(CaptureDraftService)
    drafts.startFor(COLD_TEA)
    expect(drafts.forProblem()?.id).toBe(COLD_TEA.id)
    expect(drafts.otherProblems()).toEqual([])

    drafts.unlinkProblem(COLD_TEA.id)
    drafts.linkProblem(COLD_TEA)

    expect(drafts.forProblem()).toBeNull()
    expect(drafts.otherProblems()).toHaveLength(1)
  })
})
