import {Clipboard} from '@angular/cdk/clipboard'
import {Dialog} from '@angular/cdk/dialog'
import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting,
  type TestRequest
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {type FieldTree, type SchemaPath, submit} from '@angular/forms/signals'
import {provideRouter, Router} from '@angular/router'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import type {CustomBuildingSet} from '@alexandria/common/custom-building-set-schema'
import type {AssumptionState} from '@alexandria/common/assumption-state-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Link} from '@alexandria/common/link-schema'
import type {StageRequirement} from '@alexandria/common/stage-requirement-schema'
import type {IdeaType} from '@alexandria/common/idea-type-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import type {Scale} from '@alexandria/common/scale-schema'
import {IDEA_TITLE_TAKEN_TYPE} from '@alexandria/common/idea-title-taken-type'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {flushResponse} from '../../../shared/testing/flush-response'
import {listErrorMessages} from '../../../shared/testing/list-error-messages'
import {DraftService} from '../../../shared/services/draft.service'
import {SessionService} from '../../../shared/services/session.service'
import type {SaveResult} from '../../../shared/models/save-result'
import {IdeasService} from '../../../shared/services/ideas.service'
import {ProblemsService} from '../../../shared/services/problems.service'
import {MessageService} from '../../../shared/services/message.service'
import {settle} from '../../../shared/testing/settle'
import type {IdeaRow} from '../../../shared/models/idea-row'
import type {IdeaPlace} from '../../models/idea-place'
import type {OvertakenProposal} from '../../models/overtaken-proposal'
import type {SaveRefusal} from '../../../shared/models/save-refusal'
import {IdeaListViewService} from '../../../shared/services/idea-list-view.service'
import {GraduationLinkDraftsService} from '../../services/graduation-link-drafts.service'
import {NeedsYouService} from '../../services/needs-you.service'
import {MergeDraftsService} from '../../services/merge-drafts.service'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {buildContribution} from '../../../shared/testing/build-contribution'
import {buildIdea} from '../../../shared/testing/build-idea'
import {buildIdeaProblem} from '../../../shared/testing/build-idea-problem'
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
const PROPOSAL_STALE = {
  type: 'about:blank',
  title: 'Proposal stale',
  status: 409
}

interface IdeaDetail {
  idea: Signal<Idea | null>
  proposals: Signal<Proposal[]>
  customBuildingSet: Signal<CustomBuildingSet | null>
  linkableIdeas: Signal<Idea[] | null>
  mergedOriginalIds: Signal<ReadonlySet<string>>
  mergedInto: Signal<Pick<Idea, 'id' | 'title'> | null>
  loadFailure: Signal<'gone' | 'failed' | null>
  allProblems: Signal<Problem[]>
  problemLedHere: Signal<Pick<Problem, 'id' | 'title'> | undefined>
  grown: Signal<boolean>
  mergeable: Signal<boolean>
  hasOwnMerge: Signal<boolean>
  canGraduate: Signal<boolean>
  leadTo: (place: IdeaPlace) => void
  unfinishedMerges: Signal<
    {address: readonly string[]; titles: string; from: string | undefined}[]
  >
  mergedFrom: Signal<{id: string; title: string; listed: Idea | null}[]>
  refreshFailed: Signal<boolean>
  openRows: Signal<ReadonlySet<IdeaRow>>
  rename: (title: string) => Promise<boolean>
  rewriteCoreStatement: (coreStatement: string) => Promise<boolean>
  linkProblem: (problemId: string) => Promise<boolean>
  unlinkProblem: (problemId: string) => Promise<void>
  removeLink: (link: Link) => Promise<void>
  saveFirstStep: (firstStep: string) => Promise<boolean>
  clearFirstStep: () => Promise<void>
  addQuestion: (question: {text: string; blocking: boolean}) => Promise<boolean>
  editQuestion: (question: {id: string; text: string}) => Promise<boolean>
  answerQuestion: (answer: {id: string; answer: string}) => Promise<boolean>
  reopenQuestion: (questionId: string) => Promise<void>
  setQuestionBlocking: (change: {
    id: string
    blocking: boolean
  }) => Promise<void>
  editAssumption: (assumption: {id: string; text: string}) => Promise<boolean>
  setAssumptionState: (change: {
    assumptionId: string
    state: AssumptionState
    note?: string
  }) => Promise<boolean>
  openRequirement: (requirement: StageRequirement) => void
  validateTitle: (title: SchemaPath<string>) => void
  proposalsLoadFailed: Signal<boolean>
  overtakenProposals: Signal<OvertakenProposal[]>
  approveProposal: (approval: ApproveProposal) => Promise<SaveResult>
  rejectProposal: (rejection: RejectProposal) => Promise<boolean>
  useWrittenText: (overtaken: OvertakenProposal) => Promise<void>
  delete: (idea: Idea) => Promise<void>
  confirmBuildingSetRemoval: () => Promise<void>
  moveTo: (idea: Idea, stage: LifecycleStage) => Promise<void>
  newRows: Signal<ReadonlySet<IdeaRow>>
  shelve: (idea: Idea) => Promise<void>
  revive: (idea: Idea) => Promise<void>
  chooseScale: (idea: Idea, scale: Scale) => Promise<void>
  graduate: (link: string) => Promise<boolean>
  ideaTypeForm: FieldTree<{ideaType: IdeaType | ''}>
  addLink: (link: {type: 'builds-on'; linkedIdeaId: string}) => Promise<boolean>
  addNote: (text: string) => Promise<boolean>
  reload: () => Promise<void>
}

