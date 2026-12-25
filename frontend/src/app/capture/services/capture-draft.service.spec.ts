import {TestBed} from '@angular/core/testing'
import {expect, it} from 'vitest'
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
