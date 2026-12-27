import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import {TestBed} from '@angular/core/testing'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {DraftService} from '../../shared/services/draft.service'
import {IdeasService} from '../../shared/services/ideas.service'
import {buildContribution} from '../../shared/testing/build-contribution'
import {buildIdea} from '../../shared/testing/build-idea'
import {buildMergeProposal} from '../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../shared/testing/build-proposal'
import {flushResponse} from '../../shared/testing/flush-response'
import {settle} from '../../shared/testing/settle'
import {NeedsYouService} from './needs-you.service'

const NOW = '2026-12-20T12:00:00.000Z'

function buildChangedIdea(
  id: string,
  createdAt: string | null,
  changes: Partial<Idea> = {}
): Idea {
  return buildIdea({
    id,
    contributions: [buildContribution({kind: 'captured', body: id, createdAt})],
    ...changes
  })
}

// Each can move to its next stage, and they are listed in this order.
const CUP = buildChangedIdea('cup', '2026-12-19T08:00:00.000Z')
const POT = buildChangedIdea('pot', '2026-12-18T08:00:00.000Z')
const TRAY = buildChangedIdea('tray', '2026-12-17T08:00:00.000Z')
const UNDATED = buildChangedIdea('undated', null)
const QUIET = buildChangedIdea('quiet', '2026-12-19T09:00:00.000Z', {
  missingRequirements: ['problem']
})

function listOriginals(...ideas: Idea[]): {id: string; title: string}[] {
  return ideas.map(({id, title}) => ({id, title}))
}