describe('IdeaDetailComponent', () => {
  let fixture: ComponentFixture<IdeaDetailComponent>
  let detail: IdeaDetail
  let http: HttpTestingController
  let messages: MessageService
  let forms: IdeaFormsService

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
    forms = fixture.componentRef.injector.get(IdeaFormsService)
    goTo(KETTLE)
  })

  function isRefused(kind: SaveRefusal['kind']): boolean {
    return forms.refusal()?.kind === kind
  }

  function goTo({id}: Idea): void {
    fixture.componentRef.setInput('ideaId', id)
    TestBed.tick()
  }

  async function answerLoad(
    idea: Idea,
    proposals: Proposal[] = [],
    ideas = [TEAPOT, KETTLE, CUP],
    customBuildingSet: CustomBuildingSet | null = null,
    problems: Problem[] = []
  ): Promise<void> {
    flushResponse(http.expectOne(`/api/ideas/${idea.id}`), idea)
    flushResponse(http.expectOne(`/api/ideas/${idea.id}/proposals`), proposals)
    flushResponse(http.expectOne(`/api/ideas/${idea.id}/building-set`), {
      customBuildingSet
    })
    for (const request of http.match('/api/problems')) {
      flushResponse(request, problems)
    }
    for (const request of http.match('/api/ideas')) {
      flushResponse(request, ideas)
    }
    await settle()
    TestBed.tick()
  }

  function expectRemovalRequest(): Promise<TestRequest> {
    return vi.waitFor(() =>
      http.expectOne('/api/ideas/kettle/building-set?version=1')
    )
  }

  async function retypeKettleToOther(): Promise<Idea> {
    const retyped: Idea = {
      ...KETTLE,
      ideaType: 'other',
      stage: null,
      version: 2
    }
    detail.ideaTypeForm.ideaType().value.set('other')
    const submitting = submit(detail.ideaTypeForm)
    flushResponse(http.expectOne(`/api/ideas/${KETTLE.id}/type`), retyped)
    await submitting
    TestBed.tick()
    return retyped
  }

  it('shows the Link of a new Idea captured over the page, and reloads for no other Idea', async () => {
    await answerLoad(KETTLE)
    const linked = {
      ...KETTLE,
      version: 2,
      links: [buildLink({id: 'link-1', relationship: 'built-on-by'})]
    }
    const ideas = TestBed.inject(IdeasService)

    ideas.acknowledgeLinks([CUP.id])
    TestBed.tick()
    http.expectNone(`/api/ideas/${KETTLE.id}`)

    ideas.acknowledgeLinks([CUP.id, KETTLE.id])
    TestBed.tick()
    await answerLoad(linked)
    expect(detail.idea()).toEqual(linked)
  })

  it('offers to continue every unfinished Merge the Idea is part of', async () => {
    const drafts = TestBed.inject(MergeDraftsService)
    drafts.keep(TEAPOT.id, {
      ideas: [TEAPOT, KETTLE].map(({id, title}) => ({id, title})),
      title: '',
      coreStatement: '',
      ideaType: null
    })

    await answerLoad(KETTLE)

    expect(detail.unfinishedMerges()).toEqual([
      {
        address: ['/ideas', TEAPOT.id, 'merge'],
        titles: `${TEAPOT.title} and ${KETTLE.title}`,
        from: KETTLE.id
      }
    ])
    expect(detail.hasOwnMerge()).toBe(false)
    drafts.discard(TEAPOT.id)
  })

  it('offers a Merge, also an unfinished one, only for an Idea that can be merged', async () => {
    const drafts = TestBed.inject(MergeDraftsService)
    drafts.keep(KETTLE.id, {
      ideas: [{id: KETTLE.id, title: KETTLE.title}],
      title: 'Tea set',
      coreStatement: '',
      ideaType: null
    })
    await answerLoad(KETTLE)
    expect(detail.mergeable()).toBe(true)
    expect(detail.hasOwnMerge()).toBe(true)
    expect(detail.unfinishedMerges()).toHaveLength(1)

    await retypeKettleToOther()
    expect(detail.mergeable()).toBe(false)
    expect(detail.unfinishedMerges()).toEqual([])
    drafts.discard(KETTLE.id)
  })

  it('offers a Problem that is added over the page for linking, also when a load from before answers later', async () => {
    await answerLoad(KETTLE)
    const added = {
      ...buildIdeaProblem({id: 'tea', title: 'Cold tea'}),
      version: 1
    }

    TestBed.inject(ProblemsService).acknowledgeAddition({
      problem: added,
      withIdea: false
    })
    TestBed.tick()

    expect(detail.allProblems()).toEqual([added])

    const ideas = TestBed.inject(IdeasService)
    ideas.acknowledgeLinks([KETTLE.id])
    TestBed.tick()
    await answerLoad(KETTLE)
    expect(detail.allProblems()).toEqual([added])

    ideas.acknowledgeLinks([KETTLE.id])
    TestBed.tick()
    await answerLoad(KETTLE, [], [KETTLE], null, [added])
    expect(detail.allProblems()).toEqual([added])
  })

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
    expect(isRefused('conflict')).toBe(true)

    goTo(TEAPOT)

    expect(detail.idea()).toBeNull()
    await answerLoad(TEAPOT)
    expect(detail.idea()).toEqual(TEAPOT)
    expect(isRefused('conflict')).toBe(false)
  })

  it('drops a change that still waited its turn when the person went to another Idea', async () => {
    await answerLoad(KETTLE)
    const first = detail.addNote('A kettle that sings')
    const second = detail.addNote('A kettle that hums')
    const request = http.expectOne('/api/ideas/kettle/notes')

    goTo(TEAPOT)
    await answerLoad(TEAPOT)
    flushResponse(request, {...KETTLE, version: 2})

    expect(await Promise.all([first, second])).toEqual([false, false])
    http.expectNone('/api/ideas/kettle/notes')
    http.expectNone('/api/ideas/teapot/notes')
  })

  it('says nothing about an earlier conflict that is explained too late', async () => {
    await answerLoad(KETTLE)
    const saving = detail.addNote('A kettle that sings')
    flushResponse(
      http.expectOne('/api/ideas/kettle/notes'),
      {type: 'about:blank', title: 'Version conflict', status: 409},
      409
    )
    await saving
    const explaining = http.expectOne('/api/ideas/kettle')

    forms.clearRefusal()
    flushResponse(explaining, {...KETTLE, version: 2})
    await settle()

    expect(forms.refusal()).toBeNull()
  })

  it('saves nothing when a text is saved as it already is', async () => {
    const question = {
      id: 'question-1',
      text: 'Who shares a kettle?',
      blocking: false,
      answer: 'Everyone'
    }
    const firstStep = 'Ask five tea drinkers'
    await answerLoad({...KETTLE, firstStep, questions: [question]})

    expect(await detail.rewriteCoreStatement(KETTLE.coreStatement)).toBe(true)
    expect(await detail.saveFirstStep(firstStep)).toBe(true)
    expect(
      await detail.answerQuestion({id: question.id, answer: 'Everyone'})
    ).toBe(true)

    http.verify()
    expect(messages.message()).toBeNull()
  })

  it('leaves the Custom Building Set of one Idea behind when going to another', async () => {
    await answerLoad(KETTLE, [], [], {agentName: 'Claude'})
    expect(detail.customBuildingSet()).toEqual({agentName: 'Claude'})

    goTo(TEAPOT)

    expect(detail.customBuildingSet()).toBeNull()
  })

  it('asks before removing the Custom Building Set, says that it is final, and says afterwards that it is removed', async () => {
    await answerLoad(KETTLE, [], [], {agentName: 'Claude'})

    const removing = detail.confirmBuildingSetRemoval()
    const confirmation = TestBed.inject(Dialog).openDialogs[0]
    expect(confirmation?.componentInstance).toMatchObject({
      confirmation: {
        title: 'Remove the Custom Building Set?',
        message:
          'Its building models are deleted, and the Idea goes back to the default forms. This can’t be undone.',
        confirmLabel: 'Remove for good',
        cancelLabel: 'Keep it',
        deletes: true
      }
    })
    http.expectNone('/api/ideas/kettle/building-set?version=1')
    confirmation?.close(true)
    const removed = {...KETTLE, version: 2}
    flushResponse(await expectRemovalRequest(), removed)
    await removing

    expect(detail.idea()).toEqual(removed)
    expect(detail.customBuildingSet()).toBeNull()
    expect(messages.message()).toEqual({text: 'Custom Building Set removed'})
  })

  it('keeps the Custom Building Set when the person keeps it', async () => {
    await answerLoad(KETTLE, [], [], {agentName: 'Claude'})

    const removing = detail.confirmBuildingSetRemoval()
    TestBed.inject(Dialog).openDialogs[0]?.close(false)
    await removing

    http.expectNone('/api/ideas/kettle/building-set?version=1')
    expect(detail.customBuildingSet()).toEqual({agentName: 'Claude'})
    expect(messages.message()).toBeNull()
  })

  it('keeps showing the Custom Building Set when its removal fails', async () => {
    await answerLoad(KETTLE, [], [], {agentName: 'Claude'})

    const removing = detail.confirmBuildingSetRemoval()
    TestBed.inject(Dialog).openDialogs[0]?.close(true)
    flushResponse(await expectRemovalRequest(), null, 500)
    await removing

    expect(isRefused('failed')).toBe(true)
    expect(detail.customBuildingSet()).toEqual({agentName: 'Claude'})
  })

  it('leaves the Custom Building Set removed when a load from before answers later', async () => {
    await answerLoad(KETTLE, [], [], {agentName: 'Claude'})
    void detail.reload()
    const removing = detail.confirmBuildingSetRemoval()
    TestBed.inject(Dialog).openDialogs[0]?.close(true)
    const request = await expectRemovalRequest()
    const olderBuildingSet = http.expectOne('/api/ideas/kettle/building-set')
    const olderIdea = http.expectOne('/api/ideas/kettle')
    const olderProposals = http.expectOne('/api/ideas/kettle/proposals')
    const removed = {...KETTLE, version: 2}
    flushResponse(request, removed)
    await removing

    flushResponse(olderIdea, KETTLE)
    flushResponse(olderProposals, [])
    flushResponse(olderBuildingSet, {customBuildingSet: {agentName: 'Claude'}})
    for (const load of http.match('/api/problems')) flushResponse(load, [])
    for (const load of http.match('/api/ideas')) flushResponse(load, [])
    await settle()

    expect(detail.customBuildingSet()).toBeNull()
  })

  it('leaves the next Idea its Custom Building Set when the one left meanwhile loses its own', async () => {
    await answerLoad(KETTLE, [], [], {agentName: 'Claude'})
    const removing = detail.confirmBuildingSetRemoval()
    TestBed.inject(Dialog).openDialogs[0]?.close(true)
    const request = await expectRemovalRequest()
    goTo(TEAPOT)
    await answerLoad(TEAPOT, [], [], {agentName: 'Claude'})

    flushResponse(request, {...KETTLE, version: 2})
    await removing

    expect(detail.customBuildingSet()).toEqual({agentName: 'Claude'})
    expect(messages.message()).toBeNull()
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

    it('opens the Hand-off Brief that a move to Ready gives the Idea', async () => {
      const shaped = {
        ...KETTLE,
        stage: 'shaped' as const,
        scale: 'small' as const
      }
      await answerLoad(shaped)
      expect(detail.openRows().has('hand-off-brief')).toBe(false)

      await move(shaped, {
        ...shaped,
        stage: 'ready',
        handOffBrief: '# Kettle',
        version: 2
      })

      expect(detail.openRows().has('hand-off-brief')).toBe(true)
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
      expect(isRefused('failed')).toBe(true)
    })

    it('says that nothing was undone when the Undo is not saved', async () => {
      await answerLoad(KETTLE)
      await move(KETTLE, EXPLORED)

      const undoing = messages.undo()
      flushResponse(http.expectOne('/api/ideas/kettle/stage'), null, 500)
      await undoing

      expect(messages.message()).toBeNull()
      expect(isRefused('failed')).toBe(true)
    })

    it('says nothing when the Idea was not shelved', async () => {
      await answerLoad(KETTLE)

      const shelving = detail.shelve(KETTLE)
      flushResponse(http.expectOne('/api/ideas/kettle/shelve'), null, 500)
      await shelving

      expect(messages.message()).toBeNull()
      expect(isRefused('failed')).toBe(true)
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
      expect(isRefused('failed')).toBe(true)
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
    const confirmation = TestBed.inject(Dialog).openDialogs[0]
    expect(confirmation?.componentInstance).toMatchObject({
      confirmation: {
        title: 'Delete “Idea kettle”?',
        message:
          'Its Questions, Assumptions, Notes and History go with it. This can’t be undone.',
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
      const confirmation = TestBed.inject(Dialog).openDialogs[0]

      expect(confirmation?.componentInstance).toMatchObject({
        confirmation: {
          message: `Its Questions, Assumptions, Notes and History go with it. ${sideEffect} This can’t be undone.`
        }
      })
      confirmation?.close(false)
      await deleting
    }
  )

  it('deletes nothing when the person keeps the Idea', async () => {
    await answerLoad(KETTLE)

    const deleting = detail.delete(KETTLE)
    TestBed.inject(Dialog).openDialogs[0]?.close(false)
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
      TestBed.inject(Dialog).openDialogs[0]?.close(true)
      const request = await vi.waitFor(() =>
        http.expectOne('/api/ideas/kettle?version=1')
      )
      goTo(TEAPOT)
      await answerLoad(TEAPOT)

      flushResponse(request, body, status)
      await deleting

      expect(forms.refusal()).toBeNull()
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
      expect(isRefused('failed')).toBe(false)
    }
  )

  it.each([
    {answer: 'approved', status: 200, body: PROPOSAL},
    {
      answer: 'refused as stale',
      status: 409,
      body: PROPOSAL_STALE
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
      expect(isRefused('conflict')).toBe(false)
      expect(isRefused('failed')).toBe(false)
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

  describe('deciding a Core Statement Proposal', () => {
    const APPROVED = {
      ...KETTLE,
      coreStatement: PROPOSAL.coreStatement,
      version: 2
    }
    const TYPED_STATEMENT = 'A kettle that listens'

    beforeEach(() => {
      sessionStorage.clear()
    })

    async function approve(
      approval: Partial<ApproveProposal> = {},
      approved: Idea = APPROVED
    ): Promise<void> {
      const approving = detail.approveProposal({
        proposalId: PROPOSAL.id,
        ...approval
      })
      flushResponse(
        http.expectOne(`/api/proposals/${PROPOSAL.id}/approve`),
        PROPOSAL
      )
      await settle()
      await answerLoad(approved)
      expect(await approving).toBe('saved')
    }

    async function approveOvertaken(changed: Idea): Promise<void> {
      const approving = detail.approveProposal({proposalId: PROPOSAL.id})
      flushResponse(
        http.expectOne(`/api/proposals/${PROPOSAL.id}/approve`),
        PROPOSAL_STALE,
        409
      )
      await settle()
      await answerLoad(changed)
      expect(await approving).toBe('not-saved')
    }

    function writeInEditForm(text: string): void {
      TestBed.inject(DraftService).keep(
        forms.buildProposalKey(PROPOSAL.id, 'edit'),
        text
      )
    }

    function getOvertaken(): OvertakenProposal {
      const [overtaken] = detail.overtakenProposals()
      if (overtaken === undefined) throw new Error('No Proposal was overtaken')
      return overtaken
    }

    it('writes the old Core Statement back with "Restore old text"', async () => {
      await answerLoad(KETTLE, [PROPOSAL])
      await approve()
      expect(messages.message()).toMatchObject({
        text: 'Proposal approved',
        undo: {label: 'Restore old text'}
      })

      const restoring = messages.undo()
      const request = http.expectOne('/api/ideas/kettle/core-statement')
      expect(request.request.body).toEqual({
        coreStatement: KETTLE.coreStatement,
        version: APPROVED.version
      })
      const restored = {...KETTLE, version: 3}
      flushResponse(request, restored)
      await settle()
      await answerLoad(restored)
      await restoring

      expect(detail.idea()).toEqual(restored)
      expect(messages.message()?.text).toBe(
        'The old Core Statement is back. The Proposal stays decided.'
      )
    })

    it('restores the old text with the version of the approval when the page could not be updated after it', async () => {
      await answerLoad(KETTLE, [PROPOSAL])
      const approving = detail.approveProposal({proposalId: PROPOSAL.id})
      flushResponse(
        http.expectOne(`/api/proposals/${PROPOSAL.id}/approve`),
        PROPOSAL
      )
      await settle()
      flushResponse(http.expectOne('/api/ideas/kettle'), null, 500)
      for (const request of http.match(() => true)) flushResponse(request, [])
      await approving
      expect(detail.refreshFailed()).toBe(true)

      const restoring = messages.undo()
      await answerLoad(APPROVED)
      await settle()
      const request = http.expectOne('/api/ideas/kettle/core-statement')

      expect(request.request.body).toEqual({
        coreStatement: KETTLE.coreStatement,
        version: APPROVED.version
      })
      const restored = {...KETTLE, version: 3}
      flushResponse(request, restored)
      await settle()
      await answerLoad(restored)
      await restoring
      expect(detail.idea()).toEqual(restored)
    })

    it('explains a refused decision although the Proposals can not be read again', async () => {
      await answerLoad(KETTLE, [PROPOSAL])
      writeInEditForm(TYPED_STATEMENT)
      const approving = detail.approveProposal({proposalId: PROPOSAL.id})
      flushResponse(
        http.expectOne(`/api/proposals/${PROPOSAL.id}/approve`),
        PROPOSAL_STALE,
        409
      )
      await settle()
      flushResponse(http.expectOne('/api/ideas/kettle/proposals'), null, 500)
      flushResponse(http.expectOne('/api/ideas/kettle'), APPROVED)
      flushResponse(http.expectOne('/api/ideas/kettle/building-set'), {
        customBuildingSet: null
      })
      flushResponse(http.expectOne('/api/problems'), [])
      flushResponse(http.expectOne('/api/ideas'), [KETTLE])
      await approving

      expect(detail.proposalsLoadFailed()).toBe(true)
      expect(getOvertaken().written?.text).toBe(TYPED_STATEMENT)
    })

    it('leaves a Core Statement being written alone when the text of an overtaken Proposal is too long to save', async () => {
      const drafts = TestBed.inject(DraftService)
      await answerLoad(KETTLE, [PROPOSAL])
      writeInEditForm('k'.repeat(501))
      drafts.keep('kettle:core-statement', 'A kettle that')
      await approveOvertaken(APPROVED)

      await detail.useWrittenText(getOvertaken())

      expect(drafts.read('kettle:core-statement')).toBe('A kettle that')
      expect(detail.overtakenProposals()).toHaveLength(1)
      expect(messages.message()?.text).toBe(
        'Save or discard the Core Statement you are writing first'
      )
    })

    it('says nothing about a rejection that was not saved', async () => {
      await answerLoad(KETTLE, [PROPOSAL])
      const rejecting = detail.rejectProposal({proposalId: PROPOSAL.id})
      flushResponse(
        http.expectOne(`/api/proposals/${PROPOSAL.id}/reject`),
        null,
        500
      )

      expect(await rejecting).toBe(false)
      expect(messages.message()).toBeNull()
    })

    it.each([
      {
        decision: 'approve',
        decide: () => detail.approveProposal({proposalId: PROPOSAL.id})
      },
      {
        decision: 'reject',
        decide: () => detail.rejectProposal({proposalId: PROPOSAL.id})
      }
    ])(
      'says nothing on the next Idea about a decision to $decision that was saved before',
      async ({decision, decide}) => {
        await answerLoad(KETTLE, [PROPOSAL])
        const deciding = decide()
        flushResponse(
          http.expectOne(`/api/proposals/${PROPOSAL.id}/${decision}`),
          PROPOSAL
        )
        await settle()
        const kettleReads = http.match((sent) =>
          sent.url.startsWith('/api/ideas/kettle')
        )
        goTo(TEAPOT)
        for (const request of kettleReads) flushResponse(request, null, 500)
        await deciding

        expect(messages.message()).toBeNull()
      }
    )

    it('leaves an overtaken Proposal behind when going to another Idea', async () => {
      await answerLoad(KETTLE, [PROPOSAL])
      await approveOvertaken(APPROVED)
      expect(detail.overtakenProposals()).toHaveLength(1)

      goTo(TEAPOT)

      expect(detail.overtakenProposals()).toEqual([])
    })

    it('offers no old text when the approved one is the same', async () => {
      await answerLoad(KETTLE, [PROPOSAL])

      await approve(
        {coreStatement: KETTLE.coreStatement},
        {
          ...KETTLE,
          version: 2
        }
      )

      expect(messages.message()).toEqual({text: 'Proposal approved'})
    })

    it('says that a Proposal was rejected and offers no way back', async () => {
      await answerLoad(KETTLE, [PROPOSAL])
      const rejecting = detail.rejectProposal({proposalId: PROPOSAL.id})
      flushResponse(
        http.expectOne(`/api/proposals/${PROPOSAL.id}/reject`),
        PROPOSAL
      )
      await settle()
      await answerLoad(KETTLE)

      expect(await rejecting).toBe(true)
      expect(messages.message()).toEqual({text: 'Proposal rejected'})
    })

    it('says why an overtaken Proposal leaves and shows the Idea as it is now', async () => {
      await answerLoad(KETTLE, [PROPOSAL])

      await approveOvertaken(APPROVED)

      expect(detail.idea()).toEqual(APPROVED)
      expect(detail.proposals()).toEqual([])
      expect(forms.refusal()).toBeNull()
      expect(getOvertaken().written).toBeNull()
    })

    it('makes the text written for an overtaken Proposal the Core Statement', async () => {
      await answerLoad(KETTLE, [PROPOSAL])
      writeInEditForm(TYPED_STATEMENT)
      await approveOvertaken(APPROVED)
      expect(getOvertaken().written?.text).toBe(TYPED_STATEMENT)

      const using = detail.useWrittenText(getOvertaken())
      const request = http.expectOne('/api/ideas/kettle/core-statement')
      expect(request.request.body).toEqual({
        coreStatement: TYPED_STATEMENT,
        version: APPROVED.version
      })
      const rewritten = {
        ...APPROVED,
        coreStatement: TYPED_STATEMENT,
        version: 3
      }
      flushResponse(request, rewritten)
      await settle()
      await answerLoad(rewritten)
      await using

      expect(detail.idea()).toEqual(rewritten)
      expect(detail.overtakenProposals()).toEqual([])
    })

    it('keeps the written text when it could not be saved', async () => {
      await answerLoad(KETTLE, [PROPOSAL])
      writeInEditForm(TYPED_STATEMENT)
      await approveOvertaken(APPROVED)

      const using = detail.useWrittenText(getOvertaken())
      flushResponse(
        http.expectOne('/api/ideas/kettle/core-statement'),
        null,
        500
      )
      await using

      expect(isRefused('failed')).toBe(true)
      expect(getOvertaken().written?.text).toBe(TYPED_STATEMENT)
    })

    it('opens the form for the Core Statement with a written text that is too long to save', async () => {
      const tooLong = 'k'.repeat(501)
      await answerLoad(KETTLE, [PROPOSAL])
      writeInEditForm(tooLong)
      await approveOvertaken(APPROVED)

      await detail.useWrittenText(getOvertaken())

      expect(forms.isOpen('kettle:core-statement')).toBe(true)
      expect(TestBed.inject(DraftService).read('kettle:core-statement')).toBe(
        tooLong
      )
      expect(detail.overtakenProposals()).toEqual([])
    })

    it('keeps a reason written for an overtaken Proposal as a Note', async () => {
      const reason = 'Listening is not the point'
      TestBed.inject(DraftService).keep(
        forms.buildProposalKey(PROPOSAL.id, 'reject'),
        reason
      )
      await answerLoad(APPROVED)

      const using = detail.useWrittenText(getOvertaken())
      const request = http.expectOne('/api/ideas/kettle/notes')
      expect(request.request.body).toMatchObject({text: reason})
      flushResponse(request, {...APPROVED, version: 3})
      await using

      expect(detail.overtakenProposals()).toEqual([])
    })

    it('forgets a written text that was saved although the person went on to another Idea', async () => {
      await answerLoad(KETTLE, [PROPOSAL])
      writeInEditForm(TYPED_STATEMENT)
      await approveOvertaken(APPROVED)

      const using = detail.useWrittenText(getOvertaken())
      flushResponse(http.expectOne('/api/ideas/kettle/core-statement'), {
        ...APPROVED,
        coreStatement: TYPED_STATEMENT,
        version: 3
      })
      await settle()
      goTo(TEAPOT)
      for (const request of http.match((sent) =>
        sent.url.startsWith('/api/ideas/kettle')
      )) {
        flushResponse(request, null, 500)
      }
      await using

      expect(
        TestBed.inject(DraftService).read('kettle:proposal:proposal-1:edit')
      ).toBeNull()
    })

    it('forgets the text written for a Proposal that was then approved as it is', async () => {
      await answerLoad(KETTLE, [PROPOSAL])
      writeInEditForm(TYPED_STATEMENT)

      await approve()

      expect(detail.overtakenProposals()).toEqual([])
    })
  })

  it('shows the Idea when only its Proposals can not be loaded', async () => {
    flushResponse(http.expectOne('/api/ideas/kettle/proposals'), null, 500)
    flushResponse(http.expectOne('/api/ideas/kettle'), KETTLE)
    flushResponse(http.expectOne('/api/ideas/kettle/building-set'), {
      customBuildingSet: null
    })
    flushResponse(http.expectOne('/api/problems'), [])
    flushResponse(http.expectOne('/api/ideas'), [KETTLE])
    await settle()

    expect(detail.idea()).toEqual(KETTLE)
    expect(detail.loadFailure()).toBeNull()
    expect(detail.proposalsLoadFailed()).toBe(true)

    const deleting = detail.delete(KETTLE)
    const [dialog] = TestBed.inject(Dialog).openDialogs
    expect(
      (dialog?.componentInstance as {confirmation: {message: string}})
        .confirmation.message
    ).toContain('Any open Proposal turns stale.')
    dialog?.close(false)
    await deleting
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

  describe('Graduating', () => {
    const LINK = 'https://github.com/example/kettle'
    const READY: Idea = {...KETTLE, stage: 'ready', scale: 'small'}
    const GRADUATED: Idea = {
      ...READY,
      stage: 'graduated',
      graduationLink: LINK,
      handOffBrief: '# Kettle',
      version: 2
    }

    beforeEach(async () => {
      sessionStorage.clear()
      TestBed.inject(GraduationLinkDraftsService).keep(KETTLE.id, LINK)
      await answerLoad(READY)
    })

    async function graduate(ideas: Idea[]): Promise<void> {
      const graduating = detail.graduate(LINK)
      flushResponse(http.expectOne('/api/ideas/kettle/graduate'), GRADUATED)
      expect(await graduating).toBe(true)
      await answerLoad(GRADUATED, [], ideas)
      flushResponse(http.expectOne('/api/proposals?state=open'), [])
      await settle()
    }

    it('lets the Building grow, forgets the typed link and offers the brief and the next Idea', async () => {
      await graduate([GRADUATED, TEAPOT])

      expect(detail.grown()).toBe(true)
      expect(TestBed.inject(GraduationLinkDraftsService).read(KETTLE.id)).toBe(
        ''
      )
      expect(messages.message()?.text).toBe('Graduated')
      expect(messages.message()?.undo).toBeUndefined()
      expect(messages.message()?.actions?.map(({label}) => label)).toEqual([
        'Copy as Markdown',
        'Next Idea'
      ])
    })

    it('leads the start page with the next Idea, also when the list was filtered', async () => {
      const navigate = vi
        .spyOn(TestBed.inject(Router), 'navigate')
        .mockResolvedValue(true)
      const view = TestBed.inject(IdeaListViewService)
      view.filter.update((filter) => ({...filter, search: 'cup'}))
      const leading = vi.spyOn(TestBed.inject(NeedsYouService), 'leadWith')
      await graduate([GRADUATED, TEAPOT])

      messages.message()?.actions?.at(-1)?.run()

      expect(leading).toHaveBeenCalledWith(TEAPOT.id)
      expect(navigate).toHaveBeenCalledWith(['/ideas'])
      expect(view.isFiltered()).toBe(false)
    })

    it.each([
      {works: true, text: 'Copied as Markdown'},
      {
        works: false,
        text: 'Copying is blocked. Use “Show the Markdown” below.'
      }
    ])(
      'copies the Hand-off Brief from the message: $text',
      async ({works, text}) => {
        const copy = vi
          .spyOn(TestBed.inject(Clipboard), 'copy')
          .mockReturnValue(works)
        await graduate([GRADUATED])
        expect(messages.message()?.actions).toHaveLength(1)

        messages.message()?.actions?.[0]?.run()

        expect(copy).toHaveBeenCalledWith('# Kettle')
        expect(messages.message()?.text).toBe(text)
      }
    )

    it('says beside the link that the Idea did not Graduate, and keeps the link', async () => {
      const graduating = detail.graduate(LINK)
      flushResponse(http.expectOne('/api/ideas/kettle/graduate'), null, 500)

      expect(await graduating).toBe(false)
      expect(forms.findRefusal(forms.buildGraduationKey())?.kind).toBe('failed')
      expect(forms.findRefusal(null)).toBeNull()
      expect(TestBed.inject(GraduationLinkDraftsService).read(KETTLE.id)).toBe(
        LINK
      )
      expect(messages.message()).toBeNull()
    })

    it('remembers the Idea whose Graduation the end of the session interrupted', async () => {
      const graduating = detail.graduate(LINK)
      flushResponse(http.expectOne('/api/ideas/kettle/graduate'), null, 401)
      await graduating

      expect(TestBed.inject(DraftService).readInterruptedForm()).toBe(
        forms.buildGraduationKey()
      )
    })

    it('leaves what is Refuted to the loose ends once nothing else is missing', async () => {
      expect(detail.canGraduate()).toBe(true)

      goTo(TEAPOT)
      await answerLoad({
        ...READY,
        id: TEAPOT.id,
        missingRequirements: ['problem']
      })
      expect(detail.canGraduate()).toBe(false)

      goTo(CUP)
      await answerLoad({...CUP, stage: 'explored', missingRequirements: []})
      expect(detail.canGraduate()).toBe(false)
    })

    it('opens the row that a loose end leads to', () => {
      expect(detail.openRows().has('questions')).toBe(false)

      detail.leadTo('questions')

      expect(detail.openRows().has('questions')).toBe(true)
    })

    it('says nothing once the person left the Idea', async () => {
      const graduating = detail.graduate(LINK)
      flushResponse(http.expectOne('/api/ideas/kettle/graduate'), GRADUATED)
      await graduating
      const proposals = http.expectOne('/api/proposals?state=open')
      goTo(TEAPOT)
      flushResponse(proposals, [])
      await settle()

      expect(messages.message()).toBeNull()
    })

    it('starts at the top of the list with the next Idea', async () => {
      vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true)
      const view = TestBed.inject(IdeaListViewService)
      view.rememberScrollPosition(400)
      await graduate([GRADUATED, TEAPOT])

      messages.message()?.actions?.at(-1)?.run()

      expect(view.takeScrollPosition()).toBe(0)
    })

    it('says nothing on the next Idea', async () => {
      const graduating = detail.graduate(LINK)
      const request = http.expectOne('/api/ideas/kettle/graduate')
      goTo(TEAPOT)
      await answerLoad(TEAPOT)
      flushResponse(request, GRADUATED)

      expect(await graduating).toBe(false)
      expect(messages.message()).toBeNull()
      http.expectNone('/api/proposals?state=open')
    })
  })

  it('reads the Proposals again after the Idea was retyped to Other, which turns its Merge Proposals stale', async () => {
    await answerLoad(KETTLE, [MERGE_PROPOSAL])

    const retyped = await retypeKettleToOther()

    // The form can be sent again while the Proposals are still being read.
    expect(detail.ideaTypeForm().submitting()).toBe(false)
    await answerLoad(retyped, [])
    expect(detail.proposals()).toEqual([])
  })

  it('keeps an Idea Type chosen while the Idea is read again after it was retyped to Other', async () => {
    await answerLoad(KETTLE)
    const retyped = await retypeKettleToOther()

    detail.ideaTypeForm.ideaType().value.set('business')
    await answerLoad(retyped)

    expect(detail.ideaTypeForm.ideaType().value()).toBe('business')
  })

  it('offers the saved Idea Type, also in place of one chosen for the Idea before', async () => {
    await answerLoad(KETTLE)
    expect(detail.ideaTypeForm.ideaType().value()).toBe('software')
    detail.ideaTypeForm.ideaType().value.set('business')

    goTo(TEAPOT)
    await answerLoad(TEAPOT)

    expect(detail.ideaTypeForm.ideaType().value()).toBe('software')
  })

  it('reads the Proposals again after a direct rewrite, which turns them stale', async () => {
    await answerLoad(KETTLE, [PROPOSAL])
    const rewritten = {...KETTLE, coreStatement: 'A kettle', version: 2}

    const submitting = detail.rewriteCoreStatement('A kettle')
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

  describe('the rows that start open', () => {
    const OPEN_QUESTION = {
      id: 'q1',
      text: 'Does it whistle?',
      blocking: false,
      answer: null
    }
    const ANSWERED_QUESTION = {...OPEN_QUESTION, id: 'q2', answer: 'Yes'}
    const REFUTED_ASSUMPTION = {
      id: 'a1',
      text: 'Everyone drinks tea',
      state: 'refuted' as const,
      note: null
    }

    async function listRowsOpenOn(idea: Partial<Idea>): Promise<IdeaRow[]> {
      await answerLoad({...KETTLE, ...idea})
      return [...detail.openRows()].sort()
    }

    it('are none on an Idea that needs nothing', async () => {
      expect(
        await listRowsOpenOn({
          questions: [ANSWERED_QUESTION],
          assumptions: [REFUTED_ASSUMPTION]
        })
      ).toEqual([])
    })

    it('are the Problems when the next stage needs one', async () => {
      expect(await listRowsOpenOn({missingRequirements: ['problem']})).toEqual([
        'problems'
      ])
    })

    it('are the Scale and the Questions when the next stage needs a Scale and an answer', async () => {
      expect(
        await listRowsOpenOn({
          stage: 'explored',
          missingRequirements: ['scale', 'answered-blocking-questions'],
          questions: [{...OPEN_QUESTION, blocking: true}]
        })
      ).toEqual(['questions', 'scale'])
    })

    it('is the First Step when the next stage needs it', async () => {
      expect(
        await listRowsOpenOn({
          stage: 'shaped',
          scale: 'small',
          missingRequirements: ['first-step']
        })
      ).toEqual(['first-step'])
    })

    it('are the Questions when one has no answer, Blocking or not', async () => {
      expect(
        await listRowsOpenOn({questions: [ANSWERED_QUESTION, OPEN_QUESTION]})
      ).toEqual(['questions'])
    })

    it('are not the Questions on a Ready Idea, where an open one holds nothing up', async () => {
      expect(
        await listRowsOpenOn({
          stage: 'ready',
          scale: 'small',
          questions: [OPEN_QUESTION]
        })
      ).toEqual([])
    })

    it('is the Hand-off Brief on an Idea that has one', async () => {
      expect(
        await listRowsOpenOn({
          stage: 'ready',
          scale: 'small',
          handOffBrief: '# Kettle'
        })
      ).toEqual(['hand-off-brief'])
    })

    it('are not the Questions on a Graduated Idea', async () => {
      expect(
        await listRowsOpenOn({
          stage: 'graduated',
          scale: 'small',
          questions: [OPEN_QUESTION]
        })
      ).toEqual([])
    })

    it('are none on a merged original, which can not be changed', async () => {
      expect(
        await listRowsOpenOn({
          mergedIntoTitle: 'Teapot',
          missingRequirements: ['problem'],
          questions: [OPEN_QUESTION]
        })
      ).toEqual([])
    })

    it('stay as they are when a change fills in what was missing', async () => {
      const idea = {...KETTLE, missingRequirements: ['problem' as const]}
      await answerLoad(idea)

      const linking = detail.linkProblem('cold-tea')
      flushResponse(http.expectOne('/api/ideas/kettle/problems/cold-tea'), {
        ...idea,
        missingRequirements: [],
        problems: [buildIdeaProblem({id: 'cold-tea'})],
        version: 2
      })
      await linking

      expect([...detail.openRows()]).toEqual(['problems'])
    })

    it('are set anew for the next Idea', async () => {
      await answerLoad({...KETTLE, missingRequirements: ['problem']})

      goTo(TEAPOT)

      expect([...detail.openRows()]).toEqual([])
      await answerLoad({...TEAPOT, questions: [OPEN_QUESTION]})
      expect([...detail.openRows()]).toEqual(['questions'])
    })

    it('stay as they are when the Idea is loaded again', async () => {
      await answerLoad({...KETTLE, missingRequirements: ['problem']})

      const reloading = detail.reload()
      await answerLoad({...KETTLE, questions: [OPEN_QUESTION], version: 2})
      await reloading

      expect([...detail.openRows()]).toEqual(['problems'])
    })

    it('include the Questions when the button for a Blocking Question without an answer is pressed', async () => {
      await answerLoad({
        ...KETTLE,
        stage: 'ready',
        scale: 'small',
        questions: [{...OPEN_QUESTION, blocking: true}]
      })

      detail.openRequirement('answered-blocking-questions')

      expect([...detail.openRows()]).toEqual(['questions'])
    })

    it('include the Scale when that requirement is pressed', async () => {
      await answerLoad(KETTLE)

      detail.openRequirement('scale')

      expect([...detail.openRows()]).toEqual(['scale'])
    })

    it('include the row of a requirement whose button is pressed', async () => {
      await answerLoad(KETTLE)

      detail.openRequirement('first-step')

      expect([...detail.openRows()]).toEqual(['first-step'])
      expect(forms.isOpen(forms.buildRowKey('first-step'))).toBe(true)
    })

    it('include the Problems, with the search for one to link, when that requirement is pressed', async () => {
      await answerLoad(KETTLE)

      detail.openRequirement('problem')

      expect([...detail.openRows()]).toEqual(['problems'])
      expect(forms.isOpen(forms.buildRowKey('problems'))).toBe(true)
    })
  })

  describe('changing a part', () => {
    const QUESTION = {
      id: 'q1',
      text: 'Does it whistle?',
      blocking: false,
      answer: null
    }
    const ASSUMPTION = {
      id: 'a1',
      text: 'Everyone drinks tea',
      state: 'untested' as const,
      note: null
    }
    const FULL_KETTLE = {
      ...KETTLE,
      firstStep: 'Buy a kettle',
      questions: [QUESTION],
      assumptions: [ASSUMPTION]
    }

    function answerWrite(url: string, saved: Partial<Idea>): void {
      flushResponse(http.expectOne(url), {
        ...FULL_KETTLE,
        version: 2,
        ...saved
      })
    }

    async function undo(url: string): Promise<{method: string; body: unknown}> {
      const undoing = messages.undo()
      const request = http.expectOne(url)
      flushResponse(request, {...FULL_KETTLE, version: 3})
      await undoing
      return {method: request.request.method, body: request.request.body}
    }

    beforeEach(async () => {
      await answerLoad(FULL_KETTLE)
    })

    function listTitleErrors(title: string): (string | undefined)[] {
      return listErrorMessages(title, detail.validateTitle)
    }

    it('renames the Idea and sets the old Title again on Undo', async () => {
      const renaming = detail.rename('Singing kettle')
      answerWrite('/api/ideas/kettle/title', {title: 'Singing kettle'})

      expect(await renaming).toBe(true)
      expect(messages.message()?.text).toBe('Title changed')
      expect((await undo('/api/ideas/kettle/title')).body).toEqual({
        title: KETTLE.title,
        version: 2
      })
    })

    it('sends nothing when the Title is the one it has', async () => {
      expect(await detail.rename(KETTLE.title)).toBe(true)

      http.expectNone('/api/ideas/kettle/title')
      expect(messages.message()).toBeNull()
    })

    it('offers no Undo when the Title was taken', async () => {
      const renaming = detail.rename('Teapot')
      flushResponse(
        http.expectOne('/api/ideas/kettle/title'),
        {
          type: IDEA_TITLE_TAKEN_TYPE,
          title: 'Title taken',
          status: 409,
          ideaId: 'teapot'
        },
        409
      )

      expect(await renaming).toBe(false)
      expect(messages.message()).toBeNull()
      expect(forms.refusal()).toBeNull()
      expect(listTitleErrors('Teapot')).toEqual([
        'Another Idea already has this Title.'
      ])
      expect(listTitleErrors('Teapot set')).toEqual([])
    })

    it('refuses no Title as taken on the next Idea', async () => {
      const renaming = detail.rename('Teapot')
      flushResponse(
        http.expectOne('/api/ideas/kettle/title'),
        {
          type: IDEA_TITLE_TAKEN_TYPE,
          title: 'Title taken',
          status: 409,
          ideaId: 'teapot'
        },
        409
      )
      await renaming

      goTo(CUP)

      expect(listTitleErrors('Teapot')).toEqual([])
    })

    it('rewrites the Core Statement and writes the old one back on Undo', async () => {
      const rewriting = detail.rewriteCoreStatement('A kettle that sings')
      answerWrite('/api/ideas/kettle/core-statement', {
        coreStatement: 'A kettle that sings'
      })
      await settle()
      await answerLoad({...FULL_KETTLE, version: 2})
      await rewriting

      expect(messages.message()?.text).toBe('Core Statement rewritten')
      const undoing = messages.undo()
      const request = http.expectOne('/api/ideas/kettle/core-statement')
      expect(request.request.body).toEqual({
        coreStatement: KETTLE.coreStatement,
        version: 2
      })
      flushResponse(request, {...FULL_KETTLE, version: 3})
      await settle()
      await answerLoad({...FULL_KETTLE, version: 3})
      await undoing
    })

    async function retype(
      ideaType: IdeaType,
      shown: Idea = FULL_KETTLE
    ): Promise<void> {
      detail.ideaTypeForm.ideaType().value.set(ideaType)
      const submitting = submit(detail.ideaTypeForm)
      flushResponse(http.expectOne('/api/ideas/kettle/type'), {
        ...shown,
        ideaType,
        version: shown.version + 1
      })
      await submitting
    }

    it('changes the Idea Type and sets the old one again on Undo', async () => {
      await retype('business')

      expect(messages.message()?.text).toBe('Idea Type is now Business')
      expect((await undo('/api/ideas/kettle/type')).body).toEqual({
        ideaType: 'software',
        version: 2
      })
    })

    it('offers no Undo for an Idea retyped to Other, which lost its stage', async () => {
      await retype('other')

      expect(messages.message()?.text).toBe('Idea Type is now Other')
      expect(messages.message()?.undo).toBeUndefined()
    })

    it('offers no Undo for an Idea retyped from Other, which started again as a Spark', async () => {
      const other = {...KETTLE, ideaType: 'other' as const, stage: null}
      goTo(TEAPOT)
      await answerLoad(TEAPOT)
      goTo(KETTLE)
      await answerLoad(other)

      await retype('software', other)

      expect(messages.message()?.text).toBe('Idea Type is now Software')
      expect(messages.message()?.undo).toBeUndefined()
    })

    it('links a Problem and unlinks it on Undo', async () => {
      const linking = detail.linkProblem('cold-tea')
      answerWrite('/api/ideas/kettle/problems/cold-tea', {})
      await linking

      expect(messages.message()?.text).toBe('Problem linked')
      expect(
        (await undo('/api/ideas/kettle/problems/cold-tea?version=2')).method
      ).toBe('DELETE')
    })

    it('unlinks a Problem and links it again on Undo', async () => {
      const unlinking = detail.unlinkProblem('cold-tea')
      answerWrite('/api/ideas/kettle/problems/cold-tea?version=1', {})
      await unlinking

      expect(messages.message()?.text).toBe('Problem unlinked')
      expect((await undo('/api/ideas/kettle/problems/cold-tea')).method).toBe(
        'PUT'
      )
    })

    it('adds a Link and removes that Link on Undo', async () => {
      const adding = detail.addLink({type: 'builds-on', linkedIdeaId: 'teapot'})
      answerWrite('/api/ideas/kettle/links', {
        links: [buildLink({id: 'link-1', relationship: 'builds-on'})]
      })
      await adding

      expect(messages.message()?.text).toBe('Link added')
      expect(
        (await undo('/api/ideas/kettle/links/link-1?version=2')).method
      ).toBe('DELETE')
    })

    it('removes a Link and adds it again on Undo', async () => {
      const removing = detail.removeLink(
        buildLink({
          id: 'link-1',
          relationship: 'conflicts-with',
          linkedIdea: {id: 'teapot', title: 'Teapot'}
        })
      )
      answerWrite('/api/ideas/kettle/links/link-1?version=1', {})
      await removing

      expect(messages.message()?.text).toBe('Link removed')
      expect((await undo('/api/ideas/kettle/links')).body).toEqual({
        type: 'conflicts-with',
        linkedIdeaId: 'teapot',
        version: 2
      })
    })

    it('offers no Undo for a removed Link that started at the other Idea', async () => {
      const removing = detail.removeLink(
        buildLink({id: 'link-1', relationship: 'built-on-by'})
      )
      answerWrite('/api/ideas/kettle/links/link-1?version=1', {})
      await removing

      expect(messages.message()?.text).toBe('Link removed')
      expect(messages.message()?.undo).toBeUndefined()
    })

    it('saves the First Step and sets the old one again on Undo', async () => {
      const saving = detail.saveFirstStep('Borrow a kettle')
      answerWrite('/api/ideas/kettle/first-step', {
        firstStep: 'Borrow a kettle'
      })
      await saving

      expect(messages.message()?.text).toBe('First Step saved')
      expect((await undo('/api/ideas/kettle/first-step')).body).toEqual({
        firstStep: 'Buy a kettle',
        version: 2
      })
    })

    it('clears the First Step and sets it again on Undo', async () => {
      const clearing = detail.clearFirstStep()
      answerWrite('/api/ideas/kettle/first-step?version=1', {firstStep: null})
      await clearing

      expect(messages.message()?.text).toBe('First Step cleared')
      expect((await undo('/api/ideas/kettle/first-step')).body).toEqual({
        firstStep: 'Buy a kettle',
        version: 2
      })
    })

    it('adds a Question without Undo, since the backend can not take one away', async () => {
      const adding = detail.addQuestion({text: 'Who pays?', blocking: true})
      answerWrite('/api/ideas/kettle/questions', {})
      await adding

      expect(messages.message()?.text).toBe('Question added')
      expect(messages.message()?.undo).toBeUndefined()
    })

    it('adds a Note without Undo, since the backend keeps every Note', async () => {
      const adding = detail.addNote('A kettle that sings')
      answerWrite('/api/ideas/kettle/notes', {})
      await adding

      expect(messages.message()?.text).toBe('Note added')
      expect(messages.message()?.undo).toBeUndefined()
    })

    it('rewords a Question and sets the old words again on Undo', async () => {
      const editing = detail.editQuestion({id: 'q1', text: 'Does it sing?'})
      answerWrite('/api/ideas/kettle/questions/q1/text', {})
      await editing

      expect(messages.message()?.text).toBe('Question reworded')
      expect((await undo('/api/ideas/kettle/questions/q1/text')).body).toEqual({
        text: QUESTION.text,
        version: 2
      })
    })

    it('saves an answer and reopens the Question on Undo', async () => {
      const answering = detail.answerQuestion({id: 'q1', answer: 'Yes'})
      answerWrite('/api/ideas/kettle/questions/q1/answer', {})
      await answering

      expect(messages.message()?.text).toBe('Answer saved')
      expect(
        (await undo('/api/ideas/kettle/questions/q1/answer?version=2')).method
      ).toBe('DELETE')
    })

    it('reopens a Question and gives it its answer again on Undo', async () => {
      goTo(TEAPOT)
      await answerLoad(TEAPOT)
      goTo(KETTLE)
      await answerLoad({
        ...FULL_KETTLE,
        questions: [{...QUESTION, answer: 'Yes'}]
      })

      const reopening = detail.reopenQuestion('q1')
      answerWrite('/api/ideas/kettle/questions/q1/answer?version=1', {})
      await reopening

      expect(messages.message()?.text).toBe('Question reopened')
      expect(
        (await undo('/api/ideas/kettle/questions/q1/answer')).body
      ).toEqual({answer: 'Yes', version: 2})
    })

    it('marks a Question Blocking and takes the mark off again on Undo', async () => {
      const marking = detail.setQuestionBlocking({id: 'q1', blocking: true})
      answerWrite('/api/ideas/kettle/questions/q1/blocking', {})
      await marking

      expect(messages.message()?.text).toBe('Question is Blocking')
      expect(
        (await undo('/api/ideas/kettle/questions/q1/blocking')).body
      ).toEqual({blocking: false, version: 2})
    })

    it('rewords an Assumption and sets the old words again on Undo', async () => {
      const editing = detail.editAssumption({id: 'a1', text: 'Most drink tea'})
      answerWrite('/api/ideas/kettle/assumptions/a1/text', {})
      await editing

      expect(messages.message()?.text).toBe('Assumption reworded')
      expect(
        (await undo('/api/ideas/kettle/assumptions/a1/text')).body
      ).toEqual({text: ASSUMPTION.text, version: 2})
    })

    it('marks an Assumption and sets its old state again on Undo', async () => {
      const marking = detail.setAssumptionState({
        assumptionId: 'a1',
        state: 'refuted',
        note: 'Nobody had a kettle'
      })
      answerWrite('/api/ideas/kettle/assumptions/a1/state', {})
      await marking

      expect(messages.message()?.text).toBe('Assumption is Refuted')
      expect(
        (await undo('/api/ideas/kettle/assumptions/a1/state')).body
      ).toEqual({state: 'untested', version: 2})
    })

    it('says nothing when the change was not saved', async () => {
      const saving = detail.saveFirstStep('Borrow a kettle')
      flushResponse(http.expectOne('/api/ideas/kettle/first-step'), null, 500)

      expect(await saving).toBe(false)
      expect(messages.message()).toBeNull()
      expect(isRefused('failed')).toBe(true)
    })

    it('sends a second change only once the first is saved, with the version that one answered with', async () => {
      const saving = detail.saveFirstStep('Borrow a kettle')
      const linking = detail.linkProblem('cold-tea')

      http.expectNone('/api/ideas/kettle/problems/cold-tea')
      answerWrite('/api/ideas/kettle/first-step', {})
      expect(await saving).toBe(true)
      await settle()
      const link = http.expectOne('/api/ideas/kettle/problems/cold-tea')
      expect(link.request.body).toEqual({version: 2})
      flushResponse(link, {...FULL_KETTLE, version: 3})
      expect(await linking).toBe(true)
    })

    it('sends a waiting change also when the one before failed', async () => {
      const saving = detail.saveFirstStep('Borrow a kettle')
      const linking = detail.linkProblem('cold-tea')
      flushResponse(http.expectOne('/api/ideas/kettle/first-step'), null, 500)
      expect(await saving).toBe(false)
      await settle()

      answerWrite('/api/ideas/kettle/problems/cold-tea', {})
      expect(await linking).toBe(true)
    })

    it('sends no waiting change of an Idea left meanwhile', async () => {
      const saving = detail.saveFirstStep('Borrow a kettle')
      const linking = detail.linkProblem('cold-tea')
      goTo(TEAPOT)
      answerWrite('/api/ideas/kettle/first-step', {})
      await saving

      expect(await linking).toBe(false)
      http.expectNone('/api/ideas/kettle/problems/cold-tea')
    })

    it('says that a change without a form is being saved once that takes long, and then what it did', async () => {
      const clearing = detail.clearFirstStep()
      await new Promise((resolve) => setTimeout(resolve, 450))

      expect(messages.message()?.text).toBe('Saving …')
      answerWrite('/api/ideas/kettle/first-step?version=1', {firstStep: null})
      await clearing
      expect(messages.message()?.text).toBe('First Step cleared')
    })

    it('stops saying that a change is being saved when it was not', async () => {
      const clearing = detail.clearFirstStep()
      await new Promise((resolve) => setTimeout(resolve, 450))
      flushResponse(
        http.expectOne('/api/ideas/kettle/first-step?version=1'),
        null,
        500
      )
      await clearing

      expect(messages.message()).toBeNull()
    })

    it('leaves saying that it is saving to the form a change was sent from', async () => {
      const formKey = forms.buildRowKey('first-step')
      forms.open(formKey)
      const saving = forms.sendFrom(formKey, () =>
        detail.saveFirstStep('Borrow a kettle')
      )
      await new Promise((resolve) => setTimeout(resolve, 450))

      expect(messages.message()).toBeNull()
      answerWrite('/api/ideas/kettle/first-step', {})
      await saving
    })

    it('says in its form that the Idea Type was not changed', async () => {
      const formKey = forms.buildKey('idea-type')
      forms.open(formKey)
      detail.ideaTypeForm.ideaType().value.set('business')

      const submitting = submit(detail.ideaTypeForm)
      flushResponse(http.expectOne('/api/ideas/kettle/type'), null, 500)
      await submitting

      expect(forms.findRefusal(formKey)?.kind).toBe('failed')
      expect(forms.isOpen(formKey)).toBe(true)
    })
  })

  describe('a change without a form that was not saved', () => {
    const SPARK: Idea = {...KETTLE, stage: 'spark', missingRequirements: []}

    function isMovingOn(): boolean {
      return forms.isWaitingAtButton(forms.buildNextStageKey())
    }

    function pressTryAgain(place: string | null): void {
      const refusal = forms.findRefusal(place)
      if (refusal?.kind !== 'failed' || refusal.retry === null) {
        throw new Error('There is no "Try again"')
      }
      refusal.retry()
    }

    it('says beside the button for the next stage that the Idea did not move, and moves it on another try', async () => {
      await answerLoad(SPARK)
      const moving = detail.moveTo(SPARK, 'explored')
      expect(isMovingOn()).toBe(true)
      flushResponse(http.expectOne('/api/ideas/kettle/stage'), null, 500)
      await moving
      expect(isMovingOn()).toBe(false)

      pressTryAgain(forms.buildNextStageKey())
      flushResponse(http.expectOne('/api/ideas/kettle/stage'), {
        ...SPARK,
        stage: 'explored',
        version: 2
      })
      await settle()

      expect(detail.idea()?.stage).toBe('explored')
      expect(forms.refusal()).toBeNull()
      expect(messages.message()?.text).toBe('Moved to Explored')
    })

    it('leaves the move of one Idea out of the next one shown, and lets that one move', async () => {
      await answerLoad(SPARK)
      const moving = detail.moveTo(SPARK, 'explored')
      const request = http.expectOne('/api/ideas/kettle/stage')

      goTo(TEAPOT)
      expect(isMovingOn()).toBe(false)
      const nextSpark: Idea = {...SPARK, id: TEAPOT.id}
      await answerLoad(nextSpark)
      void detail.moveTo(nextSpark, 'explored')
      expect(isMovingOn()).toBe(true)
      flushResponse(request, {...SPARK, stage: 'explored', version: 2})
      await moving

      expect(isMovingOn()).toBe(true)
    })

    it('says that an Idea was not deleted, and deletes it on another try without asking again', async () => {
      await answerLoad(KETTLE)
      const navigating = vi
        .spyOn(TestBed.inject(Router), 'navigateByUrl')
        .mockResolvedValue(true)
      const deleting = detail.delete(KETTLE)
      TestBed.inject(Dialog).openDialogs[0]?.close(true)
      await settle()
      flushResponse(http.expectOne('/api/ideas/kettle?version=1'), null, 500)
      await deleting
      expect(navigating).not.toHaveBeenCalled()

      pressTryAgain(null)
      flushResponse(http.expectOne('/api/ideas/kettle?version=1'), null, 204)
      await settle()

      expect(navigating).toHaveBeenCalledWith('/ideas')
    })

    it('moves once when the button is pressed twice', async () => {
      await answerLoad(SPARK)

      const moving = detail.moveTo(SPARK, 'explored')
      await detail.moveTo(SPARK, 'explored')
      flushResponse(http.expectOne('/api/ideas/kettle/stage'), {
        ...SPARK,
        stage: 'explored',
        version: 2
      })
      await moving

      expect(http.match('/api/ideas/kettle/stage')).toEqual([])
    })

    it('says on the Proposal that it was not approved, and approves it on another try', async () => {
      await answerLoad(KETTLE, [PROPOSAL])
      const approving = detail.approveProposal({proposalId: PROPOSAL.id})
      flushResponse(
        http.expectOne(`/api/proposals/${PROPOSAL.id}/approve`),
        null,
        500
      )
      await approving

      pressTryAgain(forms.buildApprovalKey(PROPOSAL.id))

      expect(http.match(`/api/proposals/${PROPOSAL.id}/approve`)).toHaveLength(
        1
      )
    })

    it('approves once while an approval is on its way, also one sent on another try', async () => {
      const url = `/api/proposals/${PROPOSAL.id}/approve`
      await answerLoad(KETTLE, [PROPOSAL])
      const approving = detail.approveProposal({proposalId: PROPOSAL.id})
      await detail.approveProposal({proposalId: PROPOSAL.id})
      flushResponse(http.expectOne(url), null, 500)
      await approving

      pressTryAgain(forms.buildApprovalKey(PROPOSAL.id))
      await detail.approveProposal({proposalId: PROPOSAL.id})

      expect(http.match(url)).toHaveLength(1)
    })

    it.each<{
      change: string
      start: () => Promise<void>
      url: string
    }>([
      {
        change: 'shelving',
        start: () => detail.shelve(SPARK),
        url: '/api/ideas/kettle/shelve'
      },
      {
        change: 'choosing the Scale',
        start: () => detail.chooseScale(SPARK, 'small'),
        url: '/api/ideas/kettle/scale'
      },
      {
        change: 'removing a Link',
        start: () =>
          detail.removeLink(buildLink({id: 'l1', relationship: 'builds-on'})),
        url: '/api/ideas/kettle/links/l1?version=1'
      }
    ])('sends $change again on another try', async ({start, url}) => {
      await answerLoad(SPARK)
      const changing = start()
      flushResponse(http.expectOne(url), null, 500)
      await changing

      pressTryAgain(null)

      expect(http.match(url)).toHaveLength(1)
    })

    it('takes a change back on another try and says so', async () => {
      const withFirstStep = {...KETTLE, firstStep: 'Buy a kettle'}
      await answerLoad(withFirstStep)
      const clearing = detail.clearFirstStep()
      flushResponse(http.expectOne('/api/ideas/kettle/first-step?version=1'), {
        ...KETTLE,
        version: 2
      })
      await clearing
      const undoing = messages.undo()
      flushResponse(http.expectOne('/api/ideas/kettle/first-step'), null, 500)
      await undoing

      pressTryAgain(null)
      flushResponse(http.expectOne('/api/ideas/kettle/first-step'), {
        ...withFirstStep,
        version: 3
      })
      await settle()

      expect(messages.message()?.text).toBe('Undone')
    })

    it('says at the top that anything else was not saved, and sends it on another try', async () => {
      const withFirstStep = {...KETTLE, firstStep: 'Buy a kettle'}
      await answerLoad(withFirstStep)
      const clearing = detail.clearFirstStep()
      flushResponse(
        http.expectOne('/api/ideas/kettle/first-step?version=1'),
        null,
        500
      )
      await clearing

      pressTryAgain(null)
      flushResponse(http.expectOne('/api/ideas/kettle/first-step?version=1'), {
        ...KETTLE,
        version: 2
      })
      await settle()

      expect(detail.idea()?.firstStep).toBeNull()
      expect(messages.message()?.text).toBe('First Step cleared')
    })
  })

  describe('what Agents changed since the last visit', () => {
    beforeEach(() => {
      localStorage.clear()
    })

    it('is marked while the Idea stays open, also after a save, and not on the next visit', async () => {
      const question = buildContribution({
        kind: 'question-added',
        body: 'Does it whistle?',
        agentClientId: 'research-agent',
        createdAt: new Date(Date.now() + 1000).toISOString()
      })
      const asked = {...KETTLE, contributions: [question]}
      await answerLoad(asked)
      expect([...detail.newRows()]).toEqual(['questions'])

      const adding = detail.addNote('It should')
      flushResponse(http.expectOne('/api/ideas/kettle/notes'), {
        ...asked,
        version: 2
      })
      await adding
      expect([...detail.newRows()]).toEqual(['questions'])

      goTo(TEAPOT)
      expect([...detail.newRows()]).toEqual([])
    })
  })

  describe('a save that the end of the session interrupted', () => {
    let drafts: DraftService

    beforeEach(() => {
      sessionStorage.clear()
      drafts = TestBed.inject(DraftService)
    })

    async function logIn(): Promise<void> {
      const loaded = TestBed.inject(SessionService).load()
      flushResponse(http.expectOne('/api/me'), {
        id: 'a1',
        displayName: 'Ada Lovelace',
        avatarUrl: null
      })
      await loaded
    }

    async function saveFirstStepAnswering(status: number): Promise<void> {
      const formKey = forms.buildRowKey('first-step')
      forms.open(formKey)
      const saving = forms.sendFrom(formKey, () =>
        detail.saveFirstStep('Borrow a kettle')
      )
      flushResponse(
        http.expectOne('/api/ideas/kettle/first-step'),
        null,
        status
      )
      await saving
    }

    it('is remembered by its form when nobody is logged in any more', async () => {
      await answerLoad(KETTLE)

      await saveFirstStepAnswering(401)

      expect(drafts.readInterruptedForm()).toBe('kettle:first-step')
    })

    it('is not remembered when the save failed for another reason', async () => {
      await logIn()
      await answerLoad(KETTLE)

      await saveFirstStepAnswering(500)

      expect(drafts.readInterruptedForm()).toBeNull()
    })

    it('is not remembered for a change without a form', async () => {
      await answerLoad(KETTLE)

      const clearing = detail.clearFirstStep()
      flushResponse(
        http.expectOne('/api/ideas/kettle/first-step?version=1'),
        null,
        401
      )
      await clearing

      expect(drafts.readInterruptedForm()).toBeNull()
    })

    it('has its form and the row of that form open again when the Idea is shown next', async () => {
      drafts.keepInterruptedForm('kettle:first-step')

      await answerLoad(KETTLE)

      expect(forms.isOpen('kettle:first-step')).toBe(true)
      expect([...detail.openRows()]).toEqual(['first-step'])
      expect(drafts.readInterruptedForm()).toBeNull()
    })

    it('has a form outside the rows open again, too', async () => {
      drafts.keepInterruptedForm('kettle:title')

      await answerLoad(KETTLE)

      expect(forms.isOpen('kettle:title')).toBe(true)
      expect([...detail.openRows()]).toEqual([])
    })

    it('waits for its own Idea', async () => {
      drafts.keepInterruptedForm('teapot:first-step')

      await answerLoad(KETTLE)

      expect(forms.isOpen('teapot:first-step')).toBe(false)
      expect(drafts.readInterruptedForm()).toBe('teapot:first-step')
    })
  })

  describe('a change that an Agent overtook', () => {
    const CONFLICT = {
      type: 'about:blank',
      title: 'Version conflict',
      status: 409
    }
    const CAPTURED = buildContribution({kind: 'captured', body: 'A kettle'})
    const SHOWN = {...KETTLE, contributions: [CAPTURED]}
    const ASKED = buildContribution({
      kind: 'question-added',
      body: 'Would it still be useful without the whistle?',
      agentName: 'Research Agent'
    })

    async function saveOvertaken(): Promise<void> {
      const saving = detail.addNote('A kettle that sings')
      flushResponse(http.expectOne('/api/ideas/kettle/notes'), CONFLICT, 409)
      expect(await saving).toBe(false)
    }

    beforeEach(async () => {
      await answerLoad(SHOWN)
    })

    function listChanges(): string[] | null {
      const refusal = forms.refusal()
      return refusal?.kind === 'conflict' ? refusal.changes : null
    }

    it('says at once that the Idea changed, and keeps showing it as it was', async () => {
      await saveOvertaken()

      expect(forms.refusal()).toEqual({
        kind: 'conflict',
        formKey: null,
        cause: 'This Idea changed while you had it open',
        changes: []
      })
      expect(detail.idea()).toEqual(SHOWN)
    })

    it('says who changed what, newest first, once the new version is read', async () => {
      await saveOvertaken()
      flushResponse(http.expectOne('/api/ideas/kettle'), {
        ...SHOWN,
        version: 3,
        contributions: [
          CAPTURED,
          ASKED,
          buildContribution({kind: 'scale-set', body: 'large'})
        ]
      })
      await settle()

      expect(listChanges()).toEqual([
        'Ada Lovelace: Set the Scale to Large',
        'Research Agent: Asked a Question: Would it still be useful without the whistle?'
      ])
      expect(detail.idea()).toEqual(SHOWN)
    })

    it.each([
      {count: 4, others: 'and 1 more change'},
      {count: 5, others: 'and 2 more changes'}
    ])(
      'names the three newest of $count changes and counts the others',
      async ({count, others}) => {
        await saveOvertaken()
        flushResponse(http.expectOne('/api/ideas/kettle'), {
          ...SHOWN,
          version: count + 1,
          contributions: [CAPTURED, ...Array.from({length: count}, () => ASKED)]
        })
        await settle()

        expect(listChanges()).toHaveLength(4)
        expect(listChanges()?.at(-1)).toBe(others)
      }
    )

    it('names a single change in the sentence instead of a list', async () => {
      await saveOvertaken()
      flushResponse(http.expectOne('/api/ideas/kettle'), {
        ...SHOWN,
        version: 2,
        contributions: [CAPTURED, ASKED]
      })
      await settle()

      const refusal = forms.refusal()
      expect(refusal?.kind === 'conflict' && refusal.cause).toBe(
        'Research Agent asked a Question here while you had the Idea open'
      )
      expect(listChanges()).toEqual([])
    })

    it('says of the reader’s own move that they moved the Idea', async () => {
      const move = buildContribution({kind: 'stage-changed', body: 'shaped'})
      const loaded = TestBed.inject(SessionService).load()
      flushResponse(http.expectOne('/api/me'), {
        id: move.accountId,
        displayName: move.accountName,
        avatarUrl: null
      })
      await loaded
      await saveOvertaken()
      flushResponse(http.expectOne('/api/ideas/kettle'), {
        ...SHOWN,
        version: 2,
        contributions: [CAPTURED, move]
      })
      await settle()

      const refusal = forms.refusal()
      expect(refusal?.kind === 'conflict' && refusal.cause).toBe(
        'You moved the Idea to Shaped here while you had the Idea open'
      )
    })

    it('shortens a long change', async () => {
      await saveOvertaken()
      flushResponse(http.expectOne('/api/ideas/kettle'), {
        ...SHOWN,
        version: 2,
        contributions: [
          CAPTURED,
          ASKED,
          buildContribution({kind: 'note', body: 'k'.repeat(500)})
        ]
      })
      await settle()

      expect(listChanges()?.[0]).toBe(`Ada Lovelace: ${'k'.repeat(140)} …`)
    })

    it('still says that the Idea changed when the new version can not be read', async () => {
      await saveOvertaken()
      flushResponse(http.expectOne('/api/ideas/kettle'), null, 500)
      await settle()

      expect(isRefused('conflict')).toBe(true)
    })

    it('says it in the form the change was sent from', async () => {
      const formKey = forms.buildRowKey('first-step')
      forms.open(formKey)

      const saving = forms.sendFrom(formKey, () =>
        detail.saveFirstStep('Borrow a kettle')
      )
      flushResponse(
        http.expectOne('/api/ideas/kettle/first-step'),
        CONFLICT,
        409
      )
      await saving

      expect(forms.findRefusal(formKey)?.kind).toBe('conflict')
      expect(forms.findRefusal(null)).toBeNull()
    })

    it('says a failure in the form the change was sent from, too', async () => {
      const formKey = forms.buildRowKey('first-step')
      forms.open(formKey)

      const saving = forms.sendFrom(formKey, () =>
        detail.saveFirstStep('Borrow a kettle')
      )
      flushResponse(http.expectOne('/api/ideas/kettle/first-step'), null, 500)
      await saving

      expect(forms.findRefusal(formKey)?.kind).toBe('failed')
    })

    it('loads the new version when asked, keeps the forms open and says that the Idea is up to date', async () => {
      const changed = {...SHOWN, version: 2, contributions: [CAPTURED, ASKED]}
      const formKey = forms.buildRowKey('first-step')
      forms.open(formKey)
      await saveOvertaken()
      flushResponse(http.expectOne('/api/ideas/kettle'), changed)
      await settle()

      forms.requestNewVersion()
      await answerLoad(changed)
      await settle()

      expect(detail.idea()).toEqual(changed)
      expect(forms.refusal()).toBeNull()
      expect(forms.isOpen(formKey)).toBe(true)
      expect(messages.message()?.text).toBe('The Idea is up to date')
    })

    it('forgets the refusal with the next change', async () => {
      await saveOvertaken()

      const saving = detail.addNote('A kettle that sings')
      flushResponse(http.expectOne('/api/ideas/kettle/notes'), {
        ...SHOWN,
        version: 2
      })
      await saving

      expect(forms.refusal()).toBeNull()
    })
  })
})
