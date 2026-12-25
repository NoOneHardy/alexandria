import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
  viewChildren
} from '@angular/core'
import {
  apply,
  form,
  FormField,
  FormRoot,
  readonly,
  type ValidationError
} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {MatRadioButton, MatRadioGroup} from '@angular/material/radio'
import {Router} from '@angular/router'
import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import type {CaptureIdeaDraft} from '@alexandria/common/capture-idea-draft-schema'
import type {CaptureIdea} from '@alexandria/common/capture-idea-schema'
import type {EntryDraft} from '@alexandria/common/entry-draft-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {
  type IdeaType,
  ideaTypeSchema
} from '@alexandria/common/idea-type-schema'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import {SCALE_HINTS} from '@alexandria/common/scale-hints'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {scaleSchema} from '@alexandria/common/scale-schema'
import {CoreStatementFieldComponent} from '../../../shared/components/core-statement-field/core-statement-field.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {SheetComponent} from '../../../shared/components/sheet/sheet.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'
import type {Message} from '../../../shared/models/message'
import {MessageService} from '../../../shared/services/message.service'
import {SessionService} from '../../../shared/services/session.service'
import {SheetService} from '../../../shared/services/sheet.service'
import {buildIdeaTitleTakenError} from '../../../shared/validation/build-idea-title-taken-error'
import {IDEA_TITLE_TAKEN_MESSAGE} from '../../../shared/validation/idea-title-taken-message'
import type {CaptureOutcome} from '../../models/capture-outcome'
import type {CaptureRefusal} from '../../models/capture-refusal'
import {IdeaCaptureService} from '../../services/idea-capture.service'
import {KeptCaptureService} from '../../services/kept-capture.service'
import {TakenTitleService} from '../../services/taken-title.service'
import {captureIdeaFormSchema} from '../../validation/capture-idea-form-schema'
import {validateTitleNotTaken} from '../../validation/validate-title-not-taken'
import {CaptureProblemsComponent} from '../capture-problems/capture-problems.component'
import {EntryListComponent} from '../entry-list/entry-list.component'
import {SparkBricksComponent} from '../spark-bricks/spark-bricks.component'

const TYPING_PAUSE = 700

const IDEA_TYPE_HINTS: Record<IdeaType, string> = {
  software: 'Apps, tools, services.',
  'physical-product': 'Things you can hold.',
  business: 'Ventures and offers.',
  'creative-work': 'Writing, art, media.',
  other: 'Stays outside the Lifecycle.'
}

function createEmptyDraft(): CaptureIdeaDraft {
  return {
    title: '',
    coreStatement: '',
    ideaType: null,
    scale: null,
    problems: [],
    questions: [],
    assumptions: []
  }
}

/**
 * The form for a new Idea, over whatever screen is open. Closing it discards
 * the text; only the end of the session keeps it for the way back.
 */
@Component({
  selector: 'alx-capture-idea',
  imports: [
    CaptureProblemsComponent,
    CoreStatementFieldComponent,
    EntryListComponent,
    FormField,
    FormRoot,
    IconComponent,
    MatButton,
    MatRadioButton,
    MatRadioGroup,
    SheetComponent,
    SparkBricksComponent,
    TitleFieldComponent
  ],
  providers: [IdeaCaptureService, TakenTitleService],
  templateUrl: './capture-idea.component.html',
  styleUrl: './capture-idea.component.scss'
})
export class CaptureIdeaComponent {
  private readonly captures = inject(IdeaCaptureService)
  private readonly keptCaptures = inject(KeptCaptureService)
  private readonly messages = inject(MessageService)
  private readonly router = inject(Router)
  private readonly session = inject(SessionService)
  private readonly takenTitles = inject(TakenTitleService)
  private readonly sheets = inject(SheetService)
  private readonly injector = inject(Injector)
  protected readonly ideaTypes = ideaTypeSchema.options
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly ideaTypeHints = IDEA_TYPE_HINTS
  protected readonly scales = scaleSchema.options
  protected readonly scaleLabels = SCALE_LABELS
  protected readonly scaleHints = SCALE_HINTS
  protected readonly questionTextLimit = QUESTION_TEXT_MAX_LENGTH
  protected readonly assumptionTextLimit = ASSUMPTION_TEXT_MAX_LENGTH
  protected readonly titleTakenMessage = IDEA_TITLE_TAKEN_MESSAGE
  private readonly formElement =
    viewChild<ElementRef<HTMLFormElement>>('formElement')
  private readonly ideaTypeButtons = viewChildren('ideaTypeButton', {
    read: MatRadioButton
  })
  private closed = false
  protected readonly refusal = signal<CaptureRefusal | null>(null)
  protected readonly moreOpened = signal(false)

