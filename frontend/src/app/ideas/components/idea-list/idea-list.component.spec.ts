import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import type {FieldTree} from '@angular/forms/signals'
import {provideRouter} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import {buildMergeProposal} from '../../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import {IdeasService} from '../../services/ideas.service'
import {buildIdea} from '../../testing/build-idea'
import {IdeaListComponent} from './idea-list.component'

const KETTLE = buildIdea({id: 'kettle'})
const TEAPOT = buildIdea({id: 'teapot', stage: 'shelved'})

interface IdeaList {
  mergeSelectionForm: FieldTree<Record<string, boolean>>
  originals: Signal<Idea[]>
  cancelMerge: () => void
  ideaIdsWithOpenProposals: Signal<ReadonlySet<string>>
  openProposalsLoadFailed: Signal<boolean>
}

describe('IdeaListComponent', () => {
  let list: IdeaList
  let http: HttpTestingController

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    list = TestBed.createComponent(IdeaListComponent)
      .componentInstance as unknown as IdeaList
    http = TestBed.inject(HttpTestingController)
    await reload([KETTLE, TEAPOT])
  })

  async function reload(ideas: Idea[]): Promise<void> {
    const loading = TestBed.inject(IdeasService).load()
    for (const request of http.match('/api/ideas')) {
      flushResponse(request, ideas)
    }
    await loading
  }

  function select(...ideas: Idea[]): void {
    for (const {id} of ideas) {
      list.mergeSelectionForm[id]?.().value.set(true)
    }
  }

  it('offers only Ideas that can be merged', async () => {
    await reload([
      KETTLE,
      TEAPOT,
      buildIdea({id: 'other', ideaType: 'other', stage: null}),
      buildIdea({id: 'graduated', stage: 'graduated'}),
      buildIdea({id: 'merged', mergedIntoTitle: 'Warm tea set'})
    ])

    expect(Object.keys(list.mergeSelectionForm().value())).toEqual([
      KETTLE.id,
      TEAPOT.id
    ])
  })

  it('keeps the selection over a reload, at the current versions and without Ideas that are gone', async () => {
    select(KETTLE, TEAPOT)
    expect(list.originals()).toEqual([KETTLE, TEAPOT])

    const changedKettle = {...KETTLE, version: 2}
    await reload([changedKettle])

    expect(list.originals()).toEqual([changedKettle])
  })

  it('clears the selection when the Merge is cancelled', () => {
    select(KETTLE, TEAPOT)

    list.cancelMerge()

    expect(list.originals()).toEqual([])
  })

  it('marks every Idea that an open Proposal concerns', async () => {
    flushResponse(http.expectOne('/api/proposals?state=open'), [
      buildProposal({id: 'proposal-1', ideaId: KETTLE.id}),
      buildMergeProposal({
        id: 'proposal-2',
        originals: [KETTLE, TEAPOT].map(({id, title}) => ({id, title}))
      })
    ])
    await settle()

    expect([...list.ideaIdsWithOpenProposals()]).toEqual([KETTLE.id, TEAPOT.id])
    expect(list.openProposalsLoadFailed()).toBe(false)
  })

  it('says when the open Proposals could not be loaded', async () => {
    flushResponse(http.expectOne('/api/proposals?state=open'), null, 500)
    await settle()

    expect([...list.ideaIdsWithOpenProposals()]).toEqual([])
    expect(list.openProposalsLoadFailed()).toBe(true)
  })
})
