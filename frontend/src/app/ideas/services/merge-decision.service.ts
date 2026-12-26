import {
  afterNextRender,
  computed,
  DestroyRef,
  effect,
  inject,
  Injectable,
  Injector,
  signal
} from '@angular/core'
import {form} from '@angular/forms/signals'
import {Router} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import type {MergeProposal} from '@alexandria/common/merge-proposal-schema'
import {proposalStateSchema} from '@alexandria/common/proposal-state-schema'
import {Subject} from 'rxjs'
import {DraftService} from '../../shared/services/draft.service'
import {findOriginals} from '../../shared/services/find-originals'
import {FormsService} from '../../shared/services/forms.service'
import {IdeasService} from '../../shared/services/ideas.service'
import {MessageService} from '../../shared/services/message.service'
import {ProposalsService} from '../../shared/services/proposals.service'
import {SessionService} from '../../shared/services/session.service'
import type {MergeDecision} from '../models/merge-decision'
import type {MergeDecisionRefusal} from '../models/merge-decision-refusal'
import type {MergeTexts} from '../models/merge-texts'
import {validateMergeTexts} from '../validation/validate-merge-texts'
import {findMergeOf} from './find-merge-of'
import {findMergeTitleRefusal} from '../validation/find-merge-title-refusal'
import {IdeaChangesService} from './idea-changes.service'
import {listInheritance} from './list-inheritance'
import {MergeEditsService} from './merge-edits.service'
import {takeOverCoreStatement} from './take-over-core-statement'
import {explainTakenMergeTitle} from '../validation/explain-taken-merge-title'
import {buildMergedMessage} from './build-merged-message'

const {open, approved, rejected} = proposalStateSchema.enum

type ConfirmMerge = (
  originals: readonly Idea[],
  title: string
) => Promise<boolean>

/**
 * The decision on the one Merge Proposal shown: its texts, also while they are
 * edited, and what became of approving or rejecting it. What shows the Proposal
 * provides it together with a `FormsService` of its own.
 */
@Injectable()
export class MergeDecisionService {
  private readonly ideas = inject(IdeasService)
  private readonly proposals = inject(ProposalsService)
  private readonly edits = inject(MergeEditsService)
  private readonly ideaChanges = inject(IdeaChangesService)
  private readonly messages = inject(MessageService)
  private readonly session = inject(SessionService)
  private readonly drafts = inject(DraftService)
  private readonly forms = inject(FormsService)
  private readonly router = inject(Router)
  private readonly injector = inject(Injector)
  private readonly destroyRef = inject(DestroyRef)
  private readonly shownProposal = signal<MergeProposal | null>(null)
  readonly proposal = this.shownProposal.asReadonly()
  // The Ideas as the person sees them: approving sends no versions, so this
  // is what a change is noticed by.
  private readonly shownOriginals = signal<Idea[]>([])
  readonly originals = this.shownOriginals.asReadonly()
  private readonly knownIdeas = signal<readonly Idea[]>([])
  private readonly texts = signal<MergeTexts>({title: '', coreStatement: ''})
  // The Title the backend last refused as taken: it stays refused until it is
  // changed.
  private readonly refusedTitle = signal<{
    title: string
    message: string
  } | null>(null)
  private readonly writableEditing = signal(false)
  /** Whether the texts are open to be changed. */
  readonly editing = this.writableEditing.asReadonly()
  private readonly writableRefusal = signal<MergeDecisionRefusal | null>(null)
  readonly refusal = this.writableRefusal.asReadonly()
  private readonly writableMerging = signal(false)
  /** Whether the confirmed Merge is on its way. */
  readonly merging = this.writableMerging.asReadonly()
  private readonly approving = signal(false)
  private readonly rejecting = signal(false)
  readonly form = form(
    this.texts,
    (texts) => {
      validateMergeTexts(
        texts,
        (title) =>
          findMergeTitleRefusal(title, this.originals(), this.knownIdeas()) ??
          this.findRefusedTitle(title)
      )
    },
    {
      submission: {
        // The form would refuse to be sent again until this has ended, also
        // for the next Proposal, so it doesn't wait.
        action: () => {
          void this.approve()
          return Promise.resolve(undefined)
        },
        onInvalid: () => {
          this.showErrors()
        }
      }
    }
  )
  /** Whether a decision is being checked or on its way. */
  readonly deciding = computed(() => this.approving() || this.rejecting())
  readonly rejectKey = computed(() =>
    this.edits.buildRejectKey(this.proposal()?.id ?? '')
  )
  private readonly endings = new Subject<MergeDecision>()
  /** Emits once the Proposal shown can't be decided any more. */
  readonly ended = this.endings.asObservable()
  private confirm: ConfirmMerge = () => {
    throw new Error('Nothing asks before the Merge')
  }

  constructor() {
    effect(() => {
      const texts = this.texts()
      const proposal = this.proposal()
      if (proposal !== null) this.edits.keep(proposal, texts)
    })
  }

