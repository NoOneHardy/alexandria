import {DOCUMENT} from '@angular/common'
import {
  afterNextRender,
  DestroyRef,
  inject,
  Injectable,
  Injector,
  signal
} from '@angular/core'
import {Subject} from 'rxjs'
import type {SaveRefusal} from '../models/save-refusal'
import {DraftService} from './draft.service'

/**
 * The forms of the record shown, an Idea or a Problem: which ones are open, and
 * where a change that was not saved was started. No form is open until someone
 * asks for it. The page of the record provides one for itself and its parts.
 */
@Injectable()
export class FormsService {
  private readonly document = inject(DOCUMENT)
  private readonly injector = inject(Injector)
  private readonly destroyRef = inject(DestroyRef)
  private readonly drafts = inject(DraftService)
  private readonly openerIds = signal<ReadonlyMap<string, string>>(new Map())
  private readonly shownRefusal = signal<SaveRefusal | null>(null)
  private readonly newVersionRequests = new Subject<void>()
  private sendingFormKey: string | null = null
  private readonly pressedButtonKeys = signal<ReadonlySet<string>>(new Set())
  private sendingRetry: (() => void) | null = null
  protected readonly recordId = signal('')
  /** What the keys of buttons start with, after the record: a failure can be shown beside a button too. */
  protected readonly buttonKeyParts: readonly string[] = []
  readonly refusal = this.shownRefusal.asReadonly()
  /** Emits when "Load the new version" is pressed. */
  readonly newVersionRequested = this.newVersionRequests.asObservable()

  isOpen(formKey: string): boolean {
    return this.openerIds().has(formKey)
  }

  isAnyOpen(): boolean {
    return this.openerIds().size > 0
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

  /** The element that gets the focus back from an open form. */
  findOpenerId(formKey: string): string | undefined {
    return this.openerIds().get(formKey)
  }

  close(formKey: string): void {
    const openerId = this.openerIds().get(formKey)
    if (openerId === undefined) return
    this.openerIds.update((openerIds) => {
      const stillOpen = new Map(openerIds)
      stillOpen.delete(formKey)
      return stillOpen
    })
    if (this.destroyRef.destroyed) return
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

  /** For another record: nothing of the one before may stay. */
  startOverFor(recordId: string): void {
    this.recordId.set(recordId)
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
   * Names a form among all forms of all records.
   */
  buildKey(...parts: string[]): string {
    return [this.recordId(), ...parts].join(':')
  }

  /**
   * The form of the record shown whose save the end of the session interrupted.
   * It is handed out once, to open it again after logging in.
   */
  takeInterruptedForm(): string | null {
    const formKey = this.drafts.readInterruptedForm()
    if (formKey === null || !this.ownsForm(formKey)) return null
    this.drafts.forgetInterruptedForm()
    // What has the key of a button stands open by itself.
    return this.isForm(formKey) ? formKey : null
  }

  /** Whether the key names a form of the record shown. */
  ownsForm(formKey: string): boolean {
    return formKey.startsWith(`${this.recordId()}:`)
  }

  requestNewVersion(): void {
    this.newVersionRequests.next()
  }

  /** Whether the key names a form rather than a button. */
  isForm(formKey: string): boolean {
    const [, part = ''] = formKey.split(':')
    return !this.buttonKeyParts.includes(part)
  }
}