  private readonly draft = signal(createEmptyDraft())
  private readonly title = computed(() => this.draft().title)
  protected readonly titleHolder = computed(() =>
    this.takenTitles.findHolder(this.title())
  )

  protected readonly form = form(
    this.draft,
    (draft) => {
      apply(draft, captureIdeaFormSchema)
      validateTitleNotTaken(draft.title, (title) =>
        this.takenTitles.isKnownToBeTaken(title)
      )
      // What is typed while the Idea is captured would be lost.
      readonly(draft, {when: ({state}) => state.submitting()})
    },
    {
      submission: {
        action: () => this.capture(),
        onInvalid: () => {
          this.focusFirstError()
        }
      }
    }
  )
  protected readonly capturing = computed(() => this.form().submitting())
  protected readonly laidParts = computed(() =>
    [this.form.title, this.form.coreStatement, this.form.ideaType].map(
      (part) => part().errors().length === 0
    )
  )
  protected readonly missingParts = computed(() => {
    const [titleLaid, coreStatementLaid, ideaTypeLaid] = this.laidParts()
    return [
      ...(titleLaid
        ? []
        : [describeMissing('Title', this.listErrors('title'))]),
      ...(coreStatementLaid
        ? []
        : [
            describeMissing('Core Statement', this.listErrors('coreStatement'))
          ]),
      ...(ideaTypeLaid ? [] : ['Idea Type'])
    ].join(', ')
  })
  /** What "Add more" already holds, for when it is closed. */
  protected readonly moreSummary = computed(() => {
    const {questions, assumptions, scale, problems} = this.draft()
    return [
      countNoun(dropBlankEntries(questions).length, 'Question'),
      countNoun(dropBlankEntries(assumptions).length, 'Assumption'),
      scale === null ? null : `Scale ${SCALE_LABELS[scale]}`,
      countNoun(problems.length, 'Problem')
    ]
      .filter((part) => part !== null)
      .join(', ')
  })

  constructor() {
    this.takeUpKeptCapture()
    this.takenTitles.loadIdeas()
    effect((onCleanup) => {
      const title = this.title()
      const timer = setTimeout(() => {
        this.takenTitles.settle(title)
      }, TYPING_PAUSE)
      onCleanup(() => {
        clearTimeout(timer)
      })
    })
    inject(DestroyRef).onDestroy(() => {
      this.closed = true
      if (this.session.account() === null) this.keepForLogin()
      else if (this.capturing()) this.sayStillCapturing()
    })
  }

  protected close(): void {
    void this.sheets.close()
  }

  protected settleTitle(): void {
    this.takenTitles.settle(this.title())
  }

  // Enter would otherwise submit a form whose next field is still empty.
  protected goOnToCoreStatement(event: Event): void {
    if (!(event instanceof KeyboardEvent) || event.isComposing) return
    event.preventDefault()
    this.form.coreStatement().focusBoundControl()
  }

  protected submitFromKeyboard(event: Event): void {
    event.preventDefault()
    if (!this.capturing()) this.formElement()?.nativeElement.requestSubmit()
  }

  private async capture(): Promise<ValidationError.WithFieldTree | undefined> {
    // The Title may be taken without a pause in typing having shown it.
    this.settleTitle()
    if (this.takenTitles.isKnownToBeTaken(this.title())) {
      this.focusFirstError()
      return undefined
    }
    this.refusal.set(null)
    const input = this.buildInput()
    if (input === null) return undefined
    try {
      return await this.showOutcome(await this.captures.capture(input), input)
    } catch {
      await this.showFailure(input.title)
      return undefined
    }
  }

  private async showOutcome(
    outcome: CaptureOutcome,
    {title}: CaptureIdea
  ): Promise<ValidationError.WithFieldTree | undefined> {
    if (outcome.status === 'title-taken') {
      if (!this.closed) return this.refuseTitle(title, outcome.holderId)
      await this.say({
        text: `“${title}” was not captured, because another Idea has this Title`,
        stays: true
      })
      return undefined
    }
    const {idea} = outcome
    if (outcome.status === 'captured-before-change' && !this.closed) {
      this.refusal.set({
        kind: outcome.status,
        ideaId: idea.id,
        title: idea.title
      })
      return undefined
    }
    if (!this.closed) await this.sheets.close()
    await this.sayCaptured(idea)
    return undefined
  }

