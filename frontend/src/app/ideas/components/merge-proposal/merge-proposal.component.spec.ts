import {Dialog} from '@angular/cdk/dialog'
import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {provideRouter, Router} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {IDEA_TITLE_TAKEN_TYPE} from '@alexandria/common/idea-title-taken-type'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {FormsService} from '../../../shared/services/forms.service'
import {MessageService} from '../../../shared/services/message.service'
import {buildContribution} from '../../../shared/testing/build-contribution'
import {buildIdea} from '../../../shared/testing/build-idea'
import {buildMergeProposal} from '../../../shared/testing/build-merge-proposal'
import {buildProposal} from '../../../shared/testing/build-proposal'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import type {ClosedProposal} from '../../models/closed-proposal'
import {buildProposalMergeId} from '../../services/build-proposal-merge-id'
import {MergeDecisionService} from '../../services/merge-decision.service'
import {MergeDraftsService} from '../../services/merge-drafts.service'
import {MergeEditsService} from '../../services/merge-edits.service'
import {MergeProposalComponent} from './merge-proposal.component'

const KETTLE = buildIdea({id: 'kettle', title: 'Kettle', version: 3})
const TEAPOT = buildIdea({id: 'teapot', title: 'Teapot', version: 5})
const SHOP = buildIdea({id: 'shop', title: 'Tea shop'})
const TEA_SET = buildIdea({id: 'tea-set', title: 'Tea set'})
const PROPOSAL = buildMergeProposal({
  id: 'proposal-1',
  title: 'Tea set',
  coreStatement: 'Tea things',
  originals: [KETTLE, TEAPOT].map(({id, title}) => ({id, title}))
})
const APPROVE_URL = '/api/proposals/proposal-1/approve'
const REJECT_URL = '/api/proposals/proposal-1/reject'
const OPEN_URL = '/api/proposals?state=open'
const MERGED = [
  {...KETTLE, mergedIntoTitle: 'Tea set'},
  {...TEAPOT, mergedIntoTitle: 'Tea set'},
  TEA_SET
]

interface MergeProposalView {
  state: Signal<string>
  closed: Signal<ClosedProposal | null>
  loadAgain: () => Promise<void>
  mergeByHand: (proposal: MergeProposal, ideas: Idea[]) => Promise<void>
}