  /** Sets what asks before the Merge, which is final. */
  confirmWith(confirm: ConfirmMerge): void {
    this.confirm = confirm
  }

  /** Shows a Proposal with the Ideas as they were just read, and goes on with a decision that was left. */
  show(proposal: MergeProposal, ideas: readonly Idea[]): void {
    const kept = this.edits.read(proposal.id)
    this.shownProposal.set(proposal)
    this.showIdeas(ideas)
    this.form().reset(kept ?? pickTexts(proposal))
    this.writableEditing.set(kept !== null)
    this.refusedTitle.set(null)
    this.writableRefusal.set(null)
    this.writableMerging.set(false)
    this.approving.set(false)
    this.rejecting.set(false)
    this.forms.startOverFor(proposal.id)
    const interruptedForm = this.forms.takeInterruptedForm()
    if (interruptedForm === this.rejectKey()) this.forms.open(interruptedForm)
  }

  /** Nothing of the Proposal shown before may stay. */
  hide(): void {
    this.shownProposal.set(null)
  }

  startEditing(): void {
    if (this.deciding()) return
    this.writableEditing.set(true)
    afterNextRender(
      () => {
        this.form.title().focusBoundControl()
      },
      {injector: this.injector}
    )
  }

  /** Brings back the texts as they were proposed. */
  cancelEditing(): void {
    const proposal = this.proposal()
    if (proposal === null || this.deciding()) return
    const typed = this.texts()
    const discardsText = this.edits.read(proposal.id) !== null
    this.form().reset(pickTexts(proposal))
    this.writableEditing.set(false)
    this.writableRefusal.set(null)
    if (!discardsText) return
    this.messages.show({
      text: 'Text discarded',
      undo: {
        run: () => {
          this.edits.keep(proposal, typed)
          if (this.isShown(proposal.id)) {
            this.texts.set(typed)
            this.writableEditing.set(true)
          }
          return Promise.resolve(true)
        },
        undoneText: 'Your text is back'
      }
    })
  }

  /** For Ideas that were read again after the person's own change. */
  showCurrentIdeas(ideas: readonly Idea[]): void {
    if (!this.deciding()) this.showIdeas(ideas)
  }

  useCoreStatement(idea: Idea): void {
    takeOverCoreStatement(this.form.coreStatement, idea, this.messages)
  }

  async approve(): Promise<void> {
    if (this.deciding()) return
    this.form().markAsTouched()
    if (this.form().invalid()) this.showErrors()
    else await this.sendApproval()
  }

  readonly reject = async (rejectionReason: string): Promise<boolean> => {
    const proposal = this.proposal()
    if (proposal === null || this.deciding()) return false
    const formKey = this.rejectKey()
    this.forms.clearRefusal()
    this.rejecting.set(true)
    try {
      const outcome = await this.proposals
        .reject(proposal.id, rejectionReason === '' ? {} : {rejectionReason})
        .catch(() => null)
      if (outcome === null) this.rememberInterrupted(formKey)
      const state =
        outcome?.status === 'saved'
          ? rejected
          : (await this.readProposal(proposal.id))?.state
      if (state === rejected && outcome?.status !== 'conflict') {
        this.end(proposal, {
          kind: 'rejected',
          text: `Merge into “${proposal.title}” rejected`
        })
        return true
      }
      if (!this.isShown(proposal.id)) return false
      if (outcome === null && (state === undefined || state === open)) {
        this.forms.showRefusal({kind: 'failed', formKey, retry: null})
      } else this.endings.next({kind: 'overtaken'})
      return false
    } finally {
      if (this.isShown(proposal.id)) this.rejecting.set(false)
    }
  }

  private async sendApproval(): Promise<void> {
    const proposal = this.proposal()
    if (proposal === null) return
    this.writableRefusal.set(null)
    this.approving.set(true)
    try {
      if (!(await this.isUpToDate(proposal))) return
      const {title, coreStatement} = this.trimTexts()
      if (!(await this.confirm(this.originals(), title))) return
      if (!this.isShown(proposal.id)) return
      this.writableMerging.set(true)
      const outcome = await this.proposals
        .approve(proposal.id, {
          ...(title === proposal.title ? {} : {title}),
          ...(coreStatement === proposal.coreStatement ? {} : {coreStatement})
        })
        .catch(() => null)
      if (outcome === null) {
        this.rememberInterrupted(this.edits.buildEditKey(proposal.id))
      }
      if (outcome?.status === 'title-taken') {
        if (!this.isShown(proposal.id)) return
        this.refusedTitle.set({
          title,
          message: explainTakenMergeTitle(outcome.holderId, this.originals())
        })
        this.showErrors()
        return
      }
      if (outcome?.status === 'conflict') {
        this.reportNotApproved(proposal, 'overtaken')
        return
      }
      // Without an answer it may still have been merged.
      const state =
        outcome === null
          ? (await this.readProposal(proposal.id))?.state
          : approved
      if (state === approved) await this.showNewIdea(proposal, title)
      else {
        this.reportNotApproved(
          proposal,
          state === undefined || state === open ? 'failed' : 'overtaken'
        )
      }
    } finally {
      if (this.isShown(proposal.id)) {
        this.approving.set(false)
        this.writableMerging.set(false)
      }
    }
  }

