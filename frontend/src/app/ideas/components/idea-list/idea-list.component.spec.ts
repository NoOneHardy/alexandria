import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal, WritableSignal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import type {FieldTree} from '@angular/forms/signals'
import {provideRouter} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import type {ProposalKind} from '@alexandria/common/proposal-kind-schema'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildMergeProposal} from '../../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import type {IdeaGroupOption} from '../../models/idea-group-option'
import type {IdeaListState} from '../../models/idea-list-state'
import type {IdeaGroupChoice} from '../../models/idea-group-choice'
import type {IdeaListFilter} from '../../models/idea-list-filter'
import {IdeaListViewService} from '../../services/idea-list-view.service'
import {IdeasService} from '../../../shared/services/ideas.service'
import {buildContribution} from '../../../shared/testing/build-contribution'
import {buildIdea} from '../../../shared/testing/build-idea'
import {IdeaListComponent} from './idea-list.component'

const KETTLE = buildIdea({id: 'kettle'})
const TEAPOT = buildIdea({id: 'teapot', stage: 'shelved'})
const KETTLE_SHOP = buildIdea({
  id: 'kettle-shop',
  title: 'Samovar shop',
  ideaType: 'business',
  stage: 'explored'
})
const TEA_GARDEN = buildIdea({
  id: 'tea-garden',
  title: 'Samovar garden',
  ideaType: 'other',
  stage: null
})
const NO_FILTER = {search: '', ideaType: null, problemId: null}
const FIRST_VISIT = '2026-12-10T08:00:00.000Z'

interface IdeaList {
  mergeSelectionForm: FieldTree<Record<string, boolean>>
  originals: Signal<Idea[]>
  cancelMerge: () => void
  openProposalKinds: Signal<ReadonlyMap<string, ProposalKind>>
  openProposalsLoadFailed: Signal<boolean>
  state: Signal<IdeaListState>
  groupOptions: Signal<IdeaGroupOption[]>
  shownGroup: Signal<IdeaGroupOption>
  resultSummary: Signal<string>
  noResultMessage: Signal<string>
  activeFilterCount: Signal<number>
  ideaIdsChangedByAgents: Signal<ReadonlySet<string>>
  chooseGroup: (group: IdeaGroupChoice) => void
  clearFilters: () => void
  clearSearchAndFilters: () => void
  retryLoading: () => Promise<void>
}

