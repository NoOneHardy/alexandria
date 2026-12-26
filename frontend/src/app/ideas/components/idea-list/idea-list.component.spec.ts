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
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import type {IdeaGroupOption} from '../../models/idea-group-option'
import type {IdeaListState} from '../../models/idea-list-state'
import type {IdeaGroupChoice} from '../../../shared/models/idea-group-choice'
import type {IdeaListFilter} from '../../../shared/models/idea-list-filter'
import {IdeaListViewService} from '../../../shared/services/idea-list-view.service'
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
const NO_FILTER: IdeaListFilter = {search: '', ideaType: '', problemId: ''}
const FIRST_VISIT = '2026-12-10T08:00:00.000Z'

interface IdeaList {
  filteredProblem: Signal<{id: string; title: string | null} | null>
  onlyFilteredByProblem: Signal<boolean>
  problemName: Signal<string>
  mergeSelectionForm: FieldTree<Record<string, boolean>>
  originals: Signal<Idea[]>
  cancelMerge: () => void
  proposalNotes: Signal<ReadonlyMap<string, string>>
  openProposalsLoadFailed: Signal<boolean>
  openProposalsLoading: Signal<boolean>
  retryLoadingOpenProposals: () => Promise<void>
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

  it('notes the open Proposals at the Ideas they concern', async () => {
    flushResponse(http.expectOne('/api/proposals?state=open'), [
      buildProposal({id: 'proposal-1', ideaId: KETTLE.id})
    ])
    await settle()

    expect([...list.proposalNotes()]).toEqual([
      [KETTLE.id, 'Proposal to decide']
    ])
    expect(list.openProposalsLoadFailed()).toBe(false)
  })

  it('notes nothing at a Shelved Idea', async () => {
    flushResponse(http.expectOne('/api/proposals?state=open'), [
      buildProposal({id: 'proposal-1', ideaId: KETTLE.id}),
      buildProposal({id: 'proposal-2', ideaId: TEAPOT.id})
    ])
    await settle()

    expect([...list.proposalNotes().keys()]).toEqual([KETTLE.id])
  })

  it('says when the open Proposals could not be loaded, until another try works', async () => {
    flushResponse(http.expectOne('/api/proposals?state=open'), null, 500)
    await settle()
    expect([...list.proposalNotes()]).toEqual([])
    expect(list.openProposalsLoadFailed()).toBe(true)
    expect(list.openProposalsLoading()).toBe(false)

    const retrying = list.retryLoadingOpenProposals()
    expect(list.openProposalsLoading()).toBe(true)
    // The message stays until the answer is there, and a second press does nothing.
    expect(list.openProposalsLoadFailed()).toBe(true)
    await list.retryLoadingOpenProposals()
    flushResponse(http.expectOne('/api/proposals?state=open'), [
      buildProposal({id: 'proposal-1', ideaId: KETTLE.id})
    ])
    await retrying

    expect(list.openProposalsLoadFailed()).toBe(false)
    expect(list.openProposalsLoading()).toBe(false)
    expect(list.proposalNotes().has(KETTLE.id)).toBe(true)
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

    it('names the Problem whose Ideas it shows, from every group', async () => {
      const tea = {id: 'tea', title: 'Cold tea', statement: 'Tea goes cold'}
      await reload([KETTLE, {...KETTLE_SHOP, problems: [tea]}])
      filter.set({...NO_FILTER, problemId: 'tea'})

      expect(list.filteredProblem()).toEqual({id: 'tea', title: 'Cold tea'})
      expect(list.shownGroup().key).toBe('all')
      expect(list.onlyFilteredByProblem()).toBe(true)

      filter.set({...NO_FILTER, problemId: 'tea', search: 'samovar'})
      expect(list.onlyFilteredByProblem()).toBe(false)
    })

    it('still names the Problem once no Idea is linked to it any more', async () => {
      const tea = {id: 'tea', title: 'Cold tea', statement: 'Tea goes cold'}
      await reload([{...KETTLE, problems: [tea]}])
      filter.set({...NO_FILTER, problemId: 'tea'})
      TestBed.tick()

      await reload([KETTLE])

      expect(list.problemName()).toBe('“Cold tea”')
      expect(list.shownGroup().ideas).toEqual([])
    })

    it('has no Title for a Problem it never saw an Idea of', () => {
      filter.set({...NO_FILTER, problemId: 'gone'})

      expect(list.filteredProblem()).toEqual({id: 'gone', title: null})
      expect(list.shownGroup().ideas).toEqual([])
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
