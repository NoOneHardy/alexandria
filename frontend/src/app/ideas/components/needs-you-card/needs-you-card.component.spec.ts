import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter} from '@angular/router'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import type {LifecycleStage} from '@alexandria/common/lifecycle-stage-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import {beforeEach, describe, expect, it} from 'vitest'
import type {IdeaNeed} from '../../../shared/models/idea-need'
import type {SaveResult} from '../../../shared/models/save-result'
import {DraftService} from '../../../shared/services/draft.service'
import {IdeasService} from '../../../shared/services/ideas.service'
import {MessageService} from '../../../shared/services/message.service'
import {buildContribution} from '../../../shared/testing/build-contribution'
import {buildIdea} from '../../../shared/testing/build-idea'
import {buildMergeProposal} from '../../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import type {NamedNeed} from '../../models/named-need'
import type {OvertakenProposal} from '../../models/overtaken-proposal'
import {IdeaActionsService} from '../../services/idea-actions.service'
import {IdeaDecisionsService} from '../../services/idea-decisions.service'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {IdeaWritesService} from '../../services/idea-writes.service'
import {NeedsYouService} from '../../services/needs-you.service'
import {NeedsYouCardComponent} from './needs-you-card.component'

const QUESTION = {
  id: 'question-1',
  text: 'Who shares a kettle?',
  blocking: true,
  answer: null
}
const ANSWER = 'Everyone in the kitchen'
const CONFLICT = {type: 'about:blank', title: 'Conflict', status: 409}

// Changed in this order, so that the kettle comes first.
const KETTLE = buildIdea({
  id: 'kettle',
  stage: 'explored',
  missingRequirements: ['answered-blocking-questions', 'scale'],
  questions: [QUESTION],
  contributions: [
    buildContribution({
      kind: 'captured',
      body: 'kettle',
      createdAt: '2026-12-19T08:00:00.000Z'
    })
  ]
})
const ANSWERED_KETTLE: Idea = {
  ...KETTLE,
  version: 2,
  missingRequirements: ['scale'],
  questions: [{...QUESTION, answer: ANSWER}]
}
const TEAPOT = buildIdea({id: 'teapot'})

interface NeedsYouCard {
  need: Signal<IdeaNeed | null>
  name: Signal<NamedNeed>
  nextStageLacking: Signal<LifecycleStage | null>
  answerQuestion: (answer: string) => Promise<boolean>
  nextStandsBelow: Signal<boolean>
  showNext: () => void
}

