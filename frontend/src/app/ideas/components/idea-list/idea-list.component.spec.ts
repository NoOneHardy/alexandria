import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal, WritableSignal} from '@angular/core'
import {TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {buildMergeProposal} from '../../../shared/testing/build-merge-proposal'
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

const KETTLE = buildIdea({id: 'kettle', missingRequirements: ['problem']})
const TEAPOT = buildIdea({id: 'teapot', stage: 'shelved'})
const KETTLE_SHOP = buildIdea({
  id: 'kettle-shop',
  title: 'Samovar shop',
  ideaType: 'business',
  stage: 'explored',
  missingRequirements: ['scale']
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
        .filter(({entries}) => entries.length > 0)
        .map(({key, entries}) => [key, entries.length])
    )
  }

  function listShownIdeas(): Idea[] {
    return list.shownGroup().entries.map(({idea}) => idea)
  }

  async function answerProposals(proposals: Proposal[]): Promise<void> {
    for (const request of http.match('/api/proposals?state=open')) {
      flushResponse(request, proposals)
    }
    await settle()
  }

  async function reload(ideas: Idea[]): Promise<void> {
    const loading = TestBed.inject(IdeasService).load()
    for (const request of http.match('/api/ideas')) {
      flushResponse(request, ideas)
    }
    await loading
    await answerProposals([])
  }

  describe('the states of the page', () => {
    it('is loading until the first Ideas arrive, and keeps showing Ideas while they load again', async () => {
      startList()
      expect(list.state()).toBe('loading')

      flushResponse(http.expectOne('/api/ideas'), [KETTLE])
      await settle()
      expect(list.state()).toBe('loading')
      await answerProposals([])
      expect(list.state()).toBe('loaded')

      void TestBed.inject(IdeasService).load()
      expect(list.state()).toBe('loaded')
      await reload([KETTLE])
    })

    it('is the first use when there is no Idea', async () => {
      await reload([])

      expect(list.state()).toBe('first-use')
    })

    it('shows the group of the first Idea once it is captured', async () => {
      startList()
      flushResponse(http.expectOne('/api/ideas'), [])
      await answerProposals([])
      TestBed.tick()
      expect(list.state()).toBe('first-use')

      await reload([KETTLE])
      TestBed.tick()

      expect(list.shownGroup().key).toBe('spark')
      expect(listShownIdeas()).toEqual([KETTLE])
    })

    it('says when the Ideas could not be loaded, and loads them on another try', async () => {
      startList()
      flushResponse(http.expectOne('/api/ideas'), null, 500)
      await answerProposals([])
      expect(list.state()).toBe('not-loaded')

      const retrying = list.retryLoading()
      expect(list.state()).toBe('loading')
      flushResponse(http.expectOne('/api/ideas'), [KETTLE])
      await answerProposals([])
      await retrying

      expect(list.state()).toBe('loaded')
    })
  })

  describe('the groups', () => {
    beforeEach(async () => {
      await reload([TEAPOT, TEA_GARDEN, KETTLE_SHOP, KETTLE])
    })

    it('shows what needs the person until another group is chosen', async () => {
      const movable = {...KETTLE, missingRequirements: []}
      expect(list.shownGroup().key).toBe('needs-you')
      expect(listShownIdeas()).toEqual([])
      expect(list.noResultMessage()).toBe('No Idea in “Needs you” right now.')

      await reload([TEAPOT, movable])
      expect(listShownIdeas()).toEqual([movable])
      expect(list.resultSummary()).toBe('Needs you: 1')

      list.chooseGroup('shelved')
      expect(list.shownGroup().key).toBe('shelved')
      expect(listShownIdeas()).toEqual([TEAPOT])
    })

    it('shows a Merge as one row while one of its Ideas matches', async () => {
      const merge = buildMergeProposal({
        id: 'merge',
        originals: [KETTLE, KETTLE_SHOP].map(({id, title}) => ({id, title}))
      })
      startList()
      flushResponse(http.expectOne('/api/ideas'), [KETTLE, KETTLE_SHOP])
      await answerProposals([merge])
      const need = {kind: 'merge', proposals: [merge]}

      expect(list.shownGroup().entries).toEqual([
        {key: 'merge', idea: KETTLE, need}
      ])

      filter.set({...NO_FILTER, ideaType: 'business'})
      expect(list.shownGroup().entries).toEqual([
        {key: 'merge', idea: KETTLE_SHOP, need}
      ])

      filter.set({...NO_FILTER, ideaType: 'other'})
      expect(list.shownGroup().entries).toEqual([])
    })

    it('gives an Idea its reason in every group', async () => {
      const movable = {...KETTLE, missingRequirements: []}
      const need = {kind: 'move', nextStage: 'explored'}
      await reload([movable])

      list.chooseGroup('spark')
      expect(list.shownGroup().entries).toEqual([
        {key: KETTLE.id, idea: movable, need}
      ])

      filter.set({...NO_FILTER, search: 'kettle'})
      expect(list.shownGroup().entries).toEqual([
        {key: KETTLE.id, idea: movable, need}
      ])
    })

    it('counts every Idea of a group, and with a filter only those that pass it', () => {
      list.chooseGroup('spark')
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
      expect(listShownIdeas()).toEqual([])
      expect(list.activeFilterCount()).toBe(1)
    })

    it('searches every group and counts the matches in each', () => {
      filter.set({...NO_FILTER, search: 'samovar'})

      expect(list.shownGroup().key).toBe('all')
      expect(listShownIdeas()).toEqual([KETTLE_SHOP, TEA_GARDEN])
      expect(countByGroup()).toEqual({all: 2, explored: 1, other: 1})
      expect(list.resultSummary()).toBe('2 found in all groups')

      list.chooseGroup('other')

      expect(listShownIdeas()).toEqual([TEA_GARDEN])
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
      expect(listShownIdeas()).toEqual([])
    })

    it('has no Title for a Problem it never saw an Idea of', async () => {
      const tea = {id: 'tea', title: 'Cold tea', statement: 'Tea goes cold'}
      await reload([{...KETTLE, problems: [tea]}])
      filter.set({...NO_FILTER, problemId: 'tea'})
      TestBed.tick()

      filter.set({...NO_FILTER, problemId: 'gone'})

      expect(list.filteredProblem()).toEqual({id: 'gone', title: null})
      expect(listShownIdeas()).toEqual([])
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
      list.chooseGroup('spark')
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
      expect(listShownIdeas()).toEqual([TEAPOT])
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
