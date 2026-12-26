import {Dialog} from '@angular/cdk/dialog'
import {provideHttpClient} from '@angular/common/http'
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing'
import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import {type FieldTree, submit} from '@angular/forms/signals'
import {provideRouter, Router} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {IDEA_TITLE_TAKEN_TYPE} from '@alexandria/common/idea-title-taken-type'
import type {MergeIdeasDraft} from '@alexandria/common/merge-ideas-draft-schema'
import {beforeEach, describe, expect, it, vi} from 'vitest'
import {IdeasService} from '../../../shared/services/ideas.service'
import {MessageService} from '../../../shared/services/message.service'
import {SessionService} from '../../../shared/services/session.service'
import {buildContribution} from '../../../shared/testing/build-contribution'
import {buildIdea} from '../../../shared/testing/build-idea'
import {buildMergeProposal} from '../../../shared/testing/build-merge-proposal'
import {flushResponse} from '../../../shared/testing/flush-response'
import {settle} from '../../../shared/testing/settle'
import type {MergeRefusal} from '../../models/merge-refusal'
import type {DescribedChanges} from '../../models/described-changes'
import {buildProposalMergeId} from '../../services/build-proposal-merge-id'
import {MergeDraftsService} from '../../services/merge-drafts.service'
import {MergeIdeasComponent} from './merge-ideas.component'

const KETTLE = buildIdea({id: 'kettle', title: 'Kettle', version: 3})
const TEAPOT = buildIdea({
  id: 'teapot',
  title: 'Teapot',
  stage: 'shelved',
  shelvedFrom: 'explored',
  version: 5
})
const SHOP = buildIdea({id: 'shop', title: 'Tea shop', ideaType: 'business'})
const NEW_IDEA = buildIdea({id: 'tea-set', title: 'Tea set'})
const TEA_SET = {
  title: ' Tea set ',
  coreStatement: ' Tea things that stay warm '
}

interface MergeIdeas {
  form: FieldTree<MergeIdeasDraft>
  state: Signal<string>
  startedFromOpenProposal: Signal<boolean>
  originals: Signal<Idea[]>
  leftOutNotice: Signal<string | null>
  changes: Signal<DescribedChanges>
  refusal: Signal<MergeRefusal | null>
  add: (idea: Idea) => void
  leaveOut: (idea: Idea) => void
  useCoreStatement: (idea: Idea) => void
  cancel: () => Promise<void>
  load: () => Promise<void>
  loadNewVersion: () => Promise<void>
}