describe('NeedsYouService', () => {
  let needsYou: NeedsYouService
  let http: HttpTestingController

  beforeEach(() => {
    sessionStorage.clear()
    vi.useFakeTimers({toFake: ['Date']})
    vi.setSystemTime(new Date(NOW))
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    })
    needsYou = TestBed.inject(NeedsYouService)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function answer(ideas: Idea[], proposals: Proposal[] | null = []): void {
    flushResponse(http.expectOne('/api/ideas'), ideas)
    flushResponse(
      http.expectOne('/api/proposals?state=open'),
      proposals,
      proposals === null ? 500 : 200
    )
  }

  async function open(
    ideas: Idea[],
    proposals: Proposal[] | null = []
  ): Promise<void> {
    const opening = needsYou.open()
    answer(ideas, proposals)
    await opening
  }

  function listKeys(): string[] {
    return needsYou.entries().map(({key}) => key)
  }

  function save(idea: Idea): void {
    TestBed.inject(IdeasService).showSaved({...idea, version: idea.version + 1})
  }

  it('orders by reason, then by the latest change, and puts an undated one last', async () => {
    const asked = buildChangedIdea('asked', null, {
      stage: 'explored',
      questions: [{id: 'q', text: 'Who pays?', blocking: true, answer: null}]
    })
    const refuted = buildIdea({
      id: 'refuted',
      missingRequirements: ['problem'],
      assumptions: [{id: 'a', text: 'Tea', state: 'refuted', note: null}],
      contributions: [
        buildContribution({
          kind: 'assumption-state-changed',
          body: 'refuted',
          assumptionId: 'a',
          createdAt: NOW
        })
      ]
    })
    const proposed = buildChangedIdea('proposed', null)

    await open(
      [refuted, UNDATED, TRAY, asked, QUIET, POT, proposed, CUP],
      [buildProposal({id: 'rewrite', ideaId: proposed.id})]
    )

    expect(listKeys()).toEqual([
      'proposed',
      'asked',
      'cup',
      'pot',
      'tray',
      'undated',
      'refuted'
    ])
  })

  it('has one entry for a Merge of several Ideas, and one for each Merge of an Idea', async () => {
    const first = buildMergeProposal({
      id: 'merge-1',
      originals: listOriginals(POT, CUP)
    })
    const second = buildMergeProposal({
      id: 'merge-2',
      originals: listOriginals(TRAY, POT)
    })

    await open([POT, CUP, TRAY], [first, second])

    expect(needsYou.entries()).toEqual([
      {
        key: 'merge-1',
        ideaIds: ['cup', 'pot'],
        need: {kind: 'merge', proposals: [first]}
      },
      {
        key: 'merge-2',
        ideaIds: ['pot', 'tray'],
        need: {kind: 'merge', proposals: [second]}
      }
    ])
    expect(needsYou.lead()).toEqual({
      key: 'merge-1',
      ideaId: 'cup',
      mergeProposalId: 'merge-1'
    })
    expect(needsYou.needs().get('pot')).toEqual({
      kind: 'merge',
      proposals: [first, second]
    })
  })

  it('has an entry for a Merge beside the ones for new Core Statements of its Ideas', async () => {
    const merge = buildMergeProposal({
      id: 'merge',
      originals: listOriginals(POT, CUP)
    })
    const rewrites = [CUP, POT].map(({id}) =>
      buildProposal({id: `rewrite-${id}`, ideaId: id})
    )

    await open([POT, CUP], [merge, ...rewrites])

    expect(listKeys().toSorted()).toEqual(['cup', 'merge', 'pot'])
  })

  it('counts the 14 days anew each time the page is opened', async () => {
    const refuted = buildIdea({
      id: 'refuted',
      missingRequirements: ['problem'],
      assumptions: [{id: 'a', text: 'Tea', state: 'refuted', note: null}],
      contributions: [
        buildContribution({
          kind: 'assumption-state-changed',
          body: 'refuted',
          assumptionId: 'a',
          createdAt: NOW
        })
      ]
    })
    await open([refuted])
    expect(listKeys()).toEqual(['refuted'])

    vi.setSystemTime(new Date('2027-01-04T12:00:00.000Z'))
    expect(listKeys()).toEqual(['refuted'])
    await open([refuted])
    expect(listKeys()).toEqual([])
  })

  it('keeps the newest opening and the newest Proposals when older ones answer last', async () => {
    const older = needsYou.open()
    const olderIdeas = http.expectOne('/api/ideas')
    const olderProposals = http.expectOne('/api/proposals?state=open')
    const newer = needsYou.open()
    const newerIdeas = http.expectOne('/api/ideas')
    const newerProposals = http.expectOne('/api/proposals?state=open')

    flushResponse(newerProposals, [
      buildProposal({id: 'rewrite', ideaId: CUP.id})
    ])
    flushResponse(olderProposals, [])
    flushResponse(newerIdeas, [CUP])
    await newer
    expect(needsYou.needs().get('cup')?.kind).toBe('core-statement')
    vi.setSystemTime(new Date('2026-12-21T12:00:00.000Z'))
    flushResponse(olderIdeas, [CUP])
    await older

    expect(needsYou.openedAt()).toBe(Date.parse(NOW))
    expect(needsYou.needs().get('cup')?.kind).toBe('core-statement')
  })

  it('goes through the entries and starts over after the last one', async () => {
    await open([CUP, POT])
    expect(needsYou.lead()?.key).toBe('cup')
    expect(needsYou.leadPosition()).toBe(1)
    expect(needsYou.next()?.key).toBe('pot')

    needsYou.showNext()
    expect(needsYou.lead()?.key).toBe('pot')
    expect(needsYou.leadPosition()).toBe(2)

    needsYou.showNext()
    expect(needsYou.lead()?.key).toBe('cup')
  })

  it('stays with the only one', async () => {
    await open([CUP, QUIET])

    expect(needsYou.next()).toBeNull()
    needsYou.showNext()
    expect(needsYou.lead()?.key).toBe('cup')
  })

  it('leads with nothing while nothing needs the person', async () => {
    await open([QUIET])

    expect(needsYou.lead()).toBeNull()
    expect(needsYou.next()).toBeNull()
  })

  it('keeps the order while the Ideas change, stays with one that was dealt with and goes on after it', async () => {
    await open([CUP, POT, TRAY])
    needsYou.showNext()

    save({...POT, missingRequirements: ['problem']})
    save(
      buildChangedIdea('tray', NOW, {
        stage: 'explored',
        problems: TRAY.problems
      })
    )

    expect(listKeys()).toEqual(['cup', 'tray'])
    expect(needsYou.lead()?.key).toBe('pot')
    expect(needsYou.leadPosition()).toBeNull()
    expect(needsYou.next()?.key).toBe('tray')

    save(POT)
    expect(listKeys()).toEqual(['cup', 'pot', 'tray'])
  })

  it('puts what comes up after the page was opened at the end', async () => {
    await open([POT, TRAY])

    const refreshing = needsYou.refresh()
    answer([CUP, POT, TRAY])
    await refreshing

    expect(listKeys()).toEqual(['pot', 'tray', 'cup'])
  })

  it('fixes a new order when the page is opened again, and leads with the same entry', async () => {
    await open([POT, TRAY])

    await open([CUP, POT, TRAY])

    expect(listKeys()).toEqual(['cup', 'pot', 'tray'])
    expect(needsYou.lead()?.key).toBe('pot')
  })

  it('leads with the entry after one that was dealt with on another page', async () => {
    await open([CUP, POT, TRAY])
    needsYou.showNext()

    await open([CUP, {...POT, missingRequirements: ['problem']}, TRAY])

    expect(needsYou.lead()?.key).toBe('tray')
  })

  it('goes on to the first entry when the Idea it leads with is gone', async () => {
    await open([CUP, POT])
    needsYou.showNext()

    const refreshing = needsYou.refresh()
    answer([CUP])
    await refreshing

    expect(needsYou.lead()?.key).toBe('cup')
  })

  it('leads with the Idea whose save the end of the session interrupted', async () => {
    TestBed.inject(DraftService).keepInterruptedForm('quiet:first-step')

    await open([CUP, QUIET])

    expect(needsYou.lead()?.key).toBe('quiet')
  })

  it('leads with the Merge Proposal whose rejection the end of the session interrupted', async () => {
    TestBed.inject(DraftService).keepInterruptedForm('merge:reject')

    await open(
      [CUP, POT, TRAY],
      [
        buildMergeProposal({id: 'first', originals: listOriginals(CUP, TRAY)}),
        buildMergeProposal({id: 'merge', originals: listOriginals(POT, TRAY)})
      ]
    )

    expect(needsYou.lead()).toEqual({
      key: 'merge',
      ideaId: 'pot',
      mergeProposalId: 'merge'
    })
  })

  it('waits for the Idea a Merge made only while it reads everything again', async () => {
    await open(
      [CUP, POT],
      [buildMergeProposal({id: 'merge', originals: listOriginals(CUP, POT)})]
    )
    needsYou.showNewIdea('tea-set')

    const refreshing = needsYou.refresh()
    flushResponse(http.expectOne('/api/proposals?state=open'), [])
    await settle()
    expect(needsYou.lead()?.key).toBe('tea-set')
    flushResponse(http.expectOne('/api/ideas'), [{...CUP}, POT])
    await refreshing

    expect(needsYou.lead()?.key).toBe('cup')
  })

  it('knows what needs the person only once Ideas and Proposals are there', async () => {
    const opening = needsYou.open()
    expect(needsYou.opening()).toBe(true)
    flushResponse(http.expectOne('/api/ideas'), [CUP])
    await settle()
    expect(needsYou.opened()).toBe(false)

    flushResponse(http.expectOne('/api/proposals?state=open'), [])
    await opening

    expect(needsYou.opened()).toBe(true)
    expect(needsYou.opening()).toBe(false)
  })

  it('names the other reasons when only the Proposals fail, until another try works', async () => {
    const rewrite = buildProposal({id: 'rewrite', ideaId: CUP.id})
    await open([CUP], null)
    expect(needsYou.proposalsLoadFailed()).toBe(true)
    expect(needsYou.needs().get('cup')?.kind).toBe('move')

    const retrying = needsYou.loadProposals()
    expect(needsYou.proposalsLoading()).toBe(true)
    expect(needsYou.proposalsLoadFailed()).toBe(true)
    flushResponse(http.expectOne('/api/proposals?state=open'), [rewrite])

    expect(await retrying).toBe(true)
    expect(needsYou.proposalsLoading()).toBe(false)
    expect(needsYou.proposalsLoadFailed()).toBe(false)
    expect(needsYou.needs().get('cup')?.kind).toBe('core-statement')
  })

  it('forgets the Proposals known before when they can’t be loaded again', async () => {
    await open([CUP], [buildProposal({id: 'rewrite', ideaId: CUP.id})])

    const refreshing = needsYou.refresh()
    answer([CUP], null)

    await expect(refreshing).rejects.toThrow()
    expect(needsYou.needs().get('cup')?.kind).toBe('move')
  })

  it('says when the Ideas could not be loaded', async () => {
    const opening = needsYou.open()
    flushResponse(http.expectOne('/api/ideas'), null, 500)
    flushResponse(http.expectOne('/api/proposals?state=open'), [])

    await expect(opening).rejects.toThrow()
    expect(needsYou.opened()).toBe(false)
    expect(needsYou.opening()).toBe(false)
  })

  it('leads with the entry asked for on another page when it opens next, and only then', async () => {
    needsYou.leadWith('pot')
    await open([CUP, POT, TRAY])
    expect(needsYou.lead()?.key).toBe('pot')

    needsYou.showNext()
    await open([CUP, POT, TRAY])
    expect(needsYou.lead()?.key).toBe('tray')

    needsYou.leadWith('cup')
    await open([CUP, POT, TRAY])
    expect(needsYou.lead()?.key).toBe('cup')
  })

  it('leads with the first entry when the one asked for needs nobody any more', async () => {
    needsYou.leadWith(QUIET.id)
    await open([CUP, QUIET, POT])

    expect(needsYou.lead()?.key).toBe('cup')
  })

  it('leads with the entry asked for rather than one whose save was interrupted', async () => {
    TestBed.inject(DraftService).keepInterruptedForm('tray:title')
    needsYou.leadWith('pot')
    await open([CUP, POT, TRAY])

    expect(needsYou.lead()?.key).toBe('pot')
  })

  it('leads with the first entry when the one asked for needs nobody, also with an interrupted save', async () => {
    TestBed.inject(DraftService).keepInterruptedForm('tray:title')
    needsYou.leadWith(QUIET.id)
    await open([CUP, QUIET, TRAY])

    expect(needsYou.lead()?.key).toBe('cup')
  })

  it('goes back to an interrupted save only when it opens for the first time', async () => {
    await open([CUP, POT, TRAY])
    TestBed.inject(DraftService).keepInterruptedForm('tray:title')
    await open([CUP, POT, TRAY])

    expect(needsYou.lead()?.key).toBe('cup')
  })

  it('leads with the first entry although another page knew only some of the Ideas', async () => {
    const loading = TestBed.inject(IdeasService).load()
    flushResponse(http.expectOne('/api/ideas'), [POT])
    await loading
    expect(needsYou.lead()?.key).toBe('pot')
    await open([CUP, POT])

    expect(needsYou.lead()?.key).toBe('cup')
  })
})
