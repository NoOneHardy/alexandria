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
   * Sends a change from a form, so that a failure is shown in that form.
   * Whoever saves reads the form with `readSendingForm` before it first waits.
   */
  sendFrom<Result>(formKey: string, send: () => Result): Result {
    this.sendingFormKey = formKey
    try {
      return send()
    } finally {
      this.sendingFormKey = null
    }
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
    return refusal.formKey === null || !this.isOpen(refusal.formKey)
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
