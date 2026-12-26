import {computed, inject, Injectable, signal} from '@angular/core'
import type {BuildingForm} from '@alexandria/common/building-form-schema'
import {chooseBuildingForm} from '@alexandria/common/choose-building-form'
import type {Idea} from '@alexandria/common/idea-schema'
import {DraftService} from '../../shared/services/draft.service'
import {SessionService} from '../../shared/services/session.service'
import {MessageService} from '../../shared/services/message.service'
import type {SaveResult} from '../../shared/models/save-result'
import type {Message} from '../../shared/models/message'
import type {WriteOutcome} from '../../shared/models/write-outcome'
import type {SaveRefusal} from '../../shared/models/save-refusal'
import {IdeaChangesService} from './idea-changes.service'
import {IdeaFormsService} from './idea-forms.service'
import type {TitleTakenOutcome} from '../../shared/models/title-taken-outcome'
import {IdeasService} from '../../shared/services/ideas.service'
import type {IdeaView} from '../models/idea-view'

// How long a change without a form may take before the page says that it is
// being saved.
const SAVING_MESSAGE_DELAY = 400
const UNKNOWN_CHANGE = 'This Idea changed while you had it open'
const SAVING_TEXT = 'Saving …'

/**
 * Saves changes to the Idea shown, one after the other, says where a change was
 * started why it was not saved, and offers to undo it. What shows the Idea
 * provides it with `IdeaFormsService` and connects itself.
 */
@Injectable()
export class IdeaWritesService {
  private readonly ideas = inject(IdeasService)
  private readonly messages = inject(MessageService)
  private readonly forms = inject(IdeaFormsService)
  private readonly drafts = inject(DraftService)
  private readonly session = inject(SessionService)
  private readonly changes = inject(IdeaChangesService)
  private connectedView: IdeaView | null = null
  private readonly shownIdeaId = signal('')
  readonly ideaId = this.shownIdeaId.asReadonly()
  private readonly shownIdea = signal<Idea | null>(null)
  readonly idea = this.shownIdea.asReadonly()

  // The form the last change gave the Building, if that change was a move:
  // it lets the Building grow.
  private readonly grownForm = signal<BuildingForm | null>(null)

  readonly grown = computed(() => {
    const idea = this.idea()
    return idea !== null && this.grownForm() === chooseBuildingForm(idea)
  })

  private readonly refreshHasFailed = signal(false)
  /** Whether a change is saved that the page doesn't show in full yet. */
  readonly refreshFailed = this.refreshHasFailed.asReadonly()

  // One change at a time: a second one waits, since it needs the version the
  // first one answers with.
  private lastWrite: Promise<unknown> = Promise.resolve()

  private readonly waitingWrites = signal(0)
  /** Whether a change is on its way. */
  readonly saving = computed(() => this.waitingWrites() > 0)

  /** For another Idea: nothing of the one before may stay. */
  startOverFor(ideaId: string): void {
    this.forms.startOverFor(ideaId)
    this.shownIdeaId.set(ideaId)
    this.shownIdea.set(null)
    this.refreshHasFailed.set(false)
    this.grownForm.set(null)
  }

  /** Shows the Idea as it was read, unless a save has answered with a newer one. */
  showRead(idea: Idea): void {
    this.shownIdea.update((saved) =>
      saved?.id === idea.id && saved.version > idea.version ? saved : idea
    )
  }

  /** For an Idea that turned out to be gone. */
  hideIdea(): void {
    this.shownIdea.set(null)
  }

  reportRefresh(succeeded: boolean): void {
    this.refreshHasFailed.set(!succeeded)
  }

  connect(view: IdeaView): void {
    this.connectedView = view
  }

  get view(): IdeaView {
    if (this.connectedView === null) throw new Error('No view is connected')
    return this.connectedView
  }

  // An Undo may be pressed after the person went on to another Idea, which it
  // must not change.
  showWithUndo(
    {id}: Idea,
    text: string,
    undo: () => Promise<boolean>,
    wording: Pick<NonNullable<Message['undo']>, 'label' | 'undoneText'> = {}
  ): void {
    const runUndo = (): Promise<boolean> =>
      this.send(async () => {
        if (await runUndo()) {
          this.messages.show({text: wording.undoneText ?? 'Undone'})
        }
      }, undo)
    this.messages.show({
      text,
      undo: {
        ...wording,
        run: async () => id === this.idea()?.id && (await runUndo())
      }
    })
  }

  async changeStage(
    write: (idea: Idea) => Promise<WriteOutcome<Idea>>
  ): Promise<boolean> {
    const before = this.idea()
    const changed = await this.save(write)
    const after = this.idea()
    if (!changed || before === null || after === null) return changed
    this.view.showNewStage(after)
    const form = chooseBuildingForm(after)
    if (form !== chooseBuildingForm(before)) this.grownForm.set(form)
    return changed
  }

