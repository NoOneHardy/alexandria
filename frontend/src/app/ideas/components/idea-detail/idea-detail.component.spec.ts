import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import {MatDialog} from '@angular/material/dialog'
import {provideRouter, Router} from '@angular/router'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {CustomBuildingSet} from '@alexandria/common/custom-building-set-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import {IDEA_TITLE_TAKEN_TYPE} from '@alexandria/common/idea-title-taken-type'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {flushResponse} from '../../../shared/testing/flush-response'
import type {SaveResult} from '../../../shared/models/save-result'
import {settle} from '../../../shared/testing/settle'
import {buildIdea} from '../../testing/build-idea'
import {buildLink} from '../../testing/build-link'
import {buildMergeProposal} from '../../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {IdeaDetailComponent} from './idea-detail.component'

const KETTLE = buildIdea({id: 'kettle'})
const TEAPOT = buildIdea({id: 'teapot'})
const CUP = buildIdea({id: 'cup'})
const PROPOSAL = buildProposal({id: 'proposal-1', ideaId: KETTLE.id})
const MERGE_PROPOSAL = buildMergeProposal({id: 'proposal-3'})
const TEAPOT_PROPOSAL = buildProposal({id: 'proposal-2', ideaId: TEAPOT.id})

interface IdeaDetail {
  idea: Signal<Idea | null>
  proposals: Signal<Proposal[]>
  customBuildingSet: Signal<CustomBuildingSet | null>
  linkableIdeas: Signal<Idea[] | null>
  mergedOriginalIds: Signal<ReadonlySet<string>>
  mergedInto: Signal<Pick<Idea, 'id' | 'title'> | null>
  loadFailed: Signal<boolean>
  saveFailed: Signal<boolean>
  refreshFailed: Signal<boolean>
  deleteRefusal: Signal<'conflict' | 'failed' | null>
  changedElsewhere: Signal<boolean>
  coreStatementForm: FieldTree<{coreStatement: string}>
  approveProposal: (approval: ApproveProposal) => Promise<SaveResult>
  delete: (idea: Idea) => Promise<void>
  graduate: (link: string) => Promise<boolean>
  ideaTypeForm: FieldTree<{ideaType: IdeaType | null}>
  addLink: (link: {type: 'builds-on'; linkedIdeaId: string}) => Promise<boolean>
  addNote: (text: string) => Promise<boolean>
  reload: () => Promise<void>
}

