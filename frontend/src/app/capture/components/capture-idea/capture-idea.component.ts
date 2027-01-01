import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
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
import type {ChosenProblem} from '@alexandria/common/chosen-problem-schema'
import type {EntryDraft} from '@alexandria/common/entry-draft-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {
  type IdeaType,
  ideaTypeSchema
} from '@alexandria/common/idea-type-schema'
import {isSameTitle} from '@alexandria/common/is-same-title'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {type Scale, scaleSchema} from '@alexandria/common/scale-schema'
import {CoreStatementFieldComponent} from '../../../shared/components/core-statement-field/core-statement-field.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {SheetComponent} from '../../../shared/components/sheet/sheet.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'
import {RadioChoiceDirective} from '../../../shared/directives/radio-choice.directive'
import {holdWhilePressed} from '../../../shared/services/hold-while-pressed'
import {countNoun} from '../../../shared/services/count-noun'
import {CaptureForProblemService} from '../../../shared/services/capture-for-problem.service'
import {MessageService} from '../../../shared/services/message.service'
import {SessionService} from '../../../shared/services/session.service'
import {watchTitle} from '../../../shared/services/watch-title'
import {SheetService} from '../../../shared/services/sheet.service'
import {buildIdeaTitleTakenError} from '../../../shared/validation/build-idea-title-taken-error'
import {IDEA_TITLE_TAKEN_MESSAGE} from '../../../shared/validation/idea-title-taken-message'
import type {CaptureOutcome} from '../../models/capture-outcome'
import type {CaptureRefusal} from '../../models/capture-refusal'
import type {NewProblemsOutcome} from '../../models/new-problems-outcome'
import {CaptureDraftService} from '../../services/capture-draft.service'
import {CaptureResultService} from '../../services/capture-result.service'
import {CaptureSeriesService} from '../../services/capture-series.service'
import {ExistingProblemsService} from '../../services/existing-problems.service'
import {describeAddedProblems} from '../../services/describe-added-problems'
import {IdeaCaptureService} from '../../services/idea-capture.service'
import {IdeaLinkingService} from '../../services/idea-linking.service'
import {KeptCaptureService} from '../../services/kept-capture.service'
import {NewProblemService} from '../../services/new-problem.service'
import {NewProblemsAddingService} from '../../services/new-problems-adding.service'
import {OtherIdeasService} from '../../../shared/services/other-ideas.service'
import {RelatedIdeasService} from '../../services/related-ideas.service'
import {TakenTitleService} from '../../services/taken-title.service'
import {captureIdeaFormSchema} from '../../validation/capture-idea-form-schema'
import {validateTitleNotTaken} from '../../../shared/validation/validate-title-not-taken'
import {CaptureLinksComponent} from '../capture-links/capture-links.component'
import {CaptureProblemsComponent} from '../capture-problems/capture-problems.component'
import {EntryListComponent} from '../entry-list/entry-list.component'
import {RelatedIdeasComponent} from '../related-ideas/related-ideas.component'
import {SparkBricksComponent} from '../spark-bricks/spark-bricks.component'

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
    ExistingProblemsService,
    IdeaCaptureService,
    NewProblemService,
    NewProblemsAddingService,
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
  private readonly captureForProblem = inject(CaptureForProblemService)
  private readonly linking = inject(IdeaLinkingService)
  private readonly newProblemsAdding = inject(NewProblemsAddingService)
  private readonly existingProblems = inject(ExistingProblemsService)
  protected readonly newProblem = inject(NewProblemService)
  private readonly others = inject(OtherIdeasService)
  private readonly related = inject(RelatedIdeasService)
  private readonly keptCaptures = inject(KeptCaptureService)
  private readonly messages = inject(MessageService)
  private readonly router = inject(Router)
  private readonly session = inject(SessionService)
  private readonly takenTitles = inject(TakenTitleService)
  private readonly sheets = inject(SheetService)
  private readonly injector = inject(Injector)
  protected readonly ideaTypes = ideaTypeSchema.options
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly ideaTypeErrorShown = holdWhilePressed(() => {
    const ideaType = this.form.ideaType()
    return ideaType.touched() && ideaType.invalid()
  })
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
  private readonly problemsPart = viewChild(CaptureProblemsComponent)
  private closed = false
  // From then on the text is no longer needed, only the Links may be missing.
  private captured = false
  protected readonly refusal = signal<CaptureRefusal | null>(null)
  protected readonly moreOpened = signal(false)
  protected readonly sheetOpened = signal(false)

  protected readonly offersRetry = computed(() => {
    const kind = this.refusal()?.kind
    return (
      kind === 'failed' ||
      kind === 'unanswered' ||
      kind === 'problem-unanswered' ||
      kind === 'problem-failed' ||
      kind === 'problems-added'
    )
  })

  private readonly drafts = inject(CaptureDraftService)
  private readonly draft = this.drafts.draft
  private readonly title = computed(() => this.draft().title)
  protected readonly titleHolder = computed(() =>
    this.takenTitles.findHolder(this.title())
  )

  protected readonly form = form(
    this.draft,
    (draft) => {
      apply(draft, captureIdeaFormSchema)
      validateTitleNotTaken(
        draft.title,
        (title) => this.takenTitles.isKnownToBeTaken(title),
        IDEA_TITLE_TAKEN_MESSAGE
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
  protected readonly forProblem = this.drafts.forProblem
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
    const {questions, assumptions, scale, links} = this.draft()
    return [
      countNoun(dropBlankEntries(questions).length, 'Question'),
      countNoun(dropBlankEntries(assumptions).length, 'Assumption'),
      scale === null ? null : `Scale ${SCALE_LABELS[scale]}`,
      countNoun(this.drafts.otherProblems().length, 'Problem'),
      countNoun(links.length, 'Link')
    ]
      .filter((part) => part !== null)
      .join(', ')
  })

  constructor() {
    this.related.capturedBefore.set(this.series.take())
    const forProblem = this.captureForProblem.take()
    if (forProblem !== null) this.drafts.startFor(forProblem)
    this.takeUpKeptCapture()
    this.others.load()
    watchTitle(this.form.title, {
      settle: this.takenTitles.settle,
      isTaken: () => this.titleHolder() !== null,
      takenMessage: IDEA_TITLE_TAKEN_MESSAGE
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

  protected unlinkForProblem(problemId: string): void {
    this.drafts.unlinkProblem(problemId)
    this.form.title().focusBoundControl()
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
    if (!this.newProblem.finish()) {
      this.focusNewProblem()
      return undefined
    }
    this.refusal.set(null)
    if (!(await this.addNewProblems())) return undefined
    const input = this.buildInput()
    if (input === null) return undefined
    try {
      return await this.showOutcome(await this.captures.capture(input), input)
    } catch {
      await this.showFailure(input.title)
      return undefined
    }
  }

  /** Resolves to whether the Idea can be captured with all of them. */
  private async addNewProblems(): Promise<boolean> {
    try {
      const outcome = await this.newProblemsAdding.addAll()
      if (outcome.status === 'added') return true
      if (outcome.status === 'added-before-change' && this.closed) {
        // Nobody is there to decide, so the Idea gets what was saved.
        this.drafts.replaceWithAdded(outcome.changed.id, outcome.added)
        return await this.addNewProblems()
      }
      await this.showProblemRefusal(outcome)
    } catch {
      await this.showProblemFailure()
    }
    return false
  }

  private async showProblemRefusal(
    outcome: Exclude<NewProblemsOutcome, {status: 'added'}>
  ): Promise<void> {
    if (outcome.status === 'added-before-change') {
      const {changed, added} = outcome
      const titleStays = isSameTitle(changed.title, added.title)
      this.refusal.set({
        kind: 'problem-added-before-change',
        problemId: added.id,
        title: added.title,
        titleStays
      })
      if (titleStays) this.reopenNewProblem(changed, added.id)
      // From now on it is one of the others.
      else void this.existingProblems.load()
      return
    }
    const {refused, holderId} = outcome
    if (this.closed) {
      await this.results.say({
        text: `“${this.title().trim()}” was not captured, because another Problem has the Title “${refused.title}”${describeAddedProblems('but', this.drafts.addedTitles())}`,
        stays: true
      })
      return
    }
    this.reopenNewProblem(refused, holderId)
  }

  private reopenNewProblem(problem: ChosenProblem, holderId: string): void {
    this.newProblem.refuseTitle(problem, holderId)
    this.focusNewProblem()
  }

  private async showProblemFailure(): Promise<void> {
    const title = this.title().trim()
    if (this.session.account() === null) {
      await this.showFailure(title)
      return
    }
    const added = describeAddedProblems('but', this.drafts.addedTitles())
    const [lost] = this.newProblemsAdding.listLost()
    if (lost !== undefined) {
      const {lostTry} = lost
      if (!this.closed) {
        this.refusal.set({kind: 'problem-unanswered', title: lostTry.title})
        return
      }
      await this.results.say({
        text: `Alexandria didn’t answer, so “${lostTry.title}” may not be added, and “${title}” was not captured${added}`,
        stays: true
      })
      return
    }
    const [failed] = this.drafts.newProblems()
    if (this.closed || added === '' || failed === undefined) {
      await this.showFailure(title)
      return
    }
    this.refusal.set({kind: 'problem-failed', title: failed.title, added})
  }

  private async showOutcome(
    outcome: CaptureOutcome,
    {title}: CaptureIdea
  ): Promise<ValidationError.WithFieldTree | undefined> {
    if (outcome.status === 'title-taken') {
      if (!this.closed) return this.refuseTitle(title, outcome.holderId)
      await this.results.say({
        text: `“${title}” was not captured, because another Idea has this Title${describeAddedProblems('but', this.drafts.addedTitles())}`,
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
      addedProblemTitles: this.drafts.addedTitles(),
      forProblem: this.forProblem(),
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
    const addedProblemCount = this.drafts.addedTitles().length
    const loggedOut = this.session.account() === null
    const unanswered = this.captures.readLostTry() !== null
    if (!this.closed) {
      if (loggedOut) this.refusal.set({kind: 'logged-out'})
      else if (unanswered) this.refusal.set({kind: 'unanswered'})
      else if (addedProblemCount === 0) this.refusal.set({kind: 'failed'})
      else {
        this.refusal.set({kind: 'problems-added', count: addedProblemCount})
      }
      return
    }
    if (loggedOut) {
      this.messages.keepForAfterLogin(
        `“${title}” was not captured, because you were logged out${describeAddedProblems('but', this.drafts.addedTitles())}`
      )
      return
    }
    await this.results.say({
      text: unanswered
        ? `Alexandria didn’t answer, so “${title}” may not be captured. Look for it in your Ideas before you capture it again.`
        : `“${title}” was not captured${describeAddedProblems('but', this.drafts.addedTitles())}`,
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
      writtenProblem: this.newProblem.read(),
      unfinishedProblem: this.newProblem.unfinished(),
      interrupted: this.capturing() || this.refusal()?.kind === 'logged-out',
      lostTry: this.captures.readLostTry(),
      lostProblems: this.newProblemsAdding.listLost(),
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
    this.newProblemsAdding.resumeAfter(kept.lostProblems)
    this.newProblem.takeUp(kept.writtenProblem, kept.unfinishedProblem)
    if (kept.writtenProblem !== null || kept.unfinishedProblem !== null) {
      this.moreOpened.set(true)
    }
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

  private focusNewProblem(): void {
    this.moreOpened.set(true)
    this.afterRendering(() => {
      this.problemsPart()?.focusUnfinished()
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

function dropBlankEntries(entries: EntryDraft[]): string[] {
  return entries.map(({text}) => text.trim()).filter((text) => text !== '')
}