describe('NeedsYouCardComponent', () => {
  let fixture: ComponentFixture<NeedsYouCardComponent>
  let card: NeedsYouCard
  let http: HttpTestingController
  let needsYou: NeedsYouService
  let messages: MessageService
  let forms: IdeaFormsService
  let writes: IdeaWritesService
  let actions: IdeaActionsService
  let decisions: {
    proposals: Signal<Proposal[]>
    overtakenProposals: Signal<OvertakenProposal[]>
    approveProposal: (approval: ApproveProposal) => Promise<SaveResult>
    rejectProposal: (rejection: RejectProposal) => Promise<boolean>
  }

  beforeEach(() => {
    sessionStorage.clear()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    http = TestBed.inject(HttpTestingController)
    needsYou = TestBed.inject(NeedsYouService)
    messages = TestBed.inject(MessageService)
  })

  function answerLists(ideas: Idea[], proposals: Proposal[] | null): void {
    flushResponse(http.expectOne('/api/ideas'), ideas)
    flushResponse(
      http.expectOne('/api/proposals?state=open'),
      proposals,
      proposals === null ? 500 : 200
    )
  }

  async function show(
    ideas: Idea[],
    proposals: Proposal[] = []
  ): Promise<void> {
    const opening = needsYou.open()
    answerLists(ideas, proposals)
    await opening
    fixture = TestBed.createComponent(NeedsYouCardComponent)
    card = fixture.componentInstance as unknown as NeedsYouCard
    const {injector} = fixture.componentRef
    forms = injector.get(IdeaFormsService)
    writes = injector.get(IdeaWritesService)
    actions = injector.get(IdeaActionsService)
    decisions = injector.get(IdeaDecisionsService)
    TestBed.tick()
  }

  async function answer(): Promise<void> {
    const saving = card.answerQuestion(ANSWER)
    flushResponse(
      http.expectOne('/api/ideas/kettle/questions/question-1/answer'),
      ANSWERED_KETTLE
    )
    expect(await saving).toBe(true)
    TestBed.tick()
  }

  it('stays on an Idea whose Question was answered and names what its next stage lacks', async () => {
    await show([KETTLE, TEAPOT])
    expect(card.name().title).toBe(KETTLE.title)
    expect(card.need()?.kind).toBe('question')

    await answer()

    expect(card.name().title).toBe(KETTLE.title)
    expect(card.need()).toBeNull()
    expect(card.nextStageLacking()).toBe('shaped')
    expect(TestBed.inject(IdeasService).ideas()).toEqual([
      ANSWERED_KETTLE,
      TEAPOT
    ])
    expect(needsYou.entries().map(({key}) => key)).toEqual(['teapot'])
  })

  it('offers the move once the last requirement is met', async () => {
    await show([KETTLE])
    await answer()

    const choosing = actions.chooseScale(ANSWERED_KETTLE, 'small')
    flushResponse(http.expectOne('/api/ideas/kettle/scale'), {
      ...ANSWERED_KETTLE,
      version: 3,
      scale: 'small',
      missingRequirements: []
    })
    await choosing

    expect(card.need()).toEqual({kind: 'move', nextStage: 'shaped'})
  })

  it('takes an answer back with Undo', async () => {
    await show([KETTLE])
    await answer()

    const undoing = messages.undo()
    flushResponse(
      http.expectOne('/api/ideas/kettle/questions/question-1/answer?version=2'),
      {...KETTLE, version: 3}
    )
    await undoing

    expect(card.need()?.kind).toBe('question')
  })

  it('takes the message with its Undo along when the person goes on', async () => {
    await show([KETTLE, TEAPOT])
    await answer()
    expect(messages.message()?.text).toBe('Answer saved')

    card.showNext()
    TestBed.tick()

    expect(messages.message()).toBeNull()
    expect(card.name().title).toBe(TEAPOT.title)
    expect(card.need()?.kind).toBe('move')
  })

  it('waits for a change that is on its way before it goes on', async () => {
    await show([KETTLE, TEAPOT])
    const saving = card.answerQuestion(ANSWER)

    card.showNext()
    TestBed.tick()
    expect(card.name().title).toBe(KETTLE.title)

    flushResponse(
      http.expectOne('/api/ideas/kettle/questions/question-1/answer'),
      ANSWERED_KETTLE
    )
    await saving
    await settle()
    card.showNext()
    TestBed.tick()
    expect(card.name().title).toBe(TEAPOT.title)
  })

  it('leaves the open form and the refusal of an Idea behind when the person goes on', async () => {
    await show([KETTLE, TEAPOT])
    forms.open('kettle:questions:question-1:answer')
    const saving = forms.sendFrom('kettle:questions:question-1:answer', () =>
      card.answerQuestion(ANSWER)
    )
    flushResponse(
      http.expectOne('/api/ideas/kettle/questions/question-1/answer'),
      null,
      500
    )
    expect(await saving).toBe(false)
    expect(forms.refusal()?.kind).toBe('failed')
    expect(card.nextStandsBelow()).toBe(true)
    await settle()

    card.showNext()
    TestBed.tick()

    expect(forms.refusal()).toBeNull()
    expect(forms.isAnyOpen()).toBe(false)
    expect(card.nextStandsBelow()).toBe(false)
  })

  it('moves the Idea on, lets its Building grow and offers to undo it', async () => {
    await show([TEAPOT])

    const moving = actions.moveTo(TEAPOT, 'explored')
    flushResponse(http.expectOne('/api/ideas/teapot/stage'), {
      ...TEAPOT,
      version: 2,
      stage: 'explored',
      missingRequirements: ['scale']
    })
    await moving

    expect(writes.grown()).toBe(true)
    expect(messages.message()?.text).toBe('Moved to Explored')
    expect(messages.message()?.undo).toBeDefined()
    expect(card.nextStageLacking()).toBe('shaped')
  })

  it('loads the new version after a conflict and keeps the form open', async () => {
    await show([KETTLE])
    const formKey = 'kettle:questions:question-1:answer'
    forms.open(formKey)
    const saving = forms.sendFrom(formKey, () => card.answerQuestion(ANSWER))
    flushResponse(
      http.expectOne('/api/ideas/kettle/questions/question-1/answer'),
      CONFLICT,
      409
    )
    await saving
    const changed = {...KETTLE, version: 5, title: 'Kinder kettle'}
    flushResponse(http.expectOne('/api/ideas/kettle'), changed)
    await settle()
    expect(forms.refusal()?.kind).toBe('conflict')

    forms.requestNewVersion()
    answerLists([changed], [])
    await settle()
    TestBed.tick()

    expect(forms.refusal()).toBeNull()
    expect(forms.isOpen(formKey)).toBe(true)
    expect(card.name().title).toBe('Kinder kettle')
    expect(messages.message()?.text).toBe('The Idea is up to date')
  })

  it('opens the form again whose save the end of the session interrupted', async () => {
    const formKey = 'teapot:first-step'
    TestBed.inject(DraftService).keepInterruptedForm(formKey)

    await show([KETTLE, TEAPOT])

    expect(card.name().title).toBe(TEAPOT.title)
    expect(forms.isOpen(formKey)).toBe(true)
    expect(TestBed.inject(DraftService).readInterruptedForm()).toBeNull()
  })

  it('keeps a saved Idea when a list from before the save arrives', async () => {
    await show([KETTLE])
    await answer()

    const refreshing = needsYou.refresh()
    answerLists([KETTLE], [])
    await refreshing
    TestBed.tick()

    expect(writes.idea()).toEqual(ANSWERED_KETTLE)
  })

  it('says nothing about a new version when the person went on meanwhile', async () => {
    await show([KETTLE, TEAPOT])
    forms.requestNewVersion()

    card.showNext()
    TestBed.tick()
    answerLists([KETTLE, TEAPOT], [])
    await settle()

    expect(card.name().title).toBe(TEAPOT.title)
    expect(messages.message()).toBeNull()
  })

  it('counts the 14 days like the list does', async () => {
    const assumption = {
      id: 'a1',
      text: 'Tea drinkers wait',
      state: 'refuted' as const,
      note: null
    }
    const daysAgo = (days: number): string =>
      new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
    const buildRefuted = (days: number): Idea => ({
      ...TEAPOT,
      missingRequirements: ['problem'],
      assumptions: [assumption],
      contributions: [
        buildContribution({
          kind: 'assumption-state-changed',
          body: 'refuted',
          assumptionId: assumption.id,
          createdAt: daysAgo(days)
        })
      ]
    })
    await show([buildRefuted(13)])
    expect(card.need()?.kind).toBe('refuted')

    const refreshing = needsYou.refresh()
    answerLists([{...buildRefuted(15), version: 2}], [])
    await refreshing
    TestBed.tick()
    expect(card.need()).toBeNull()
  })

  it('leaves a Merge to its own entry once the Core Statement is decided', async () => {
    const proposal = buildProposal({id: 'rewrite', ideaId: TEAPOT.id})
    const merge = buildMergeProposal({
      id: 'merge',
      originals: [KETTLE, TEAPOT].map(({id, title}) => ({id, title}))
    })
    await show([TEAPOT, KETTLE], [proposal, merge])
    while (card.need()?.kind !== 'core-statement') {
      card.showNext()
      TestBed.tick()
    }

    const rejecting = decisions.rejectProposal({proposalId: proposal.id})
    flushResponse(http.expectOne('/api/proposals/rewrite/reject'), {
      ...proposal,
      state: 'rejected'
    })
    await settle()
    answerLists([TEAPOT, KETTLE], [merge])
    await rejecting

    expect(card.need()).toEqual({kind: 'move', nextStage: 'explored'})
    expect(needsYou.next()?.key).toBe('merge')
  })

  describe('a Core Statement Proposal', () => {
    const PROPOSAL = buildProposal({id: 'rewrite', ideaId: TEAPOT.id})

    it('is approved, goes on to the next reason and offers the old text back', async () => {
      await show([KETTLE, TEAPOT], [PROPOSAL])
      expect(card.need()).toEqual({kind: 'core-statement', proposal: PROPOSAL})

      const approving = decisions.approveProposal({proposalId: PROPOSAL.id})
      flushResponse(http.expectOne('/api/proposals/rewrite/approve'), {
        ...PROPOSAL,
        state: 'approved'
      })
      await settle()
      expect(card.need()?.kind).toBe('move')
      answerLists(
        [
          KETTLE,
          {...TEAPOT, version: 2, coreStatement: PROPOSAL.coreStatement}
        ],
        []
      )
      expect(await approving).toBe('saved')

      expect(card.need()?.kind).toBe('move')
      expect(writes.idea()?.coreStatement).toBe(PROPOSAL.coreStatement)
      expect(messages.message()?.undo?.label).toBe('Restore old text')
    })

    it('says so when the change is saved but could not be read again', async () => {
      await show([TEAPOT], [PROPOSAL])

      const rejecting = decisions.rejectProposal({proposalId: PROPOSAL.id})
      flushResponse(http.expectOne('/api/proposals/rewrite/reject'), {
        ...PROPOSAL,
        state: 'rejected'
      })
      await settle()
      answerLists([TEAPOT], null)

      expect(await rejecting).toBe(true)
      expect(writes.refreshFailed()).toBe(true)
    })

    it('is shown as overtaken with what was written for it', async () => {
      await show([KETTLE, TEAPOT], [PROPOSAL])
      const formKey = 'teapot:proposal:rewrite:edit'
      TestBed.inject(DraftService).keep(formKey, 'A kinder teapot')

      const approving = decisions.approveProposal({
        proposalId: PROPOSAL.id,
        coreStatement: 'A kinder teapot'
      })
      flushResponse(
        http.expectOne('/api/proposals/rewrite/approve'),
        CONFLICT,
        409
      )
      await settle()
      answerLists([KETTLE, TEAPOT], [])
      expect(await approving).toBe('not-saved')

      expect(card.name().title).toBe(TEAPOT.title)
      expect(decisions.overtakenProposals()).toEqual([
        {
          proposalId: PROPOSAL.id,
          written: {form: 'edit', formKey, text: 'A kinder teapot'}
        }
      ])
    })
  })

  it('names all Ideas of a Merge and leads to the Proposals', async () => {
    const merge = buildMergeProposal({
      id: 'merge',
      originals: [KETTLE, TEAPOT].map(({id, title}) => ({id, title}))
    })
    const otherMerge = buildMergeProposal({...merge, id: 'other-merge'})

    await show([KETTLE, TEAPOT], [merge, otherMerge])

    expect(card.name().title).toBe('Idea kettle and Idea teapot')
    expect(card.name().address).toEqual(['/proposals'])
    expect(card.need()).toEqual({kind: 'merge', proposals: [merge]})

    card.showNext()
    TestBed.tick()
    expect(card.need()).toEqual({kind: 'merge', proposals: [otherMerge]})
  })
})
