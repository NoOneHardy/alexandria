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
import type {Problem} from '@alexandria/common/problem-schema'
import type {CustomBuildingSet} from '@alexandria/common/custom-building-set-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import type {Scale} from '@alexandria/common/scale-schema'
import {IDEA_TITLE_TAKEN_TYPE} from '@alexandria/common/idea-title-taken-type'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {flushResponse} from '../../../shared/testing/flush-response'
import type {SaveResult} from '../../../shared/models/save-result'
import {MessageService} from '../../../shared/services/message.service'
import {settle} from '../../../shared/testing/settle'
import {buildIdea} from '../../testing/build-idea'
import {buildIdeaProblem} from '../../testing/build-idea-problem'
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
  loadFailure: Signal<'gone' | 'failed' | null>
  problemLedHere: Signal<Pick<Problem, 'id' | 'title'> | undefined>
  grown: Signal<boolean>
  mergedFrom: Signal<{id: string; title: string; listed: Idea | null}[]>
  saveFailed: Signal<boolean>
  refreshFailed: Signal<boolean>
  deleteRefusal: Signal<'conflict' | 'failed' | null>
  changedElsewhere: Signal<boolean>
  coreStatementForm: FieldTree<{coreStatement: string}>
  approveProposal: (approval: ApproveProposal) => Promise<SaveResult>
  delete: (idea: Idea) => Promise<void>
  moveTo: (idea: Idea, stage: LifecycleStage) => Promise<void>
  shelve: (idea: Idea) => Promise<void>
  revive: (idea: Idea) => Promise<void>
  chooseScale: (idea: Idea, scale: Scale) => Promise<void>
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
  let messages: MessageService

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
    messages = TestBed.inject(MessageService)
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

  it('leads back to the Problem whose street led to the Idea', async () => {
    const coldTea = buildIdeaProblem({id: 'tea', title: 'Cold tea'})
    fixture.componentRef.setInput('problem', coldTea.id)
    await answerLoad({...KETTLE, problems: [coldTea]})

    expect(detail.problemLedHere()).toEqual(coldTea)
  })

  it('leads back to the Ideas when the Idea is opened from elsewhere, or no longer linked to the Problem', async () => {
    const coldTea = buildIdeaProblem({id: 'tea', title: 'Cold tea'})
    await answerLoad({...KETTLE, problems: [coldTea]})
    expect(detail.problemLedHere()).toBeUndefined()

    fixture.componentRef.setInput('problem', 'unlinked-problem')
    TestBed.tick()

    expect(detail.problemLedHere()).toBeUndefined()
  })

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

  it('remembers the visit of an Idea once it is loaded, and none of an Idea that is gone', async () => {
    localStorage.clear()
    await answerLoad(KETTLE)
    expect(localStorage.getItem('alexandria-idea-visit:kettle')).not.toBeNull()

    goTo(TEAPOT)
    flushResponse(http.expectOne('/api/ideas/teapot'), null, 404)
    await settle()

    expect(localStorage.getItem('alexandria-idea-visit:teapot')).toBeNull()
  })

  it('says that the Idea is gone when the backend no longer has it', async () => {
    flushResponse(http.expectOne('/api/ideas/kettle'), null, 404)
    await settle()

    expect(detail.loadFailure()).toBe('gone')
  })

  it('says that the Idea could not be loaded when the backend fails', async () => {
    flushResponse(http.expectOne('/api/ideas/kettle'), null, 500)
    await settle()

    expect(detail.loadFailure()).toBe('failed')
  })

  it('leaves a failed load behind when going to another Idea', async () => {
    flushResponse(http.expectOne('/api/ideas/kettle'), null, 500)
    await settle()
    expect(detail.loadFailure()).toBe('failed')

    goTo(TEAPOT)

    expect(detail.loadFailure()).toBeNull()
  })

  it('shows the Idea again once a failed load is tried again', async () => {
    flushResponse(http.expectOne('/api/ideas/kettle'), null, 500)
    await settle()
    for (const request of http.match(() => true)) flushResponse(request, [])

    const reloading = detail.reload()
    expect(detail.loadFailure()).toBeNull()
    await answerLoad(KETTLE)
    await reloading

    expect(detail.loadFailure()).toBeNull()
    expect(detail.idea()).toEqual(KETTLE)
  })

  describe('changing the stage', () => {
    const EXPLORED = {...KETTLE, stage: 'explored' as const, version: 2}

    async function move(idea: Idea, moved: Idea): Promise<void> {
      const moving = detail.moveTo(idea, moved.stage as LifecycleStage)
      flushResponse(http.expectOne(`/api/ideas/${idea.id}/stage`), moved)
      await moving
    }

    it('moves the Idea at once and offers to undo it', async () => {
      await answerLoad(KETTLE)

      await move(KETTLE, EXPLORED)

      expect(detail.idea()).toEqual(EXPLORED)
      expect(messages.message()?.text).toBe('Moved to Explored')
      expect(messages.message()?.undo).toBeDefined()
    })

    it('moves the Idea back to where it was on Undo', async () => {
      await answerLoad(KETTLE)
      await move(KETTLE, EXPLORED)

      const undoing = messages.undo()
      const request = http.expectOne('/api/ideas/kettle/stage')
      flushResponse(request, {...KETTLE, version: 3})
      await undoing

      expect(request.request.body).toEqual({stage: 'spark', version: 2})
      expect(detail.idea()).toEqual({...KETTLE, version: 3})
      expect(messages.message()).toEqual({text: 'Undone'})
    })

    it('climbs back one stage at a time when a move back over several stages is undone', async () => {
      const shaped = {
        ...KETTLE,
        stage: 'shaped' as const,
        scale: 'small' as const
      }
      await answerLoad(shaped)
      await move(shaped, {...shaped, stage: 'spark', version: 2})

      const undoing = messages.undo()
      const toExplored = http.expectOne('/api/ideas/kettle/stage')
      flushResponse(toExplored, {...shaped, stage: 'explored', version: 3})
      await settle()
      const toShaped = http.expectOne('/api/ideas/kettle/stage')
      flushResponse(toShaped, {...shaped, version: 4})
      await undoing

      expect(toExplored.request.body).toEqual({stage: 'explored', version: 2})
      expect(toShaped.request.body).toEqual({stage: 'shaped', version: 3})
      expect(detail.idea()).toEqual({...shaped, version: 4})
      expect(messages.message()).toEqual({text: 'Undone'})
    })

    it('says nothing when the move was not saved', async () => {
      await answerLoad(KETTLE)

      const moving = detail.moveTo(KETTLE, 'explored')
      flushResponse(http.expectOne('/api/ideas/kettle/stage'), null, 500)
      await moving

      expect(messages.message()).toBeNull()
      expect(detail.saveFailed()).toBe(true)
    })

    it('says that nothing was undone when the Undo is not saved', async () => {
      await answerLoad(KETTLE)
      await move(KETTLE, EXPLORED)

      const undoing = messages.undo()
      flushResponse(http.expectOne('/api/ideas/kettle/stage'), null, 500)
      await undoing

      expect(messages.message()).toBeNull()
      expect(detail.saveFailed()).toBe(true)
    })

    it('says nothing when the Idea was not shelved', async () => {
      await answerLoad(KETTLE)

      const shelving = detail.shelve(KETTLE)
      flushResponse(http.expectOne('/api/ideas/kettle/shelve'), null, 500)
      await shelving

      expect(messages.message()).toBeNull()
      expect(detail.saveFailed()).toBe(true)
    })

    it('says nothing when the Idea was not revived', async () => {
      const shelved = {
        ...KETTLE,
        stage: 'shelved' as const,
        shelvedFrom: 'spark' as const
      }
      await answerLoad(shelved)

      const reviving = detail.revive(shelved)
      flushResponse(http.expectOne('/api/ideas/kettle/revive'), null, 500)
      await reviving

      expect(messages.message()).toBeNull()
    })

    it('shelves the Idea and revives it on Undo', async () => {
      const shelved = {
        ...KETTLE,
        stage: 'shelved' as const,
        shelvedFrom: 'spark' as const,
        version: 2
      }
      await answerLoad(KETTLE)

      const shelving = detail.shelve(KETTLE)
      flushResponse(http.expectOne('/api/ideas/kettle/shelve'), shelved)
      await shelving
      expect(messages.message()?.text).toBe('Shelved')

      const undoing = messages.undo()
      const request = http.expectOne('/api/ideas/kettle/revive')
      flushResponse(request, {...KETTLE, version: 3})
      await undoing

      expect(request.request.body).toEqual({version: 2})
      expect(detail.idea()).toEqual({...KETTLE, version: 3})
    })

    it('revives the Idea and shelves it again on Undo', async () => {
      const shelved = {
        ...KETTLE,
        stage: 'shelved' as const,
        shelvedFrom: 'explored' as const
      }
      await answerLoad(shelved)

      const reviving = detail.revive(shelved)
      flushResponse(http.expectOne('/api/ideas/kettle/revive'), EXPLORED)
      await reviving
      expect(messages.message()?.text).toBe('Revived to Explored')

      const undoing = messages.undo()
      const request = http.expectOne('/api/ideas/kettle/shelve')
      flushResponse(request, {...shelved, version: 3})
      await undoing

      expect(request.request.body).toEqual({version: 2})
      expect(detail.idea()).toEqual({...shelved, version: 3})
    })

    it('leaves another Idea alone when the Undo of the one left is run', async () => {
      await answerLoad(KETTLE)
      await move(KETTLE, EXPLORED)
      goTo(TEAPOT)
      await answerLoad(TEAPOT)

      await messages.undo()

      http.expectNone('/api/ideas/teapot/stage')
      http.expectNone('/api/ideas/kettle/stage')
      expect(messages.message()).toBeNull()
    })

    it('lets the Building grow only after a move', async () => {
      await answerLoad(KETTLE)
      expect(detail.grown()).toBe(false)

      await move(KETTLE, EXPLORED)

      expect(detail.grown()).toBe(true)
    })

    it('lets no Building grow when the Idea is shelved, which keeps its form', async () => {
      await answerLoad(KETTLE)

      const shelving = detail.shelve(KETTLE)
      flushResponse(http.expectOne('/api/ideas/kettle/shelve'), {
        ...KETTLE,
        stage: 'shelved',
        shelvedFrom: 'spark',
        version: 2
      })
      await shelving

      expect(detail.grown()).toBe(false)
    })

    it('lets no Building grow on the next Idea', async () => {
      await answerLoad(KETTLE)
      await move(KETTLE, EXPLORED)

      goTo(TEAPOT)
      await answerLoad({...TEAPOT, stage: 'explored'})

      expect(detail.grown()).toBe(false)
    })
  })

  describe('choosing the Scale', () => {
    it('offers no Undo for the first Scale, which the backend cannot clear', async () => {
      await answerLoad(KETTLE)

      const choosing = detail.chooseScale(KETTLE, 'small')
      const request = http.expectOne('/api/ideas/kettle/scale')
      flushResponse(request, {...KETTLE, scale: 'small', version: 2})
      await choosing

      expect(request.request.body).toEqual({scale: 'small', version: 1})
      expect(messages.message()).toEqual({text: 'Scale is now Small'})
    })

    it('offers to undo a changed Scale and sets the earlier one again', async () => {
      const small = {...KETTLE, scale: 'small' as const}
      await answerLoad(small)

      const choosing = detail.chooseScale(small, 'large')
      flushResponse(http.expectOne('/api/ideas/kettle/scale'), {
        ...small,
        scale: 'large',
        version: 2
      })
      await choosing
      expect(messages.message()?.text).toBe('Scale is now Large')

      const undoing = messages.undo()
      const request = http.expectOne('/api/ideas/kettle/scale')
      flushResponse(request, {...small, version: 3})
      await undoing

      expect(request.request.body).toEqual({scale: 'small', version: 2})
      expect(detail.idea()).toEqual({...small, version: 3})
    })

    it('says nothing when the Scale was not saved', async () => {
      await answerLoad(KETTLE)

      const choosing = detail.chooseScale(KETTLE, 'small')
      flushResponse(http.expectOne('/api/ideas/kettle/scale'), null, 500)
      await choosing

      expect(messages.message()).toBeNull()
      expect(detail.saveFailed()).toBe(true)
    })

    it('lets no Building grow when a Scale change brings back the form a move gave it', async () => {
      const explored = {
        ...KETTLE,
        stage: 'explored' as const,
        scale: 'small' as const
      }
      const shaped = {...explored, stage: 'shaped' as const, version: 2}
      await answerLoad(explored)
      const moving = detail.moveTo(explored, 'shaped')
      flushResponse(http.expectOne('/api/ideas/kettle/stage'), shaped)
      await moving
      expect(detail.grown()).toBe(true)

      for (const [version, scale] of [
        [3, 'large'],
        [4, 'small']
      ] as const) {
        const choosing = detail.chooseScale(detail.idea() ?? shaped, scale)
        flushResponse(http.expectOne('/api/ideas/kettle/scale'), {
          ...shaped,
          scale,
          version
        })
        await choosing
        expect(detail.grown()).toBe(false)
      }
    })

    it('lets no Building grow when the Scale changes its form', async () => {
      const shaped = {
        ...KETTLE,
        stage: 'shaped' as const,
        scale: 'small' as const
      }
      await answerLoad(shaped)

      const choosing = detail.chooseScale(shaped, 'large')
      flushResponse(http.expectOne('/api/ideas/kettle/scale'), {
        ...shaped,
        scale: 'large',
        version: 2
      })
      await choosing

      expect(detail.grown()).toBe(false)
    })
  })

  it('names the Ideas it was merged from, with what the list knows of them', async () => {
    const frozenTeapot = {...TEAPOT, mergedIntoTitle: KETTLE.title}
    await answerLoad(
      {
        ...KETTLE,
        links: [
          buildLink({
            id: 'merged-from-teapot',
            relationship: 'merged-from',
            linkedIdea: {id: TEAPOT.id, title: TEAPOT.title}
          }),
          buildLink({
            id: 'merged-from-pot',
            relationship: 'merged-from',
            linkedIdea: {id: 'pot', title: 'Pot'}
          }),
          buildLink({
            id: 'builds-on-cup',
            relationship: 'builds-on',
            linkedIdea: {id: CUP.id, title: CUP.title}
          })
        ]
      },
      [],
      [KETTLE, frozenTeapot, CUP]
    )

    expect(detail.mergedFrom()).toEqual([
      {id: TEAPOT.id, title: TEAPOT.title, listed: frozenTeapot},
      {id: 'pot', title: 'Pot', listed: null}
    ])
  })

  it('asks before deleting, says that it is final, and says afterwards on the list that the Idea is deleted', async () => {
    const navigating = vi
      .spyOn(TestBed.inject(Router), 'navigateByUrl')
      .mockResolvedValue(true)
    await answerLoad(KETTLE)

    const deleting = detail.delete(KETTLE)
    const confirmation = TestBed.inject(MatDialog).openDialogs[0]
    expect(confirmation?.componentInstance).toMatchObject({
      confirmation: {
        title: 'Delete “Idea kettle”?',
        message:
          'Its Questions, Assumptions, Notes and history go with it. This can’t be undone.',
        confirmLabel: 'Delete for good',
        cancelLabel: 'Keep it',
        deletes: true
      }
    })
    http.expectNone('/api/ideas/kettle?version=1')
    confirmation?.close(true)
    flushResponse(
      await vi.waitFor(() => http.expectOne('/api/ideas/kettle?version=1')),
      null,
      204
    )
    await deleting

    expect(navigating).toHaveBeenCalledWith('/ideas')
    expect(messages.message()).toEqual({text: '“Idea kettle” deleted'})
  })

  it.each([
    {proposals: [PROPOSAL], sideEffect: 'Its open Proposal turns stale.'},
    {
      proposals: [PROPOSAL, MERGE_PROPOSAL],
      sideEffect: 'Its 2 open Proposals turn stale.'
    }
  ])(
    'names the Proposals that turn stale before deleting an Idea: $sideEffect',
    async ({proposals, sideEffect}) => {
      await answerLoad(KETTLE, proposals)

      const deleting = detail.delete(KETTLE)
      const confirmation = TestBed.inject(MatDialog).openDialogs[0]

      expect(confirmation?.componentInstance).toMatchObject({
        confirmation: {
          message: `Its Questions, Assumptions, Notes and history go with it. ${sideEffect} This can’t be undone.`
        }
      })
      confirmation?.close(false)
      await deleting
    }
  )

  it('deletes nothing when the person keeps the Idea', async () => {
    await answerLoad(KETTLE)

    const deleting = detail.delete(KETTLE)
    TestBed.inject(MatDialog).openDialogs[0]?.close(false)
    await deleting

    http.expectNone('/api/ideas/kettle?version=1')
    expect(messages.message()).toBeNull()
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
    expect(detail.loadFailure()).toBeNull()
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
    expect(detail.loadFailure()).toBeNull()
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
    const ready = {...KETTLE, stage: 'ready' as const, scale: 'small' as const}
    const graduated = {...ready, stage: 'graduated' as const, version: 2}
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
