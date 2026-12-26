import {DOCUMENT} from '@angular/common'
import {
  afterNextRender,
  inject,
  Injectable,
  Injector,
  signal
} from '@angular/core'
import {Subject} from 'rxjs'
import type {IdeaRow} from '../models/idea-row'
import type {ProposalForm} from '../../shared/models/proposal-form'
import type {SaveRefusal} from '../models/save-refusal'

// Names every row, so that a new one can't be left out.
const ROWS: Record<IdeaRow, true> = {
  'hand-off-brief': true,
  problems: true,
  scale: true,
  questions: true,
  assumptions: true,
  'first-step': true,
  notes: true,
  links: true
}

const PROPOSAL_KEY_PART = 'proposal'
// The buttons that have a key as well, since a failure is shown beside them: the
// one for the next stage, and the one that approves a Proposal as it is.
const BUTTON_KEY_PARTS = {nextStage: 'next-stage', approval: 'approval'}

function isRow(name: string | undefined): name is IdeaRow {
  return name !== undefined && Object.hasOwn(ROWS, name)
}

/**
 * The forms of the Idea shown: which ones are open, and where a change that
 * was not saved was started. No form is open until someone asks for it. The
 * Idea's page provides one for itself and its parts.
 */
@Injectable()
export class IdeaFormsService {
  private readonly document = inject(DOCUMENT)
  private readonly injector = inject(Injector)
  private readonly openerIds = signal<ReadonlyMap<string, string>>(new Map())
  private readonly shownRefusal = signal<SaveRefusal | null>(null)
  private readonly newVersionRequests = new Subject<void>()
  private sendingFormKey: string | null = null
  private readonly pressedButtonKeys = signal<ReadonlySet<string>>(new Set())
  private sendingRetry: (() => void) | null = null
  private readonly ideaId = signal('')
  readonly refusal = this.shownRefusal.asReadonly()
  /** Emits when "Load the new version" is pressed. */
  readonly newVersionRequested = this.newVersionRequests.asObservable()

  isOpen(formKey: string): boolean {
    return this.openerIds().has(formKey)
  }

  /**
   * Opens a form. The element with `openerId` gets the focus back when the
   * form closes: by default the button named by `buildOpenerId`.
   */
  open(formKey: string, openerId = this.buildOpenerId(formKey)): void {
    this.openerIds.update((openerIds) =>
      new Map(openerIds).set(formKey, openerId)
    )
  }

  close(formKey: string): void {
    const openerId = this.openerIds().get(formKey)
    if (openerId === undefined) return
    this.openerIds.update((openerIds) => {
      const stillOpen = new Map(openerIds)
      stillOpen.delete(formKey)
      return stillOpen
    })
    // The form leaves with the focus in it, which then has to go somewhere.
    afterNextRender(
      () => {
        if (this.document.activeElement === this.document.body) {
          this.document.getElementById(openerId)?.focus()
        }
      },
      {injector: this.injector}
    )
  }

  /** For another Idea: nothing of the one before may stay. */
  startOverFor(ideaId: string): void {
    this.ideaId.set(ideaId)
    this.openerIds.set(new Map())
    this.shownRefusal.set(null)
  }

  buildOpenerId(formKey: string): string {
    return `open-${formKey}`
  }

  /**
   * Sends a change from a form or another place, so that a failure is shown
   * there, with `retry` behind its "Try again". Whoever saves reads both with
   * `readSendingForm` and `readSendingRetry` before it first waits.
   */
  sendFrom<Result>(
    formKey: string | null,
    send: () => Result,
    retry: (() => void) | null = null
  ): Result {
    this.sendingFormKey = formKey
    this.sendingRetry = retry
    try {
      return send()
    } finally {
      this.sendingFormKey = null
      this.sendingRetry = null
    }
  }

  /**
   * Keeps the button with this key saying that its change is on its way, until
   * the change has ended.
   */
  async waitAtButton<Result>(
    buttonKey: string,
    change: Promise<Result>
  ): Promise<Result> {
    this.pressedButtonKeys.update((keys) => new Set(keys).add(buttonKey))
    try {
      return await change
    } finally {
      this.pressedButtonKeys.update(
        (keys) => new Set([...keys].filter((key) => key !== buttonKey))
      )
    }
  }

  /** Whether the change of this button is on its way. */
  isWaitingAtButton(buttonKey: string): boolean {
    return this.pressedButtonKeys().has(buttonKey)
  }

  readSendingRetry(): (() => void) | null {
    return this.sendingRetry
  }

  readSendingForm(): string | null {
    return this.sendingFormKey
  }

  showRefusal(refusal: SaveRefusal): void {
    this.shownRefusal.set(refusal)
  }

  clearRefusal(): void {
    this.shownRefusal.set(null)
  }

  /**
   * The refusal to show at a form, or with `null` at the top of the page:
   * there goes what was started without a form or in one that has closed.
   */
  findRefusal(formKey: string | null): SaveRefusal | null {
    const refusal = this.shownRefusal()
    if (refusal === null) return null
    if (formKey !== null) return refusal.formKey === formKey ? refusal : null
    return refusal.formKey === null ||
      (this.isForm(refusal.formKey) && !this.isOpen(refusal.formKey))
      ? refusal
      : null
  }

  focusOpener(formKey: string): void {
    afterNextRender(
      () => this.document.getElementById(this.buildOpenerId(formKey))?.focus(),
      {injector: this.injector}
    )
  }

  /**
   * Names a form among all forms of all Ideas. A form inside a row is named
   * with `buildRowKey`.
   */
  buildKey(...parts: string[]): string {
    return [this.ideaId(), ...parts].join(':')
  }

  buildRowKey(row: IdeaRow, ...parts: string[]): string {
    return this.buildKey(row, ...parts)
  }

  buildProposalKey(proposalId: string, form: ProposalForm): string {
    return this.buildKey(PROPOSAL_KEY_PART, proposalId, form)
  }

  /** Names the button for the next stage, where a failed move is shown. */
  buildNextStageKey(): string {
    return this.buildKey(BUTTON_KEY_PARTS.nextStage)
  }

  /** Names the button that approves a Proposal as it is. */
  buildApprovalKey(proposalId: string): string {
    return this.buildKey(BUTTON_KEY_PARTS.approval, proposalId)
  }

  /** Whether the key names a form rather than a button. */
  isForm(formKey: string): boolean {
    const [, part] = formKey.split(':')
    return !Object.values(BUTTON_KEY_PARTS).some((button) => button === part)
  }

  /** The Proposals of the Idea shown that the keys name forms of, each once. */
  listProposalIds(formKeys: string[]): string[] {
    const proposalIds = formKeys
      .map((formKey) => formKey.split(':'))
      .filter(
        ([ideaId, part]) =>
          ideaId === this.ideaId() && part === PROPOSAL_KEY_PART
      )
      .flatMap(([, , proposalId]) => proposalId ?? [])
    return [...new Set(proposalIds)]
  }

  /** The row a form of the Idea shown stands in, or null for one outside. */
  findRow(formKey: string): IdeaRow | null {
    const [ideaId, rowName] = formKey.split(':')
    return ideaId === this.ideaId() && isRow(rowName) ? rowName : null
  }

  /** Whether the key names a form of the Idea shown. */
  ownsForm(formKey: string): boolean {
    return formKey.startsWith(`${this.ideaId()}:`)
  }

  requestNewVersion(): void {
    this.newVersionRequests.next()
  }
}