describe('MergeIdeasComponent', () => {
  let fixture: ComponentFixture<MergeIdeasComponent>
  let merge: MergeIdeas
  let http: HttpTestingController
  let messages: MessageService
  let drafts: MergeDraftsService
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
    drafts = TestBed.inject(MergeDraftsService)
  })

  async function openMerge(ideas = [KETTLE, TEAPOT, SHOP]): Promise<void> {
    fixture = TestBed.createComponent(MergeIdeasComponent)
    fixture.componentRef.setInput('ideaId', KETTLE.id)
    merge = fixture.componentInstance as unknown as MergeIdeas
    TestBed.tick()
    await answerIdeas(ideas)
  }

  function openMergeFromProposal(): void {
    fixture = TestBed.createComponent(MergeIdeasComponent)
    fixture.componentRef.setInput('proposalId', 'proposal-1')
    fixture.componentRef.setInput('from', 'proposals')
    merge = fixture.componentInstance as unknown as MergeIdeas
    TestBed.tick()
  }

  async function answerIdeas(ideas: Idea[]): Promise<void> {
    flushResponse(http.expectOne('/api/ideas'), ideas)
    await settle()
    TestBed.tick()
  }

  async function fillIn(): Promise<void> {
    merge.add(TEAPOT)
    merge.form.title().value.set(TEA_SET.title)
    merge.form.coreStatement().value.set(TEA_SET.coreStatement)
    TestBed.tick()
    await settle()
  }

  // Up to the confirmation, which names the Proposals that turn stale.
  async function startMerging(): Promise<{submitting: Promise<boolean>}> {
    const submitting = submit(merge.form)
    flushResponse(http.expectOne('/api/proposals?state=open'), [])
    await settle()
    return {submitting}
  }

  async function confirmMerge(): Promise<{submitting: Promise<boolean>}> {
    const started = await startMerging()
    TestBed.inject(Dialog).openDialogs[0]?.close(true)
    await settle()
    return started
  }

  function refuseMerge(type = 'about:blank', ideaId = SHOP.id): void {
    http
      .expectOne('/api/merges')
      .flush(
        {type, title: 'Refused', status: 409, ideaId},
        {status: 409, statusText: 'Conflict'}
      )
  }

  it('starts with the Idea it was opened from and an empty Title and Core Statement', async () => {
    await openMerge()

    expect(merge.originals()).toEqual([KETTLE])
    expect(merge.form.title().value()).toBe('')
    expect(merge.form.coreStatement().value()).toBe('')
  })

  it('fills in the Idea Type while all Ideas share one', async () => {
    await openMerge()
    merge.add(TEAPOT)
    TestBed.tick()
    expect(merge.form.ideaType().value()).toBe('software')

    merge.add(SHOP)
    TestBed.tick()
    expect(merge.form.ideaType().value()).toBeNull()

    merge.leaveOut(SHOP)
    TestBed.tick()
    expect(merge.form.ideaType().value()).toBe('software')
  })

  it('keeps the Idea Type that was chosen, whatever the Ideas have', async () => {
    await openMerge()
    merge.form.ideaType().value.set('creative-work')
    merge.form.ideaType().markAsDirty()

    merge.add(TEAPOT)
    TestBed.tick()

    expect(merge.form.ideaType().value()).toBe('creative-work')
  })

  it('takes over a Core Statement and brings a replaced text back on Undo', async () => {
    await openMerge()
    merge.form.coreStatement().value.set('My own words')

    merge.useCoreStatement(KETTLE)

    expect(merge.form.coreStatement().value()).toBe(KETTLE.coreStatement)
    await messages.undo()
    expect(merge.form.coreStatement().value()).toBe('My own words')
  })

  it('offers no Undo when no text was replaced', async () => {
    await openMerge()

    merge.useCoreStatement(KETTLE)

    expect(messages.message()).toEqual({
      text: 'Core Statement of “Kettle” taken over'
    })
  })

  it('offers no Undo when the same text is taken over again', async () => {
    await openMerge()
    merge.useCoreStatement(KETTLE)

    merge.useCoreStatement(KETTLE)

    expect(messages.message()?.undo).toBeUndefined()
  })

  it('refuses the Title of a merged Idea and of another one', async () => {
    await openMerge()
    merge.form.title().value.set('kettle')
    expect(merge.form.title().errors()).toMatchObject([
      {message: 'One of the merged Ideas keeps this Title. Choose another one.'}
    ])

    merge.form.title().value.set('Tea shop')
    expect(merge.form.title().errors()).toMatchObject([
      {message: 'Another Idea already has this Title.'}
    ])
  })

  it('merges nothing when the person does not confirm', async () => {
    await openMerge()
    await fillIn()

    const {submitting} = await startMerging()
    TestBed.inject(Dialog).openDialogs[0]?.close(false)

    await submitting
    expect(http.match('/api/merges')).toEqual([])
  })

  it('sends every Idea with its version and opens the new Idea in place of the Merge', async () => {
    await openMerge()
    await fillIn()

    const {submitting} = await confirmMerge()
    const request = http.expectOne('/api/merges')

    expect(request.request.body).toEqual({
      originals: [
        {ideaId: KETTLE.id, version: 3},
        {ideaId: TEAPOT.id, version: 5}
      ],
      title: 'Tea set',
      coreStatement: 'Tea things that stay warm',
      ideaType: 'software'
    })
    flushResponse(request, NEW_IDEA)
    await submitting
    expect(navigate).toHaveBeenCalledWith(['/ideas', NEW_IDEA.id], {
      replaceUrl: true
    })
    expect(messages.message()?.text).toBe('2 Ideas merged into “Tea set”')
    expect(drafts.read(KETTLE.id)).toBeNull()
  })

  it('says what became of the Merge to someone who went on meanwhile', async () => {
    await openMerge()
    await fillIn()
    const {submitting} = await confirmMerge()

    fixture.destroy()
    flushResponse(http.expectOne('/api/merges'), NEW_IDEA)

    await submitting
    expect(navigate).not.toHaveBeenCalled()
    expect(messages.message()?.text).toBe('2 Ideas merged into “Tea set”')
    expect(drafts.read(KETTLE.id)).toBeNull()
  })

  it('leaves another Merge alone that is shown when the answer comes', async () => {
    drafts.keep(SHOP.id, {
      ideas: [{id: SHOP.id, title: SHOP.title}],
      title: 'Another Merge',
      coreStatement: '',
      ideaType: null
    })
    await openMerge()
    await fillIn()
    const {submitting} = await confirmMerge()

    fixture.componentRef.setInput('ideaId', SHOP.id)
    TestBed.tick()
    await answerIdeas([KETTLE, TEAPOT, SHOP])
    flushResponse(http.expectOne('/api/merges'), NEW_IDEA)

    await submitting
    expect(navigate).not.toHaveBeenCalled()
    expect(drafts.read(KETTLE.id)).toBeNull()
    expect(drafts.read(SHOP.id)?.title).toBe('Another Merge')
    expect(merge.form.title().value()).toBe('Another Merge')
    expect(messages.message()?.text).toBe('2 Ideas merged into “Tea set”')
  })

  it('shows a Title that was taken meanwhile on the Title field', async () => {
    await openMerge()
    await fillIn()
    const {submitting} = await confirmMerge()

    refuseMerge(IDEA_TITLE_TAKEN_TYPE)

    await submitting
    expect(merge.form.title().errors()).toMatchObject([{kind: 'taken'}])
    expect(merge.refusal()).toBeNull()
  })

  it('says which merged Idea keeps a Title that it got meanwhile', async () => {
    await openMerge()
    await fillIn()
    const {submitting} = await confirmMerge()

    refuseMerge(IDEA_TITLE_TAKEN_TYPE, TEAPOT.id)

    await submitting
    expect(merge.form.title().errors()).toMatchObject([
      {message: 'One of the merged Ideas keeps this Title. Choose another one.'}
    ])
  })

  it('sends the versions that are shown, also after the list was read again', async () => {
    await openMerge()
    await fillIn()
    const changed: Idea = {...TEAPOT, coreStatement: 'Another', version: 6}
    const loading = TestBed.inject(IdeasService).load()
    await answerIdeas([KETTLE, changed, SHOP])
    await loading

    expect(merge.originals()).toEqual([KETTLE, TEAPOT])
    const {submitting} = await confirmMerge()
    const request = http.expectOne('/api/merges')
    expect(request.request.body).toMatchObject({
      originals: [{version: KETTLE.version}, {version: TEAPOT.version}]
    })
    flushResponse(request, NEW_IDEA)
    await submitting
  })

  it('asks for no confirmation once the session has ended or the view was left', async () => {
    await openMerge()
    await fillIn()
    const session = TestBed.inject(SessionService)
    const loggingIn = session.load()
    flushResponse(http.expectOne('/api/me'), {
      id: 'account-1',
      displayName: 'Ada Lovelace',
      avatarUrl: null
    })
    await loggingIn
    const submitting = submit(merge.form)
    session.end()
    flushResponse(http.expectOne('/api/proposals?state=open'), null, 401)
    await submitting
    expect(TestBed.inject(Dialog).openDialogs).toEqual([])

    localStorage.clear()
    const submittingAgain = submit(merge.form)
    fixture.destroy()
    flushResponse(http.expectOne('/api/proposals?state=open'), [])
    await submittingAgain
    expect(TestBed.inject(Dialog).openDialogs).toEqual([])
  })

  it('names what changed on the others when one Idea has left the Merge', async () => {
    await openMerge()
    merge.add(SHOP)
    await fillIn()
    merge.form.ideaType().value.set('business')
    merge.form.ideaType().markAsDirty()
    const note = buildContribution({
      kind: 'problem-linked',
      body: 'Cold tea',
      agentName: 'Claude'
    })
    const current = [
      {...KETTLE, version: 4, contributions: [note]},
      {...TEAPOT, version: 6, contributions: [note, note]},
      {...SHOP, stage: 'graduated' as const, version: 2}
    ]
    const {submitting} = await confirmMerge()

    refuseMerge()
    await settle()
    flushResponse(http.expectOne('/api/ideas'), current)
    await settle()
    await answerIdeas(current)
    await submitting

    expect(merge.refusal()).toMatchObject({leftOut: [SHOP.title]})
    expect(merge.changes().sentence).toBe('Kettle and Teapot changed')
    expect(merge.changes().listed).toEqual([
      '“Kettle”: Claude linked the Problem “Cold tea”',
      '“Teapot”: Claude: Linked the Problem: Cold tea',
      '“Teapot”: Claude: Linked the Problem: Cold tea'
    ])
    expect(merge.originals()).toEqual([KETTLE, TEAPOT])
  })

  it('names an Idea that changed meanwhile, keeps the text and merges its new version', async () => {
    await openMerge()
    await fillIn()
    const changed: Idea = {
      ...TEAPOT,
      version: 6,
      contributions: [
        buildContribution({
          kind: 'question-added',
          body: 'Who pours?',
          agentName: 'Claude'
        })
      ]
    }
    const {submitting} = await confirmMerge()

    refuseMerge()
    await settle()
    flushResponse(http.expectOne('/api/ideas'), [KETTLE, changed, SHOP])
    await submitting

    expect(merge.refusal()).toEqual({
      kind: 'overtaken',
      leftOut: [],
      changed: [
        {title: 'Teapot', onlyChange: 'Claude asked a Question', changes: []}
      ]
    })
    expect(merge.changes().sentence).toBe('Claude asked a Question on “Teapot”')
    expect(merge.changes().listed).toEqual([])
    expect(merge.originals()).toEqual([KETTLE, TEAPOT])
    expect(merge.form.title().value()).toBe(TEA_SET.title)

    const loading = merge.loadNewVersion()
    await answerIdeas([KETTLE, changed, SHOP])
    await loading
    expect(merge.refusal()).toBeNull()
    expect(merge.originals()).toEqual([KETTLE, changed])
  })

  it('leaves out and names an Idea that can no longer be merged, and keeps the text', async () => {
    await openMerge()
    await fillIn()
    const graduated: Idea = {...TEAPOT, stage: 'graduated', version: 6}
    const {submitting} = await confirmMerge()

    refuseMerge()
    await settle()
    flushResponse(http.expectOne('/api/ideas'), [KETTLE, graduated])
    await settle()
    await answerIdeas([KETTLE, graduated])
    await submitting

    expect(merge.refusal()).toEqual({
      kind: 'overtaken',
      leftOut: ['Teapot'],
      changed: []
    })
    expect(merge.leftOutNotice()).toBeNull()
    expect(merge.originals()).toEqual([KETTLE])
    expect(merge.form.title().value()).toBe(TEA_SET.title)
  })

  it('opens the new Idea when only the answer to the Merge got lost', async () => {
    await openMerge()
    await fillIn()
    const {submitting} = await confirmMerge()

    http.expectOne('/api/merges').error(new ProgressEvent('error'))
    await settle()
    flushResponse(http.expectOne('/api/ideas'), [
      {...KETTLE, mergedIntoTitle: 'Tea set', version: 4},
      {...TEAPOT, mergedIntoTitle: 'Tea set', version: 6},
      NEW_IDEA
    ])

    await submitting
    expect(navigate).toHaveBeenCalledWith(['/ideas', NEW_IDEA.id], {
      replaceUrl: true
    })
  })

  it('keeps everything when Alexandria can not be reached', async () => {
    await openMerge()
    await fillIn()
    const {submitting} = await confirmMerge()

    http.expectOne('/api/merges').error(new ProgressEvent('error'))
    await settle()
    http.expectOne('/api/ideas').error(new ProgressEvent('error'))

    await submitting
    expect(merge.refusal()).toEqual({kind: 'failed'})
    expect(drafts.read(KETTLE.id)).toMatchObject(TEA_SET)
  })

  it('brings an unfinished Merge back and names the Ideas that left it', async () => {
    drafts.keep(KETTLE.id, {
      ...TEA_SET,
      ideas: [
        {id: KETTLE.id, title: 'Kettle'},
        {id: TEAPOT.id, title: 'Teapot'},
        {id: 'cup', title: 'Heated cup'}
      ],
      ideaType: 'business'
    })

    await openMerge([KETTLE, {...TEAPOT, mergedIntoTitle: 'Tray'}, SHOP])

    expect(merge.originals()).toEqual([KETTLE])
    expect(merge.leftOutNotice()).toBe(
      'Teapot and Heated cup can no longer be merged and were left out.'
    )
    expect(merge.form().value()).toMatchObject({
      ...TEA_SET,
      ideaType: 'business'
    })
  })

  it.each([
    {proposals: [buildMergeProposal({id: 'proposal-1'})], open: true},
    {proposals: [], open: false}
  ])(
    'goes on with a Merge started from a Proposal, which is still open: $open',
    async ({proposals, open}) => {
      const mergeId = buildProposalMergeId('proposal-1')
      const draft: MergeIdeasDraft = {
        ideas: [KETTLE, TEAPOT].map(({id, title}) => ({id, title})),
        title: 'Tea set',
        coreStatement: 'Tea things',
        ideaType: 'business'
      }
      drafts.keep(mergeId, draft)
      openMergeFromProposal()
      flushResponse(http.expectOne('/api/proposals?state=open'), proposals)
      await answerIdeas([KETTLE, TEAPOT, SHOP])

      expect(merge.originals()).toEqual([KETTLE, TEAPOT])
      expect(merge.form().value()).toEqual(draft)
      expect(merge.startedFromOpenProposal()).toBe(open)

      await merge.cancel()
      expect(navigate).toHaveBeenLastCalledWith(['/proposals'])
      await messages.undo()
      expect(drafts.read(mergeId)).toEqual(draft)
      expect(navigate).toHaveBeenLastCalledWith(
        ['/ideas/merge-proposals', 'proposal-1', 'by-hand'],
        {queryParams: {from: 'proposals'}}
      )
    }
  )

  it('shows the texts again that an edit of the Proposal replaced', async () => {
    const mergeId = buildProposalMergeId('proposal-1')
    const draft: MergeIdeasDraft = {
      ideas: [KETTLE, TEAPOT].map(({id, title}) => ({id, title})),
      title: 'From the Proposal',
      coreStatement: 'Tea things',
      ideaType: 'business'
    }
    drafts.keep(mergeId, draft)
    openMergeFromProposal()
    flushResponse(http.expectOne('/api/proposals?state=open'), [])
    await answerIdeas([KETTLE, TEAPOT, SHOP])

    drafts.restore(mergeId, {...draft, title: 'By hand'})
    TestBed.tick()

    expect(merge.form.title().value()).toBe('By hand')
    expect(drafts.read(mergeId)?.title).toBe('By hand')
  })

  it('works without the Proposal it was started from, and is gone without a draft', async () => {
    openMergeFromProposal()
    flushResponse(http.expectOne('/api/proposals?state=open'), null, 500)
    await answerIdeas([KETTLE, TEAPOT, SHOP])

    expect(merge.startedFromOpenProposal()).toBe(false)
    expect(merge.state()).toBe('gone')
  })

  it('discards the draft on Cancel and brings it back on Undo', async () => {
    await openMerge()
    await fillIn()
    const kept = drafts.read(KETTLE.id)
    expect(kept).toMatchObject({...TEA_SET, ideaType: null})

    await merge.cancel()

    expect(navigate).toHaveBeenLastCalledWith(['/ideas', KETTLE.id])
    expect(drafts.read(KETTLE.id)).toBeNull()
    await messages.undo()
    expect(drafts.read(KETTLE.id)).toEqual(kept)
    expect(navigate).toHaveBeenLastCalledWith(
      ['/ideas', KETTLE.id, 'merge'],
      expect.anything()
    )
  })

  it('says nothing about a cancelled Merge that was only opened', async () => {
    await openMerge()

    await merge.cancel()

    expect(messages.message()).toBeNull()
  })

  it('says that a Merge is gone when its Idea is and nothing was kept', async () => {
    await openMerge([TEAPOT])

    expect(merge.state()).toBe('gone')
  })

  it('loads again after the Ideas could not be read', async () => {
    fixture = TestBed.createComponent(MergeIdeasComponent)
    fixture.componentRef.setInput('ideaId', KETTLE.id)
    merge = fixture.componentInstance as unknown as MergeIdeas
    TestBed.tick()
    flushResponse(http.expectOne('/api/ideas'), null, 500)
    await settle()
    expect(merge.state()).toBe('not-loaded')

    const loading = merge.load()
    await answerIdeas([KETTLE])
    await loading
    expect(merge.state()).toBe('loaded')
  })
})