  private refuseTitle(
    title: string,
    holderId: string
  ): ValidationError.WithFieldTree {
    this.takenTitles.rememberRefusal(title, holderId)
    this.focusFirstError()
    return buildIdeaTitleTakenError(this.form.title)
  }

  private async showFailure(title: string): Promise<void> {
    const loggedOut = this.session.account() === null
    const unanswered = this.captures.readLostTry() !== null
    if (!this.closed) {
      if (loggedOut) this.refusal.set({kind: 'logged-out'})
      else this.refusal.set({kind: unanswered ? 'unanswered' : 'failed'})
      return
    }
    if (loggedOut) {
      this.messages.keepForAfterLogin(
        `“${title}” was not captured, because you were logged out`
      )
      return
    }
    await this.say({
      text: unanswered
        ? `Alexandria didn’t answer, so “${title}” may not be captured. Look for it in your Ideas before you capture it again.`
        : `“${title}” was not captured`,
      stays: true
    })
  }

  // Another form may be open by the time there is something to say.
  private async say(message: Message): Promise<void> {
    await this.sheets.waitUntilClosed()
    await this.messages.showAfterNavigation(message)
  }

  private sayStillCapturing(): void {
    void this.messages.showAfterNavigation({
      text: `Still capturing “${this.title().trim()}” …`,
      stays: true
    })
  }

  private sayCaptured({id, title, stage}: Idea): Promise<void> {
    return this.say({
      text: `“${title}” is captured ${stage === null ? 'outside the Lifecycle' : 'as a Spark'}`,
      actions: [
        {
          label: 'Open the Idea',
          run: () => {
            void this.router.navigate(['/ideas', id])
          }
        },
        {
          label: 'Capture another',
          run: () => {
            void this.sheets.open('capture')
          }
        }
      ]
    })
  }

  private buildInput(): CaptureIdea | null {
    const draft = this.draft()
    if (draft.ideaType === null) return null
    return {
      title: draft.title.trim(),
      coreStatement: draft.coreStatement.trim(),
      ideaType: draft.ideaType,
      ...(draft.scale === null ? {} : {scale: draft.scale}),
      problemIds: draft.problems.map(({id}) => id),
      questions: dropBlankEntries(draft.questions),
      assumptions: dropBlankEntries(draft.assumptions)
    }
  }

  private keepForLogin(): void {
    this.keptCaptures.keep({
      draft: this.draft(),
      interrupted: this.capturing() || this.refusal()?.kind === 'logged-out',
      lostTry: this.captures.readLostTry()
    })
  }

  private takeUpKeptCapture(): void {
    const kept = this.keptCaptures.take()
    const navigation = this.router.currentNavigation()
    const openedByPress =
      navigation?.previousNavigation != null &&
      navigation.trigger === 'imperative'
    // "Capture" always opens empty.
    if (kept === null || openedByPress) return
    this.draft.set(kept.draft)
    this.captures.resumeAfter(kept.lostTry)
    if (kept.interrupted) this.refusal.set({kind: 'logged-out'})
  }

  // Waits for the next rendering: until the submission has ended, the form
  // is read-only and has no errors.
  private focusFirstError(): void {
    this.afterRendering(() => {
      const [first] = this.form().errorSummary()
      if (first === undefined) return
      if (first.fieldTree === this.form.ideaType) {
        this.ideaTypeButtons()[0]?.focus()
        return
      }
      const field = first.fieldTree()
      if (field === this.form.title() || field === this.form.coreStatement()) {
        field.focusBoundControl()
        return
      }
      // An entry that is too long may be hidden in "Add more".
      this.moreOpened.set(true)
      this.afterRendering(() => {
        field.focusBoundControl()
      })
    })
  }

  private afterRendering(action: () => void): void {
    afterNextRender(action, {injector: this.injector})
  }

  private listErrors(part: 'title' | 'coreStatement'): string[] {
    return this.form[part]()
      .errors()
      .map(({kind}) => kind)
  }
}

function describeMissing(part: string, errorKinds: string[]): string {
  if (errorKinds.includes('taken')) return `another ${part}`
  return errorKinds.includes('tooLong') ? `a shorter ${part}` : part
}

function countNoun(count: number, noun: string): string | null {
  if (count === 0) return null
  return `${String(count)} ${noun}${count === 1 ? '' : 's'}`
}

function dropBlankEntries(entries: EntryDraft[]): string[] {
  return entries.map(({text}) => text.trim()).filter((text) => text !== '')
}