  // Reads everything again, since the backend merges the Ideas as they are, and
  // stops at whatever the person has not seen yet.
  private async isUpToDate(proposal: MergeProposal): Promise<boolean> {
    const read = await Promise.all([
      this.ideas.list(),
      this.proposals.listOpen()
    ]).catch(() => null)
    if (read === null) {
      this.rememberInterrupted(this.edits.buildEditKey(proposal.id))
    }
    if (!this.isShown(proposal.id)) return false
    if (read === null) {
      this.writableRefusal.set({kind: 'failed'})
      return false
    }
    const [ideas, openProposals] = read
    if (openProposals.every(({id}) => id !== proposal.id)) {
      this.endings.next({kind: 'overtaken'})
      return false
    }
    const before = this.originals()
    const changed = this.ideaChanges.listChangedIdeas(before, ideas)
    this.showIdeas(ideas)
    if (changed.length > 0) {
      this.writableRefusal.set({
        kind: 'changed',
        changed,
        goesAlong:
          changed.length === 1 &&
          changed[0]?.onlyChange !== null &&
          countInherited(this.originals()) > countInherited(before)
      })
      return false
    }
    if (this.form().invalid()) {
      this.showErrors()
      return false
    }
    return true
  }

  // When the session ended, the login page is on its way: the person comes back
  // to this Proposal.
  private rememberInterrupted(formKey: string): void {
    if (this.session.account() === null) {
      this.drafts.keepInterruptedForm(formKey)
    }
  }

  private showIdeas(ideas: readonly Idea[]): void {
    const proposal = this.proposal()
    this.knownIdeas.set(ideas)
    this.shownOriginals.set(
      proposal === null ? [] : findOriginals(proposal, ideas)
    )
  }

  private async showNewIdea(
    proposal: MergeProposal,
    title: string
  ): Promise<void> {
    const originals = this.originals()
    const ideas = await this.ideas.list().catch(() => [])
    this.end(proposal, {
      kind: 'approved',
      newIdea: findMergeOf(originals, title, ideas),
      text: `${String(proposal.originals.length)} Ideas merged into “${title}”`
    })
  }

  private reportNotApproved(
    {id}: MergeProposal,
    reason: 'failed' | 'overtaken'
  ): void {
    if (!this.isShown(id)) {
      this.messages.show({
        text: 'The Ideas were not merged. The Proposal and what you wrote are kept.'
      })
    } else if (reason === 'failed') this.writableRefusal.set({kind: 'failed'})
    else this.endings.next({kind: 'overtaken'})
  }

  // Nothing written for a decided Proposal is needed any more.
  private end(
    {id}: MergeProposal,
    decision: Exclude<MergeDecision, {kind: 'overtaken'}>
  ): void {
    const isShown = this.isShown(id)
    if (isShown) this.shownProposal.set(null)
    this.edits.discardAll(id)
    if (isShown) {
      this.endings.next(decision)
      return
    }
    // Whoever went on meanwhile stays where they are.
    this.messages.show(
      buildMergedMessage(
        decision.text,
        decision.kind === 'approved' ? decision.newIdea : null,
        (ideaId) => {
          void this.router.navigate(['/ideas', ideaId])
        }
      )
    )
  }

  // Null when it can't be read, or is gone.
  private async readProposal(
    proposalId: string
  ): Promise<{state: MergeProposal['state']} | null> {
    const all = await this.proposals.list().catch(() => [])
    return all.find(({id}) => id === proposalId) ?? null
  }

  // The person may go on while something is answered, also to another Proposal.
  private isShown(proposalId: string): boolean {
    return !this.destroyRef.destroyed && this.shownProposal()?.id === proposalId
  }

  private findRefusedTitle(title: string): string | null {
    const refused = this.refusedTitle()
    return refused?.title === title.trim() ? refused.message : null
  }

  private trimTexts(): MergeTexts {
    const {title, coreStatement} = this.texts()
    return {title: title.trim(), coreStatement: coreStatement.trim()}
  }

  // Waits for the next rendering, which shows the fields.
  private showErrors(): void {
    this.writableEditing.set(true)
    afterNextRender(
      () => {
        const {title, coreStatement} = this.form
        ;[title(), coreStatement()]
          .find((field) => field.invalid())
          ?.focusBoundControl()
      },
      {injector: this.injector}
    )
  }
}

function pickTexts({title, coreStatement}: MergeProposal): MergeTexts {
  return {title, coreStatement}
}

function countInherited(originals: readonly Idea[]): number {
  const {problems, questions, assumptions} = listInheritance(originals)
  return problems.length + questions.length + assumptions.length
}
