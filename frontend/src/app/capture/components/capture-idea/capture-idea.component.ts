import {LiveAnnouncer} from '@angular/cdk/a11y'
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
  viewChild
} from '@angular/core'
import {
  apply,
  form,
  FormField,
  FormRoot,
  readonly,
  type ValidationError
} from '@angular/forms/signals'
import {Router, RouterOutlet} from '@angular/router'
import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import type {CaptureIdea} from '@alexandria/common/capture-idea-schema'
import type {EntryDraft} from '@alexandria/common/entry-draft-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {
  type IdeaType,
  ideaTypeSchema
} from '@alexandria/common/idea-type-schema'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {type Scale, scaleSchema} from '@alexandria/common/scale-schema'
import {CoreStatementFieldComponent} from '../../../shared/components/core-statement-field/core-statement-field.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {SheetComponent} from '../../../shared/components/sheet/sheet.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'
import {RadioChoiceDirective} from '../../../shared/directives/radio-choice.directive'
import {MessageService} from '../../../shared/services/message.service'
import {SessionService} from '../../../shared/services/session.service'
import {SheetService} from '../../../shared/services/sheet.service'
import {buildIdeaTitleTakenError} from '../../../shared/validation/build-idea-title-taken-error'
import {IDEA_TITLE_TAKEN_MESSAGE} from '../../../shared/validation/idea-title-taken-message'
import type {CaptureOutcome} from '../../models/capture-outcome'
import type {CaptureRefusal} from '../../models/capture-refusal'
import {CaptureDraftService} from '../../services/capture-draft.service'
import {CaptureResultService} from '../../services/capture-result.service'
import {CaptureSeriesService} from '../../services/capture-series.service'
import {IdeaCaptureService} from '../../services/idea-capture.service'
import {IdeaLinkingService} from '../../services/idea-linking.service'
import {KeptCaptureService} from '../../services/kept-capture.service'
import {OtherIdeasService} from '../../../shared/services/other-ideas.service'
import {RelatedIdeasService} from '../../services/related-ideas.service'
import {TakenTitleService} from '../../services/taken-title.service'
import {captureIdeaFormSchema} from '../../validation/capture-idea-form-schema'
import {validateTitleNotTaken} from '../../validation/validate-title-not-taken'
import {CaptureLinksComponent} from '../capture-links/capture-links.component'
import {CaptureProblemsComponent} from '../capture-problems/capture-problems.component'
import {EntryListComponent} from '../entry-list/entry-list.component'
import {RelatedIdeasComponent} from '../related-ideas/related-ideas.component'
import {SparkBricksComponent} from '../spark-bricks/spark-bricks.component'

const TYPING_PAUSE = 700

const IDEA_TYPE_HINTS: Record<IdeaType, string> = {
  software: 'Something that runs on a computer or phone',
  'physical-product': 'Something you can hold',
  business: 'Something people pay for or join',
  'creative-work': 'Something to look at, read or listen to',
  other: 'Stays outside the Lifecycle'
}

// Shorter than those on the page of an Idea, where there is more room.
const SHORT_SCALE_HINTS: Record<Scale, string> = {
  small: 'One person or a small team',
  large: 'More people, money or time'
}

/**
 * The form for a new Idea, over whatever screen is open. Closing it discards
 * the text; only the end of the session keeps it for the way back.
 */