describe('IdeaDetailComponent', () => {
  let fixture: ComponentFixture<IdeaDetailComponent>
  let detail: IdeaDetail
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    fixture = TestBed.createComponent(IdeaDetailComponent)
    detail = fixture.componentInstance as unknown as IdeaDetail
    http = TestBed.inject(HttpTestingController)
    goTo(KETTLE)
  })

  function goTo({id}: Idea): void {
    fixture.componentRef.setInput('ideaId', id)
    TestBed.tick()
  }

  async function answerLoad(
    idea: Idea,
    proposals: Proposal[] = [],
    ideas = [TEAPOT, KETTLE, CUP],
    customBuildingSet: CustomBuildingSet | null = null
  ): Promise<void> {
    flushResponse(http.expectOne(`/api/ideas/${idea.id}`), idea)
    flushResponse(http.expectOne(`/api/ideas/${idea.id}/proposals`), proposals)
    flushResponse(http.expectOne(`/api/ideas/${idea.id}/building-set`), {
      customBuildingSet
    })
    for (const request of http.match('/api/problems')) {
      flushResponse(request, [])
    }
    for (const request of http.match('/api/ideas')) {
      flushResponse(request, ideas)
    }
    await settle()
    TestBed.tick()
  }

  it('leaves the alerts of one Idea behind when going to another', async () => {
    await answerLoad(KETTLE)
    const saving = detail.addNote('A kettle that sings')
    flushResponse(
      http.expectOne('/api/ideas/kettle/notes'),
      {type: 'about:blank', title: 'Version conflict', status: 409},
      409
    )
    await saving
    expect(detail.changedElsewhere()).toBe(true)

    goTo(TEAPOT)

    expect(detail.idea()).toBeNull()
    await answerLoad(TEAPOT)
    expect(detail.idea()).toEqual(TEAPOT)
    expect(detail.changedElsewhere()).toBe(false)
  })

  it('leaves the Custom Building Set of one Idea behind when going to another', async () => {
    await answerLoad(KETTLE, [], [], {agentName: 'Claude'})
    expect(detail.customBuildingSet()).toEqual({agentName: 'Claude'})

    goTo(TEAPOT)

    expect(detail.customBuildingSet()).toBeNull()
  })

  it('offers every other Idea to link, by Title', async () => {
    await answerLoad(KETTLE)

    expect(detail.linkableIdeas()).toEqual([CUP, TEAPOT])
  })

  it('offers no merged original to link and tells which Ideas are merged originals', async () => {
    await answerLoad(
      KETTLE,
      [],
      [KETTLE, TEAPOT, {...CUP, mergedIntoTitle: 'Warm tea set'}]
    )

    expect(detail.linkableIdeas()).toEqual([TEAPOT])
    expect([...detail.mergedOriginalIds()]).toEqual([CUP.id])
  })

  it('leads from a merged original to the Idea it was merged into', async () => {
    await answerLoad({
      ...KETTLE,
      mergedIntoTitle: TEAPOT.title,
      links: [
        buildLink({
          id: 'builds-on-cup',
          relationship: 'builds-on',
          linkedIdea: {id: CUP.id, title: CUP.title}
        }),
        buildLink({
          id: 'merged-into-teapot',
          relationship: 'merged-into',
          linkedIdea: {id: TEAPOT.id, title: TEAPOT.title}
        })
      ]
    })

    expect(detail.mergedInto()).toEqual({id: TEAPOT.id, title: TEAPOT.title})
  })

  it('leads nowhere from a merged original once the new Idea is deleted', async () => {
    await answerLoad({...KETTLE, mergedIntoTitle: 'Warm tea set'})

    expect(detail.mergedInto()).toBeNull()
  })

  it('leaves a failed load behind when going to another Idea', async () => {
    flushResponse(http.expectOne('/api/ideas/kettle'), null, 404)
    await settle()
    expect(detail.loadFailed()).toBe(true)

    goTo(TEAPOT)

    expect(detail.loadFailed()).toBe(false)
  })

  it.each([
    {answer: 'deleted', status: 204, body: null},
    {
      answer: 'refused as stale',
      status: 409,
      body: {type: 'about:blank', title: 'Version conflict', status: 409}
    },
    {answer: 'failed', status: 500, body: null}
  ])(
    'stays on the next Idea when the one left meanwhile is $answer',
    async ({status, body}) => {
      const navigating = vi.spyOn(TestBed.inject(Router), 'navigateByUrl')
      await answerLoad(KETTLE)
      const deleting = detail.delete(KETTLE)
      TestBed.inject(MatDialog).openDialogs[0]?.close(true)
      const request = await vi.waitFor(() =>
        http.expectOne('/api/ideas/kettle?version=1')
      )
      goTo(TEAPOT)
      await answerLoad(TEAPOT)

      flushResponse(request, body, status)
      await deleting

      expect(detail.deleteRefusal()).toBeNull()
      expect(navigating).not.toHaveBeenCalled()
    }
  )

  it('shows the Idea without others to link when only their list fails', async () => {
    flushResponse(http.expectOne('/api/ideas'), null, 500)
    await answerLoad(KETTLE)

    expect(detail.idea()).toEqual(KETTLE)
    expect(detail.loadFailed()).toBe(false)
    expect(detail.linkableIdeas()).toBeNull()
  })

  it('stops offering an Idea that turned out to be deleted', async () => {
    await answerLoad(KETTLE)
    const adding = detail.addLink({type: 'builds-on', linkedIdeaId: TEAPOT.id})
    flushResponse(http.expectOne('/api/ideas/kettle/links'), null, 404)
    await settle()
    flushResponse(http.expectOne('/api/ideas'), [KETTLE, CUP])

    expect(await adding).toBe(false)
    expect(detail.linkableIdeas()).toEqual([CUP])
  })

  it('keeps the newest Idea when an older load answers last', async () => {
    const kettleLoad = http.expectOne('/api/ideas/kettle')
    const kettleProposals = http.expectOne('/api/ideas/kettle/proposals')
    const kettleBuildingSet = http.expectOne('/api/ideas/kettle/building-set')
    goTo(TEAPOT)
    await answerLoad(TEAPOT)

    flushResponse(kettleLoad, KETTLE)
    flushResponse(kettleProposals, [PROPOSAL])
    flushResponse(kettleBuildingSet, {customBuildingSet: {agentName: 'Claude'}})
    await settle()

    expect(detail.idea()).toEqual(TEAPOT)
    expect(detail.customBuildingSet()).toBeNull()
  })

  it.each([
    {answer: 'saved', status: 201},
    {answer: 'failed', status: 500}
  ])(
    'ignores a save of an Idea left meanwhile that $answer',
    async ({status}) => {
      await answerLoad(KETTLE)
      const saving = detail.addNote('A kettle that sings')
      const request = http.expectOne('/api/ideas/kettle/notes')
      goTo(TEAPOT)
      await answerLoad(TEAPOT)

      flushResponse(request, {...KETTLE, version: 2}, status)

      expect(await saving).toBe(false)
      expect(detail.idea()).toEqual(TEAPOT)
      expect(detail.saveFailed()).toBe(false)
    }
  )

  it.each([
    {answer: 'approved', status: 200, body: PROPOSAL},
    {
      answer: 'refused as stale',
      status: 409,
      body: {type: 'about:blank', title: 'Proposal stale', status: 409}
    },
    {answer: 'failed', status: 500, body: null}
  ])(
    'leaves the next Idea alone when a Proposal of the one left meanwhile is $answer',
    async ({status, body}) => {
      await answerLoad(KETTLE, [PROPOSAL])
      const approving = detail.approveProposal({proposalId: PROPOSAL.id})
      const request = http.expectOne(`/api/proposals/${PROPOSAL.id}/approve`)
      goTo(TEAPOT)
      await answerLoad(TEAPOT, [TEAPOT_PROPOSAL])

      flushResponse(request, body, status)

      expect(await approving).toBe('not-saved')
      expect(detail.idea()).toEqual(TEAPOT)
      expect(detail.proposals()).toEqual([TEAPOT_PROPOSAL])
      expect(detail.changedElsewhere()).toBe(false)
      expect(detail.saveFailed()).toBe(false)
    }
  )

  it('reads the rewritten Idea and the Proposals left open after an approval', async () => {
    await answerLoad(KETTLE, [PROPOSAL])
    const rewritten = {
      ...KETTLE,
      coreStatement: PROPOSAL.coreStatement,
      version: 2
    }

    const approving = detail.approveProposal({proposalId: PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${PROPOSAL.id}/approve`),
      PROPOSAL
    )
    await settle()
    await answerLoad(rewritten, [])

    expect(await approving).toBe('saved')
    expect(detail.idea()).toEqual(rewritten)
    expect(detail.proposals()).toEqual([])
  })

  it('keeps showing the Idea, without the decided Proposal, when it cannot be read again after an approval', async () => {
    await answerLoad(KETTLE, [PROPOSAL])
    const approving = detail.approveProposal({proposalId: PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${PROPOSAL.id}/approve`),
      PROPOSAL
    )
    await settle()
    flushResponse(http.expectOne(`/api/ideas/${KETTLE.id}`), null, 500)

    expect(await approving).toBe('saved')
    expect(detail.refreshFailed()).toBe(true)
    expect(detail.loadFailed()).toBe(false)
    expect(detail.idea()).toEqual(KETTLE)
    expect(detail.proposals()).toEqual([])
  })

  it('keeps the Proposal and says the Idea changed when it can no longer be decided', async () => {
    await answerLoad(KETTLE, [PROPOSAL])
    const approving = detail.approveProposal({proposalId: PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${PROPOSAL.id}/approve`),
      {type: 'about:blank', title: 'Proposal stale', status: 409},
      409
    )

    expect(await approving).toBe('not-saved')
    expect(detail.changedElsewhere()).toBe(true)
    expect(detail.proposals()).toEqual([PROPOSAL])
  })

  it('keeps a Merge Proposal whose Title was taken and leaves the refusal to its form', async () => {
    await answerLoad(KETTLE, [MERGE_PROPOSAL])
    const approving = detail.approveProposal({proposalId: MERGE_PROPOSAL.id})
    flushResponse(
      http.expectOne(`/api/proposals/${MERGE_PROPOSAL.id}/approve`),
      {
        type: IDEA_TITLE_TAKEN_TYPE,
        title: 'Title taken',
        status: 409,
        ideaId: CUP.id
      },
      409
    )

    expect(await approving).toBe('title-taken')
    expect(detail.changedElsewhere()).toBe(false)
    expect(detail.saveFailed()).toBe(false)
    expect(detail.proposals()).toEqual([MERGE_PROPOSAL])
  })

  it('reads the Proposals again after the Idea Graduated, which turns its Merge Proposals stale', async () => {
    const ready = {...KETTLE, stage: 'ready' as const}
    const graduated = {...KETTLE, stage: 'graduated' as const, version: 2}
    await answerLoad(ready, [MERGE_PROPOSAL])

    const graduating = detail.graduate('https://github.com/example/kettle')
    flushResponse(http.expectOne(`/api/ideas/${KETTLE.id}/graduate`), graduated)

    expect(await graduating).toBe(true)
    await answerLoad(graduated, [])
    expect(detail.proposals()).toEqual([])
  })

  it('reads the Proposals again after the Idea was retyped to Other, which turns its Merge Proposals stale', async () => {
    const retyped = {
      ...KETTLE,
      ideaType: 'other' as const,
      stage: null,
      version: 2
    }
    await answerLoad(KETTLE, [MERGE_PROPOSAL])
    detail.ideaTypeForm.ideaType().value.set('other')

    const submitting = submit(detail.ideaTypeForm)
    flushResponse(http.expectOne(`/api/ideas/${KETTLE.id}/type`), retyped)
    await submitting

    // The form can be sent again while the Proposals are still being read.
    expect(detail.ideaTypeForm().submitting()).toBe(false)
    await answerLoad(retyped, [])
    expect(detail.proposals()).toEqual([])
  })

  it('reads the Proposals again after a direct rewrite, which turns them stale', async () => {
    await answerLoad(KETTLE, [PROPOSAL])
    const rewritten = {...KETTLE, coreStatement: 'A kettle', version: 2}
    detail.coreStatementForm.coreStatement().value.set('A kettle')

    const submitting = submit(detail.coreStatementForm)
    flushResponse(
      http.expectOne(`/api/ideas/${KETTLE.id}/core-statement`),
      rewritten
    )
    await settle()
    await answerLoad(rewritten, [])
    await submitting

    expect(detail.proposals()).toEqual([])
  })

  it('keeps a change saved while an older read of the Idea was on its way', async () => {
    await answerLoad(KETTLE, [PROPOSAL])
    const noted = {...KETTLE, version: 2}
    const reloading = detail.reload()
    const adding = detail.addNote('A friend’s kettle sings')
    flushResponse(http.expectOne(`/api/ideas/${KETTLE.id}/notes`), noted)
    await adding

    await answerLoad(KETTLE, [PROPOSAL])
    await reloading

    expect(detail.idea()).toEqual(noted)
  })

  it('keeps the newest Proposals when an older reload answers last', async () => {
    await answerLoad(KETTLE, [PROPOSAL])
    const olderReload = detail.reload()
    const olderIdea = http.expectOne(`/api/ideas/${KETTLE.id}`)
    const olderProblems = http.expectOne('/api/problems')
    const olderProposals = http.expectOne(`/api/ideas/${KETTLE.id}/proposals`)
    const olderBuildingSet = http.expectOne(
      `/api/ideas/${KETTLE.id}/building-set`
    )
    const newerReload = detail.reload()
    await answerLoad(KETTLE, [])
    await newerReload

    flushResponse(olderIdea, KETTLE)
    flushResponse(olderProblems, [])
    flushResponse(olderProposals, [PROPOSAL])
    flushResponse(olderBuildingSet, {customBuildingSet: null})
    await olderReload

    expect(detail.proposals()).toEqual([])
  })
})