  // Sends a change that has no form of its own. If it fails, "Try again" does
  // all of it once more. With the key of a button, that button says that the
  // change is on its way, and a failure stands beside it.
  send<Result>(
    startAgain: () => Promise<unknown>,
    change: () => Promise<Result>,
    buttonKey: string | null = null
  ): Promise<Result> {
    const sent = this.forms.sendFrom(buttonKey, change, () => {
      void startAgain().then(() => {
        this.view.focusIfLost()
      })
    })
    return buttonKey === null ? sent : this.forms.waitAtButton(buttonKey, sent)
  }

  async saveAndOfferUndo(
    write: (idea: Idea) => Promise<WriteOutcome<Idea>>,
    text: string,
    undo?: () => Promise<boolean>
  ): Promise<boolean> {
    const idea = this.idea()
    if (idea === null || !(await this.save(write))) return false
    if (undo === undefined) this.messages.show({text})
    else this.showWithUndo(idea, text, undo)
    return true
  }

  async save(
    write: (idea: Idea) => Promise<WriteOutcome<Idea> | TitleTakenOutcome>
  ): Promise<boolean> {
    return (await this.saveWithResult(write)) === 'saved'
  }

  async saveWithResult(
    write: (idea: Idea) => Promise<WriteOutcome<Idea> | TitleTakenOutcome>
  ): Promise<SaveResult> {
    // The Idea is read when its turn comes, with the version the write before
    // answered with.
    const outcome = await this.attemptWrite(() => {
      const idea = this.idea()
      if (idea === null) throw new Error('No Idea is shown')
      return write(idea)
    })
    if (outcome === null) return 'not-saved'
    if (outcome.status === 'title-taken') return 'title-taken'
    this.shownIdea.set(outcome.value)
    this.ideas.showSaved(outcome.value)
    this.grownForm.set(null)
    return 'saved'
  }

  // Null when nothing was saved, which the page then says where the change
  // was started, or when the person has gone to another Idea, which the answer
  // must not touch.
  async attemptWrite<T>(
    write: () => Promise<WriteOutcome<T> | TitleTakenOutcome>,
    reportConflict = (shown: Idea, formKey: string | null): void => {
      this.showConflict(shown, formKey)
    }
  ): Promise<{status: 'saved'; value: T} | TitleTakenOutcome | null> {
    const ideaId = this.ideaId()
    const formKey = this.forms.readSendingForm()
    const retry = this.forms.readSendingRetry()
    const sendWrite = () =>
      this.sendWrite(write, formKey, retry, reportConflict)
    const attempt =
      this.waitingWrites() === 0
        ? sendWrite()
        : this.lastWrite.then(() =>
            ideaId === this.ideaId() ? sendWrite() : null
          )
    this.waitingWrites.update((count) => count + 1)
    this.lastWrite = attempt
      .catch(() => undefined)
      .finally(() => {
        this.waitingWrites.update((count) => count - 1)
      })
    return attempt
  }

  private async sendWrite<T>(
    write: () => Promise<WriteOutcome<T> | TitleTakenOutcome>,
    formKey: string | null,
    retry: (() => void) | null,
    reportConflict: (shown: Idea, formKey: string | null) => void
  ): Promise<{status: 'saved'; value: T} | TitleTakenOutcome | null> {
    const shown = this.idea()
    if (shown === null) return null
    this.forms.clearRefusal()
    const stopSayingSaving = this.saySavingWithoutForm(formKey)
    try {
      const outcome = await write()
      if (shown.id !== this.ideaId()) return null
      if (outcome.status !== 'conflict') return outcome
      reportConflict(shown, formKey)
    } catch {
      if (shown.id !== this.ideaId()) return null
      // The login page is on its way: the form waits there for the person.
      if (
        formKey !== null &&
        this.forms.isForm(formKey) &&
        this.session.account() === null
      ) {
        this.drafts.keepInterruptedForm(formKey)
      }
      this.forms.showRefusal({kind: 'failed', formKey, retry})
    } finally {
      stopSayingSaving()
    }
    return null
  }

  // A form says on its button that it is saving. A change without a form has
  // only the message for it, once it takes long.
  private saySavingWithoutForm(formKey: string | null): () => void {
    if (formKey !== null) return () => undefined
    const timer = setTimeout(() => {
      this.messages.show({text: SAVING_TEXT})
    }, SAVING_MESSAGE_DELAY)
    return () => {
      clearTimeout(timer)
      if (this.messages.message()?.text === SAVING_TEXT) this.messages.dismiss()
    }
  }

  private showConflict(shown: Idea, formKey: string | null): void {
    const refusal: SaveRefusal = {
      kind: 'conflict',
      formKey,
      cause: UNKNOWN_CHANGE,
      changes: []
    }
    this.forms.showRefusal(refusal)
    void this.ideas
      .get(shown.id)
      .then((changed) => {
        if (this.forms.refusal() !== refusal || changed === null) return
        const {onlyChange, changes} = this.changes.describe(shown, changed)
        this.forms.showRefusal({
          ...refusal,
          cause:
            onlyChange === null
              ? UNKNOWN_CHANGE
              : `${onlyChange} here while you had the Idea open`,
          changes
        })
      })
      .catch(() => undefined)
  }
}