@Component({
  selector: 'alx-capture-idea',
  imports: [
    CaptureLinksComponent,
    CaptureProblemsComponent,
    CoreStatementFieldComponent,
    EntryListComponent,
    FormField,
    FormRoot,
    IconComponent,
    RadioChoiceDirective,
    RelatedIdeasComponent,
    RouterOutlet,
    SheetComponent,
    SparkBricksComponent,
    TitleFieldComponent
  ],
  providers: [
    CaptureDraftService,
    IdeaCaptureService,
    OtherIdeasService,
    RelatedIdeasService,
    TakenTitleService
  ],
  templateUrl: './capture-idea.component.html',
  styleUrl: './capture-idea.component.scss'
})
export class CaptureIdeaComponent {
  private readonly captures = inject(IdeaCaptureService)
  private readonly results = inject(CaptureResultService)
  private readonly series = inject(CaptureSeriesService)
  private readonly linking = inject(IdeaLinkingService)
  private readonly others = inject(OtherIdeasService)
  private readonly related = inject(RelatedIdeasService)
  private readonly keptCaptures = inject(KeptCaptureService)
  private readonly messages = inject(MessageService)
  private readonly router = inject(Router)
  private readonly session = inject(SessionService)
  private readonly takenTitles = inject(TakenTitleService)
  private readonly sheets = inject(SheetService)
  private readonly injector = inject(Injector)
  private readonly announcer = inject(LiveAnnouncer)
  protected readonly ideaTypes = ideaTypeSchema.options
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly ideaTypeHints = IDEA_TYPE_HINTS
  protected readonly scales = scaleSchema.options
  protected readonly scaleLabels = SCALE_LABELS
  protected readonly scaleHints = SHORT_SCALE_HINTS
  protected readonly questionTextLimit = QUESTION_TEXT_MAX_LENGTH
  protected readonly assumptionTextLimit = ASSUMPTION_TEXT_MAX_LENGTH
  protected readonly titleTakenMessage = IDEA_TITLE_TAKEN_MESSAGE
  private readonly formElement =
    viewChild<ElementRef<HTMLFormElement>>('formElement')
  protected readonly relatedList = viewChild(RelatedIdeasComponent)
  private closed = false
  // From then on the text is no longer needed, only the Links may be missing.
  private captured = false
  protected readonly refusal = signal<CaptureRefusal | null>(null)
  protected readonly moreOpened = signal(false)
  protected readonly sheetOpened = signal(false)

  private readonly draft = inject(CaptureDraftService).draft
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
    const {questions, assumptions, scale, problems, links} = this.draft()
    return [
      countNoun(dropBlankEntries(questions).length, 'Question'),
      countNoun(dropBlankEntries(assumptions).length, 'Assumption'),
      scale === null ? null : `Scale ${SCALE_LABELS[scale]}`,
      countNoun(problems.length, 'Problem'),
      countNoun(links.length, 'Link')
    ]
      .filter((part) => part !== null)
      .join(', ')
  })

  constructor() {
    this.related.capturedBefore.set(this.series.take())
    this.takeUpKeptCapture()
    this.others.load()
    effect((onCleanup) => {
      const title = this.title()
      const timer = setTimeout(() => {
        this.takenTitles.settle(title)
      }, TYPING_PAUSE)
      onCleanup(() => {
        clearTimeout(timer)
      })
    })
    // As a hint it would only be read out on the way back to the field.
    effect(() => {
      if (this.titleHolder() !== null && !this.form.title().touched()) {
        void this.announcer.announce(IDEA_TITLE_TAKEN_MESSAGE)
      }
    })
    inject(DestroyRef).onDestroy(() => {
      this.closed = true
      if (this.session.account() === null) {
        if (!this.captured) this.keepForLogin()
      } else if (this.capturing()) this.sayStillCapturing()
    })
  }

  protected close(): void {
    void this.sheets.close()
  }

  protected openIdea(ideaId: string): void {
    this.related.open(ideaId)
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

  protected toggleScale(scale: Scale): void {
    if (this.capturing()) return
    this.form
      .scale()
      .value.update((chosen) => (chosen === scale ? null : scale))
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
      await this.results.say({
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
        title: idea.title,
        withoutLinks: this.draft().links.length > 0
      })
      return undefined
    }
    this.captured = true
    const {links} = this.draft()
    const missing = await this.linking.addLinks(idea, links)
    if (!this.closed) await this.sheets.close()
    await this.results.sayCaptured({
      idea,
      links,
      missing,
      capturedBefore: this.related.capturedBefore()
    })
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
    await this.results.say({
      text: unanswered
        ? `Alexandria didn’t answer, so “${title}” may not be captured. Look for it in your Ideas before you capture it again.`
        : `“${title}” was not captured`,
      stays: true
    })
  }

  private sayStillCapturing(): void {
    void this.messages.showAfterNavigation({
      text: `Still capturing “${this.title().trim()}” …`,
      stays: true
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
      lostTry: this.captures.readLostTry(),
      capturedBefore: [...this.related.capturedBefore()]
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
    this.related.capturedBefore.set(kept.capturedBefore)
    if (kept.interrupted) this.refusal.set({kind: 'logged-out'})
  }

  // Waits for the next rendering: until the submission has ended, the form
  // is read-only and has no errors.
  private focusFirstError(): void {
    this.afterRendering(() => {
      const [first] = this.form().errorSummary()
      if (first === undefined) return
      const field = first.fieldTree()
      const required = [
        this.form.title(),
        this.form.coreStatement(),
        this.form.ideaType()
      ]
      if (required.some((part) => part === field)) {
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