describe('IdeaListComponent', () => {
  let list: IdeaList
  let http: HttpTestingController

  let filter: WritableSignal<IdeaListFilter>

  beforeEach(async () => {
    localStorage.clear()
    vi.useFakeTimers({toFake: ['Date']})
    vi.setSystemTime(new Date(FIRST_VISIT))
    startList()
    await reload([KETTLE, TEAPOT])
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function buildList(): IdeaList {
    return TestBed.createComponent(IdeaListComponent)
      .componentInstance as unknown as IdeaList
  }

  // A list in a browser tab of its own, before its first Ideas arrive.
  function startList(): void {
    TestBed.resetTestingModule()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    list = buildList()
    http = TestBed.inject(HttpTestingController)
    filter = TestBed.inject(IdeaListViewService).filter
  }

  function countByGroup(): Record<string, number> {
    return Object.fromEntries(
      list
        .groupOptions()
        .filter(({ideas}) => ideas.length > 0)
        .map(({key, ideas}) => [key, ideas.length])
    )
  }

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

  it('marks every Idea that an open Proposal concerns with its kind, the Core Statement first', async () => {
    flushResponse(http.expectOne('/api/proposals?state=open'), [
      buildProposal({id: 'proposal-1', ideaId: KETTLE.id}),
      buildMergeProposal({
        id: 'proposal-2',
        originals: [KETTLE, TEAPOT].map(({id, title}) => ({id, title}))
      })
    ])
    await settle()

    expect([...list.openProposalKinds()]).toEqual([
      [KETTLE.id, 'core-statement-rewrite'],
      [TEAPOT.id, 'merge']
    ])
    expect(list.openProposalsLoadFailed()).toBe(false)
  })

  it('says when the open Proposals could not be loaded', async () => {
    flushResponse(http.expectOne('/api/proposals?state=open'), null, 500)
    await settle()

    expect([...list.openProposalKinds()]).toEqual([])
    expect(list.openProposalsLoadFailed()).toBe(true)
  })

  describe('the states of the page', () => {
    it('is loading until the first Ideas arrive, and keeps showing Ideas while they load again', async () => {
      startList()
      expect(list.state()).toBe('loading')

      await reload([KETTLE])
      expect(list.state()).toBe('loaded')

      void TestBed.inject(IdeasService).load()
      expect(list.state()).toBe('loaded')
      await reload([KETTLE])
    })

    it('is the first use when there is no Idea', async () => {
      await reload([])

      expect(list.state()).toBe('first-use')
    })

    it('says when the Ideas could not be loaded, and loads them on another try', async () => {
      startList()
      flushResponse(http.expectOne('/api/ideas'), null, 500)
      await settle()
      expect(list.state()).toBe('not-loaded')

      const retrying = list.retryLoading()
      expect(list.state()).toBe('loading')
      flushResponse(http.expectOne('/api/ideas'), [KETTLE])
      await retrying

      expect(list.state()).toBe('loaded')
    })
  })

  describe('the groups', () => {
    beforeEach(async () => {
      await reload([TEAPOT, TEA_GARDEN, KETTLE_SHOP, KETTLE])
    })

    it('shows the first group that holds an Idea until another is chosen', async () => {
      expect(list.shownGroup().key).toBe('spark')
      expect(list.shownGroup().ideas).toEqual([KETTLE])

      await reload([TEAPOT, TEA_GARDEN])
      expect(list.shownGroup().key).toBe('other')

      list.chooseGroup('shelved')
      expect(list.shownGroup().key).toBe('shelved')
      expect(list.shownGroup().ideas).toEqual([TEAPOT])
    })

    it('counts every Idea of a group, and with a filter only those that pass it', () => {
      expect(countByGroup()).toEqual({
        spark: 1,
        explored: 1,
        other: 1,
        shelved: 1
      })
      expect(list.resultSummary()).toBe('Spark: 1')

      filter.set({...NO_FILTER, ideaType: 'business'})

      expect(countByGroup()).toEqual({explored: 1})
      expect(list.shownGroup().key).toBe('spark')
      expect(list.shownGroup().ideas).toEqual([])
      expect(list.activeFilterCount()).toBe(1)
    })

    it('searches every group and counts the matches in each', () => {
      filter.set({...NO_FILTER, search: 'samovar'})

      expect(list.shownGroup().key).toBe('all')
      expect(list.shownGroup().ideas).toEqual([KETTLE_SHOP, TEA_GARDEN])
      expect(countByGroup()).toEqual({all: 2, explored: 1, other: 1})
      expect(list.resultSummary()).toBe('2 found in all groups')

      list.chooseGroup('other')

      expect(list.shownGroup().ideas).toEqual([TEA_GARDEN])
      expect(list.resultSummary()).toBe('1 found in Other')
    })

    it('says why a group shows no Idea', () => {
      list.chooseGroup('ready')
      expect(list.noResultMessage()).toBe('No Idea in “Ready” right now.')

      filter.set({...NO_FILTER, ideaType: 'business'})
      expect(list.noResultMessage()).toBe(
        'No Idea in “Ready” matches the search and filters.'
      )

      filter.set({...NO_FILTER, search: 'teacup'})
      expect(list.noResultMessage()).toBe(
        'No Idea matches the search and filters.'
      )
    })

    it('clears the filters alone, or the search with them', () => {
      filter.set({search: 'samovar', ideaType: 'business', problemId: 'tea'})
      expect(list.activeFilterCount()).toBe(2)

      list.clearFilters()
      expect(filter()).toEqual({...NO_FILTER, search: 'samovar'})

      list.clearSearchAndFilters()
      expect(filter()).toEqual(NO_FILTER)
      expect(list.shownGroup().key).toBe('spark')
    })

    it('finds group, search and filters as they were when the list is opened again', () => {
      list.chooseGroup('shelved')
      filter.set({...NO_FILTER, ideaType: 'software'})

      list = buildList()

      expect(list.shownGroup().key).toBe('shelved')
      expect(list.shownGroup().ideas).toEqual([TEAPOT])
      expect(list.activeFilterCount()).toBe(1)
    })
  })

  it('forgets the visits of Ideas that are no longer in the list', async () => {
    localStorage.setItem('alexandria-idea-visit:kettle', '1')
    localStorage.setItem('alexandria-idea-visit:samovar', '1')
    startList()

    await reload([KETTLE])
    await settle()

    expect(localStorage.getItem('alexandria-idea-visit:kettle')).toBe('1')
    expect(localStorage.getItem('alexandria-idea-visit:samovar')).toBeNull()
  })

  it('marks the Ideas that Agents changed since the last visit', async () => {
    const byAgent = buildContribution({
      kind: 'note',
      body: 'Kettles lose heat fast',
      agentClientId: 'research-agent',
      agentName: 'Research Agent',
      createdAt: '2026-12-11T08:00:00.000Z'
    })
    const byPerson = {...byAgent, agentClientId: null, agentName: null}

    await reload([
      {...KETTLE, contributions: [byAgent]},
      {...TEAPOT, contributions: [byPerson]}
    ])

    expect([...list.ideaIdsChangedByAgents()]).toEqual([KETTLE.id])
  })
})
