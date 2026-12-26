import {TestBed} from '@angular/core/testing'
import {beforeEach, describe, expect, it} from 'vitest'
import {DraftService} from '../../shared/services/draft.service'
import {buildMergeProposal} from '../../shared/testing/build-merge-proposal'
import {MergeEditsService} from './merge-edits.service'

const PROPOSAL = buildMergeProposal({id: 'proposal-1'})
const {title, coreStatement} = PROPOSAL

describe('MergeEditsService', () => {
  let edits: MergeEditsService
  let drafts: DraftService

  beforeEach(() => {
    sessionStorage.clear()
    edits = TestBed.inject(MergeEditsService)
    drafts = TestBed.inject(DraftService)
  })

  it.each([
    {title: 'Mine', coreStatement},
    {title, coreStatement: 'Mine'}
  ])('keeps an edit of only one of the texts', (texts) => {
    edits.keep(PROPOSAL, texts)

    expect(edits.read(PROPOSAL.id)).toEqual(texts)
  })

  it('forgets an edit that was taken back', () => {
    edits.keep(PROPOSAL, {title: 'Mine', coreStatement})
    edits.keep(PROPOSAL, {title, coreStatement})

    expect(edits.read(PROPOSAL.id)).toBeNull()
  })

  it('knows the reason for a rejection, unless it is blank', () => {
    const rejectKey = edits.buildRejectKey(PROPOSAL.id)
    drafts.keep(rejectKey, ' One boils water ')
    expect(edits.readRejectionReason(PROPOSAL.id)).toBe('One boils water')

    drafts.keep(rejectKey, '  ')
    expect(edits.readRejectionReason(PROPOSAL.id)).toBeNull()
  })

  it('forgets everything that was written for a decided Proposal', () => {
    edits.keep(PROPOSAL, {title: 'Mine', coreStatement})
    drafts.keep(edits.buildRejectKey(PROPOSAL.id), 'One boils water')

    edits.discardAll(PROPOSAL.id)

    expect(drafts.listKeys()).toEqual([])
  })
})