describe('MergeProposalComponent', () => {
  let fixture: ComponentFixture<MergeProposalComponent>
  let view: MergeProposalView
  let decision: MergeDecisionService
  let forms: FormsService
  let http: HttpTestingController
  let messages: MessageService
  let edits: MergeEditsService
  let navigate: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    })
    navigate = vi
      .spyOn(TestBed.inject(Router), 'navigate')
      .mockResolvedValue(true)
    http = TestBed.inject(HttpTestingController)
    messages = TestBed.inject(MessageService)
    edits = TestBed.inject(MergeEditsService)
  })

  function create(from?: string): void {
    fixture = TestBed.createComponent(MergeProposalComponent)
    fixture.componentRef.setInput('proposalId', PROPOSAL.id)
    fixture.componentRef.setInput('from', from)
    view = fixture.componentInstance as unknown as MergeProposalView
    decision = fixture.componentRef.injector.get(MergeDecisionService)
    forms = fixture.componentRef.injector.get(FormsService)
    TestBed.tick()
  }

  async function answer(
    url: string,
    body: object | null,
    status = 200
  ): Promise<void> {
    flushResponse(http.expectOne(url), body, status)
    await settle()
    TestBed.tick()
  }

  async function open(from?: string): Promise<void> {
    create(from)
    await answer(OPEN_URL, [PROPOSAL])
    await answer('/api/ideas', [KETTLE, TEAPOT, SHOP])
  }

  async function openClosed(
    proposal: Partial<MergeProposal>,
    ideas: Idea[]
  ): Promise<void> {
    create()
    await answer(OPEN_URL, [])
    await answer('/api/proposals', [{...PROPOSAL, ...proposal}])
    await answer('/api/ideas', ideas)
  }

  /** Up to the confirmation, or to what stops the approval before it. */
  async function press(
    ideas: Idea[] = [KETTLE, TEAPOT, SHOP],
    proposals: Proposal[] = [PROPOSAL]
  ): Promise<{approving: Promise<void>}> {
    const approving = decision.approve()
    await answer('/api/ideas', ideas)
    await answer(OPEN_URL, proposals)
    return {approving}
  }

  async function confirm(): Promise<{approving: Promise<void>}> {
    const pressed = await press()
    await answer(OPEN_URL, [PROPOSAL])
    TestBed.inject(Dialog).openDialogs[0]?.close(true)
    await settle()
    return pressed
  }

  async function edit(title: string): Promise<void> {
    decision.startEditing()
    decision.form.title().value.set(title)
    TestBed.tick()
    await settle()
  }

  it('shows the proposed texts with the Ideas', async () => {
    await open()

    expect(view.state()).toBe('loaded')
    expect(decision.originals()).toEqual([KETTLE, TEAPOT])
    expect(decision.form().value()).toEqual({
      title: 'Tea set',
      coreStatement: 'Tea things'
    })
    expect(decision.editing()).toBe(false)
  })

  it('approves the Proposal as it is and opens the new Idea in its place', async () => {
    await open()
    const {approving} = await confirm()

    expect(decision.merging()).toBe(true)
    const request = http.expectOne(APPROVE_URL)
    expect(request.request.body).toEqual({})
    flushResponse(request, {...PROPOSAL, state: 'approved'})
    await settle()
    await answer('/api/ideas', MERGED)

    await approving
    expect(navigate).toHaveBeenCalledWith(['/ideas', TEA_SET.id], {
      replaceUrl: true
    })
    expect(messages.message()?.text).toBe('2 Ideas merged into “Tea set”')
  })

  it('merges nothing without the confirmation', async () => {
    await open()
    const {approving} = await press()
    await answer(OPEN_URL, [PROPOSAL])
    TestBed.inject(Dialog).openDialogs[0]?.close(false)

    await approving
    expect(http.match(APPROVE_URL)).toEqual([])
    expect(decision.deciding()).toBe(false)
  })

  it('sends only the text that was edited, and forgets the draft then', async () => {
    await open()
    await edit(' Tea things for all ')
    expect(edits.read(PROPOSAL.id)?.title).toBe(' Tea things for all ')
    const {approving} = await confirm()

    const request = http.expectOne(APPROVE_URL)
    expect(request.request.body).toEqual({title: 'Tea things for all'})
    flushResponse(request, {...PROPOSAL, state: 'approved'})
    await settle()
    await answer('/api/ideas', [])

    await approving
    expect(edits.read(PROPOSAL.id)).toBeNull()
    // The new Idea could not be found, so the list has to do.
    expect(navigate).toHaveBeenCalledWith(['/ideas'], {replaceUrl: true})
  })

  it('goes on with an edit that was left', async () => {
    edits.keep(PROPOSAL, {title: 'Mine', coreStatement: 'Tea things'})

    await open()

    expect(decision.editing()).toBe(true)
    expect(decision.form.title().value()).toBe('Mine')
  })

  it('brings back the proposed text on Cancel, and the edited one on Undo', async () => {
    await open()
    await edit('Mine')

    decision.cancelEditing()
    TestBed.tick()
    expect(decision.editing()).toBe(false)
    expect(decision.form.title().value()).toBe('Tea set')
    expect(edits.read(PROPOSAL.id)).toBeNull()

    await messages.undo()
    expect(decision.editing()).toBe(true)
    expect(decision.form.title().value()).toBe('Mine')
  })

  it('offers no Undo when nothing was edited', async () => {
    await open()
    decision.startEditing()

    decision.cancelEditing()

    expect(messages.message()).toBeNull()
  })

  it('names a change since the Ideas were shown, and asks only at the next press', async () => {
    await open()
    const changed: Idea = {
      ...TEAPOT,
      version: 6,
      questions: [
        {id: 'question-1', text: 'Who pours?', blocking: false, answer: null}
      ],
      contributions: [
        buildContribution({
          kind: 'question-added',
          body: 'Who pours?',
          agentName: 'Claude'
        })
      ]
    }

    const {approving} = await press([KETTLE, changed, SHOP])

    await approving
    expect(decision.refusal()).toEqual({
      kind: 'changed',
      changed: [
        {title: 'Teapot', onlyChange: 'Claude asked a Question', changes: []}
      ],
      goesAlong: true
    })
    expect(decision.originals()).toEqual([KETTLE, changed])
    expect(TestBed.inject(Dialog).openDialogs).toEqual([])

    const again = await press([KETTLE, changed, SHOP])
    expect(decision.refusal()).toBeNull()
    await answer(OPEN_URL, [])
    expect(TestBed.inject(Dialog).openDialogs).toHaveLength(1)
    TestBed.inject(Dialog).openDialogs[0]?.close(false)
    await again.approving
  })

  it('says of a change the new Spark does not get that only the numbers are new', async () => {
    await open()
    const note = buildContribution({
      kind: 'note',
      body: 'Try porcelain',
      agentName: 'Claude'
    })

    const {approving} = await press([
      KETTLE,
      {...TEAPOT, version: 6, contributions: [note]}
    ])

    await approving
    expect(decision.refusal()).toMatchObject({
      kind: 'changed',
      goesAlong: false
    })
  })

  it('opens the texts when another Idea took the Title meanwhile', async () => {
    await open()

    const {approving} = await press([KETTLE, TEAPOT, TEA_SET])

    await approving
    expect(decision.editing()).toBe(true)
    expect(decision.form.title().errors()).toMatchObject([
      {message: 'Another Idea already has this Title.'}
    ])
    expect(TestBed.inject(Dialog).openDialogs).toEqual([])
  })

  it('shows a Title that is refused as taken on the Title field', async () => {
    await open()
    const {approving} = await confirm()

    await answer(
      APPROVE_URL,
      {
        type: IDEA_TITLE_TAKEN_TYPE,
        title: 'Taken',
        status: 409,
        ideaId: TEAPOT.id
      },
      409
    )

    await approving
    expect(decision.editing()).toBe(true)
    expect(decision.form.title().errors()).toMatchObject([
      {message: 'One of the merged Ideas keeps this Title. Choose another one.'}
    ])
    expect(view.state()).toBe('loaded')
  })

  it('keeps everything when the Ideas can not be read again', async () => {
    await open()
    await edit('Mine')
    const approving = decision.approve()
    http.expectOne('/api/ideas').error(new ProgressEvent('error'))
    await answer(OPEN_URL, [PROPOSAL])

    await approving
    expect(decision.refusal()).toEqual({kind: 'failed'})
    expect(decision.form.title().value()).toBe('Mine')
  })

  it.each([
    {proposals: [PROPOSAL], refusal: {kind: 'failed'}},
    {proposals: null, refusal: {kind: 'failed'}}
  ])(
    'says that nothing was saved without an answer',
    async ({proposals, refusal}) => {
      await open()
      const {approving} = await confirm()
      http.expectOne(APPROVE_URL).error(new ProgressEvent('error'))
      await settle()
      await answer('/api/proposals', proposals, proposals === null ? 500 : 200)

      await approving
      expect(decision.refusal()).toEqual(refusal)
      expect(decision.merging()).toBe(false)
    }
  )

  it('opens the new Idea when only the answer got closed', async () => {
    await open()
    const {approving} = await confirm()
    http.expectOne(APPROVE_URL).error(new ProgressEvent('error'))
    await settle()
    await answer('/api/proposals', [{...PROPOSAL, state: 'approved'}])
    await answer('/api/ideas', MERGED)

    await approving
    expect(navigate).toHaveBeenCalledWith(['/ideas', TEA_SET.id], {
      replaceUrl: true
    })
  })

  it('says what became of the Merge to someone who went on meanwhile', async () => {
    await open()
    const {approving} = await confirm()
    fixture.destroy()
    flushResponse(http.expectOne(APPROVE_URL), {...PROPOSAL, state: 'approved'})
    await settle()
    flushResponse(http.expectOne('/api/ideas'), MERGED)

    await approving
    expect(navigate).not.toHaveBeenCalled()
    expect(messages.message()?.text).toBe('2 Ideas merged into “Tea set”')
    messages.message()?.actions?.[0]?.run()
    expect(navigate).toHaveBeenCalledWith(['/ideas', TEA_SET.id])
  })

  it('shows why when the Proposal was overtaken before the press', async () => {
    await open()
    await edit('Mine')

    const {approving} = await press([KETTLE, SHOP], [])
    await answer(OPEN_URL, [])
    await answer('/api/proposals', [{...PROPOSAL, state: 'stale'}])
    await answer('/api/ideas', [KETTLE, SHOP])

    await approving
    expect(view.state()).toBe('closed')
    expect(view.closed()).toMatchObject({
      reason: '“Teapot” was deleted.',
      writtenTexts: {title: 'Mine', coreStatement: 'Tea things'},
      mergeableIdeas: [KETTLE]
    })
  })

  it('shows why when the approval itself is refused', async () => {
    await open()
    const {approving} = await confirm()
    await answer(APPROVE_URL, {type: 'about:blank', status: 409}, 409)
    await approving
    await answer(OPEN_URL, [])
    await answer('/api/proposals', [
      {...PROPOSAL, state: 'rejected', decidingAccountName: 'Grace Hopper'}
    ])
    await answer('/api/ideas', [KETTLE, TEAPOT])

    expect(view.closed()).toMatchObject({
      writtenTexts: null,
      mergeableIdeas: []
    })
  })

  it('goes on with a stale Proposal in a Merge by hand, with what was written', async () => {
    edits.keep(PROPOSAL, {title: 'Mine', coreStatement: 'Tea things'})
    await openClosed({state: 'stale'}, [
      KETTLE,
      {...TEAPOT, stage: 'graduated'},
      SHOP
    ])
    const closed = view.closed()
    if (closed === null) throw new Error('The Proposal is not shown as closed')

    await view.mergeByHand(closed.proposal, closed.mergeableIdeas)

    expect(
      TestBed.inject(MergeDraftsService).read(buildProposalMergeId(PROPOSAL.id))
    ).toEqual({
      ideas: [{id: KETTLE.id, title: 'Kettle'}],
      title: 'Mine',
      coreStatement: 'Tea things',
      ideaType: PROPOSAL.ideaType
    })
    expect(navigate).toHaveBeenCalledWith(
      ['/ideas/merge-proposals', PROPOSAL.id, 'by-hand'],
      {queryParams: {from: undefined}}
    )
    expect(messages.message()).toBeNull()
  })

  it('takes later edits along into a Merge by hand and offers the replaced text back', async () => {
    await open('proposals')
    const byHand = TestBed.inject(MergeDraftsService)
    const mergeId = buildProposalMergeId(PROPOSAL.id)
    await view.mergeByHand(PROPOSAL, decision.originals())
    expect(byHand.read(mergeId)?.title).toBe('Tea set')
    await edit('Mine')

    await view.mergeByHand(PROPOSAL, decision.originals())

    expect(byHand.read(mergeId)?.title).toBe('Mine')
    expect(navigate).toHaveBeenLastCalledWith(
      ['/ideas/merge-proposals', PROPOSAL.id, 'by-hand'],
      {queryParams: {from: 'proposals'}}
    )
    await messages.undo()
    expect(byHand.read(mergeId)?.title).toBe('Tea set')
  })

  it('rejects with a reason and goes back to where the person came from', async () => {
    await open('proposals')
    const rejecting = decision.reject('One boils water')
    const request = http.expectOne(REJECT_URL)
    expect(request.request.body).toEqual({rejectionReason: 'One boils water'})
    flushResponse(request, {...PROPOSAL, state: 'rejected'})

    expect(await rejecting).toBe(true)
    await settle()
    expect(navigate).toHaveBeenCalledWith(['/proposals'], {replaceUrl: true})
    expect(messages.message()?.text).toBe('Merge into “Tea set” rejected')
  })

  it('counts a rejection as saved when only its answer got closed', async () => {
    await open()
    const rejecting = decision.reject('')
    http.expectOne(REJECT_URL).error(new ProgressEvent('error'))
    await settle()
    await answer('/api/proposals', [{...PROPOSAL, state: 'rejected'}])

    expect(await rejecting).toBe(true)
  })

  it('keeps the form for the reason when the rejection was not saved', async () => {
    await open()
    const rejecting = decision.reject('One boils water')
    http.expectOne(REJECT_URL).error(new ProgressEvent('error'))
    await settle()
    await answer('/api/proposals', [PROPOSAL])

    expect(await rejecting).toBe(false)
    expect(forms.refusal()).toEqual({
      kind: 'failed',
      formKey: decision.rejectKey(),
      retry: null
    })
    expect(decision.deciding()).toBe(false)
  })

  it('shows why a Proposal can not be rejected any more, with the reason that was written', async () => {
    await open()
    sessionStorage.setItem(
      `alexandria-draft:${decision.rejectKey()}`,
      'One boils water'
    )
    const rejecting = decision.reject('One boils water')
    await answer(REJECT_URL, {type: 'about:blank', status: 409}, 409)
    await answer('/api/proposals', [{...PROPOSAL, state: 'rejected'}])
    expect(await rejecting).toBe(false)
    await answer(OPEN_URL, [])
    await answer('/api/proposals', [{...PROPOSAL, state: 'rejected'}])
    await answer('/api/ideas', [KETTLE, TEAPOT])

    expect(view.closed()).toMatchObject({writtenRejection: 'One boils water'})
  })

  it.each([
    {read: 'Ideas', ideasStatus: 500, state: 'not-loaded'},
    {read: 'Proposals', ideasStatus: 200, state: 'proposals-not-loaded'}
  ])(
    'tells apart that the $read could not be read, and loads again',
    async ({ideasStatus, state}) => {
      create()
      await answer(OPEN_URL, null, 500)
      await answer('/api/ideas', [KETTLE, TEAPOT], ideasStatus)
      expect(view.state()).toBe(state)

      const loading = view.loadAgain()
      await answer(OPEN_URL, [PROPOSAL])
      await answer('/api/ideas', [KETTLE, TEAPOT])
      await loading
      expect(view.state()).toBe('loaded')
    }
  )

  it.each([
    {proposals: []},
    {proposals: [buildProposal({id: PROPOSAL.id, state: 'stale'})]}
  ])('says that there is no such Merge', async ({proposals}) => {
    create()
    await answer(OPEN_URL, [])
    await answer('/api/proposals', proposals)
    await answer('/api/ideas', [KETTLE])

    expect(view.state()).toBe('gone')
  })
  it('starts one decision at a time', async () => {
    await open()
    decision.startEditing()
    const approving = decision.approve()

    await decision.approve()
    expect(await decision.reject('')).toBe(false)
    decision.cancelEditing()
    expect(decision.editing()).toBe(true)

    expect(http.match(REJECT_URL)).toEqual([])
    await answer('/api/ideas', [KETTLE, TEAPOT])
    await answer(OPEN_URL, [PROPOSAL])
    await answer(OPEN_URL, [])
    TestBed.inject(Dialog).openDialogs[0]?.close(false)
    await approving
  })

  it('says that several changes are in the numbers, not that one goes along', async () => {
    await open()
    const question = {text: 'Who?', blocking: false, answer: null}
    const change = buildContribution({
      kind: 'question-added',
      body: 'Who?',
      agentName: 'Claude'
    })

    const {approving} = await press([
      {
        ...KETTLE,
        version: 4,
        questions: [{...question, id: 'one'}],
        contributions: [change]
      },
      {
        ...TEAPOT,
        version: 6,
        questions: [{...question, id: 'two'}],
        contributions: [change]
      }
    ])

    await approving
    expect(decision.refusal()).toMatchObject({goesAlong: false})

    const again = await press([
      {
        ...KETTLE,
        version: 6,
        questions: [
          {...question, id: 'one'},
          {...question, id: 'three'}
        ],
        contributions: [change, change, change]
      },
      {
        ...TEAPOT,
        version: 6,
        questions: [{...question, id: 'two'}],
        contributions: [change]
      }
    ])
    await again.approving
    expect(decision.refusal()).toMatchObject({goesAlong: false})
  })

  it('says that a merged Idea keeps its Title when it is typed for the new Spark', async () => {
    await open()

    await edit('kettle')

    expect(decision.form.title().errors()).toMatchObject([
      {message: 'One of the merged Ideas keeps this Title. Choose another one.'}
    ])
  })

  it('brings a discarded edit back also for someone who went on', async () => {
    await open()
    await edit('Mine')
    decision.cancelEditing()
    TestBed.tick()
    fixture.destroy()

    await messages.undo()

    expect(edits.read(PROPOSAL.id)?.title).toBe('Mine')
  })

  it.each([
    {
      decide: 'the rejection',
      start: () => decision.reject('One boils water'),
      url: REJECT_URL,
      key: 'proposal-1:reject'
    },
    {
      decide: 'the approval',
      start: () => decision.approve(),
      url: '/api/ideas',
      key: 'proposal-1:edit'
    }
  ])(
    'remembers the Proposal when the session ended before $decide was saved',
    async ({start, url, key}) => {
      await open()
      const deciding = start()
      flushResponse(http.expectOne(url), null, 401)
      http.match(OPEN_URL).forEach((request) => {
        flushResponse(request, null, 401)
      })
      await settle()

      expect(sessionStorage.getItem('alexandria-interrupted-form')).toBe(key)
      fixture.destroy()
      http.match('/api/proposals').forEach((request) => {
        flushResponse(request, null, 401)
      })
      await deciding
    }
  )

  it('opens the form for the reason again after logging in', async () => {
    sessionStorage.setItem('alexandria-interrupted-form', 'proposal-1:reject')

    await open()

    expect(forms.isOpen(decision.rejectKey())).toBe(true)
  })

  it('says to someone who went on that a Merge was not approved, and nothing of a rejection', async () => {
    await open()
    const {approving} = await confirm()
    fixture.destroy()
    http.expectOne(APPROVE_URL).error(new ProgressEvent('error'))
    await settle()
    flushResponse(http.expectOne('/api/proposals'), [PROPOSAL])
    await approving
    expect(messages.message()?.text).toBe(
      'The Ideas were not merged. The Proposal and what you wrote are kept.'
    )
  })

  it('merges nothing for someone who left while the confirmation was open', async () => {
    await open()
    const {approving} = await press()
    await answer(OPEN_URL, [PROPOSAL])
    fixture.destroy()

    TestBed.inject(Dialog).openDialogs[0]?.close(true)

    await approving
    expect(http.match(APPROVE_URL)).toEqual([])
  })

  it('no longer shows the Proposal when it can not be loaded again', async () => {
    await open()

    const loading = view.loadAgain()
    await answer(OPEN_URL, null, 500)
    await answer('/api/ideas', [KETTLE, TEAPOT])
    await loading

    expect(view.state()).toBe('proposals-not-loaded')
    expect(decision.proposal()).toBeNull()
  })

  describe('with another Proposal shown next', () => {
    const OTHER = buildMergeProposal({
      ...PROPOSAL,
      id: 'proposal-2',
      title: 'Tray'
    })

    async function goToOther(): Promise<void> {
      fixture.componentRef.setInput('proposalId', OTHER.id)
      TestBed.tick()
      await answer(OPEN_URL, [PROPOSAL, OTHER])
      await answer('/api/ideas', [KETTLE, TEAPOT, SHOP])
    }

    it('can decide it while the first one is still being answered', async () => {
      await open()
      const {approving} = await confirm()

      await goToOther()

      expect(decision.deciding()).toBe(false)
      expect(decision.merging()).toBe(false)
      const {approving: approvingOther} = await press(
        [KETTLE, TEAPOT, SHOP],
        [PROPOSAL, OTHER]
      )
      flushResponse(http.expectOne(APPROVE_URL), {
        ...PROPOSAL,
        state: 'approved'
      })
      await settle()
      expect(decision.deciding()).toBe(true)
      await answer('/api/ideas', MERGED)
      await approving
      expect(navigate).not.toHaveBeenCalled()
      expect(decision.proposal()?.id).toBe(OTHER.id)

      await answer(OPEN_URL, [OTHER])
      TestBed.inject(Dialog).openDialogs[0]?.close(false)
      await approvingOther
    })

    it('stays with it when the rejection of the first one fails late', async () => {
      await open()
      const rejecting = decision.reject('')
      await goToOther()

      flushResponse(http.expectOne(REJECT_URL), {}, 409)
      await settle()
      flushResponse(http.expectOne('/api/proposals'), [
        {...PROPOSAL, state: 'stale'}
      ])

      expect(await rejecting).toBe(false)
      await settle()
      expect(view.state()).toBe('loaded')
      expect(decision.proposal()?.id).toBe(OTHER.id)
      expect(http.match(OPEN_URL)).toEqual([])
    })

    it('leaves the refusal of the first one behind and ignores its late load', async () => {
      await open()
      const {approving} = await press([KETTLE, TEAPOT, TEA_SET], [PROPOSAL])
      await approving
      const loading = view.loadAgain()
      const lateIdeas = http.expectOne('/api/ideas')
      const lateProposals = http.expectOne(OPEN_URL)

      await goToOther()
      flushResponse(lateProposals, [PROPOSAL])
      flushResponse(lateIdeas, [KETTLE, TEAPOT])
      await loading

      expect(decision.refusal()).toBeNull()
      expect(decision.proposal()?.id).toBe(OTHER.id)
      expect(decision.form.title().value()).toBe('Tray')
    })
  })
})
