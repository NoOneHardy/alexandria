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
  form,
  FormField,
  FormRoot,
  readonly,
  type ValidationError
} from '@angular/forms/signals'
import {Router, RouterOutlet} from '@angular/router'
import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import {PROBLEM_STATEMENT_MAX_LENGTH} from '@alexandria/common/problem-statement-max-length'
import {FieldComponent} from '../../../shared/components/field/field.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {SheetComponent} from '../../../shared/components/sheet/sheet.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'
import {FieldControlDirective} from '../../../shared/directives/field-control.directive'
import {MessageService} from '../../../shared/services/message.service'
import {SessionService} from '../../../shared/services/session.service'
import {SheetService} from '../../../shared/services/sheet.service'
import {TYPING_PAUSE} from '../../../shared/services/typing-pause'
import {SuggestedProblemTitleService} from '../../../shared/services/suggested-problem-title.service'
import {PROBLEM_TITLE_TAKEN_MESSAGE} from '../../../shared/validation/problem-title-taken-message'
import {validateProblemStatement} from '../../../shared/validation/validate-problem-statement'
import {validateProblemTitle} from '../../../shared/validation/validate-problem-title'
import {validateTitleNotTaken} from '../../../shared/validation/validate-title-not-taken'
import type {AddingOutcome} from '../../models/adding-outcome'
import type {AddingRefusal} from '../../models/adding-refusal'
import {AddingResultService} from '../../services/adding-result.service'
import {KeptProblemService} from '../../services/kept-problem.service'
import {OtherProblemsService} from '../../services/other-problems.service'
import {ProblemAddingService} from '../../services/problem-adding.service'
import {TakenProblemTitleService} from '../../services/taken-problem-title.service'
import {buildProblemTitleTakenError} from '../../validation/build-problem-title-taken-error'
import {SimilarProblemsComponent} from '../similar-problems/similar-problems.component'
import {StreetSignComponent} from '../street-sign/street-sign.component'

/**
 * The form for a new Problem, over whatever screen is open. Closing it discards
 * the text; only the end of the session keeps it for the way back.
 */
@Component({
  selector: 'alx-add-problem',
  imports: [
    FieldComponent,
    FieldControlDirective,
    FormField,
    FormRoot,
    IconComponent,
    RouterOutlet,
    SheetComponent,
    SimilarProblemsComponent,
    StreetSignComponent,
    TitleFieldComponent
  ],
  providers: [
    OtherProblemsService,
    ProblemAddingService,
    TakenProblemTitleService
  ],
  templateUrl: './add-problem.component.html',
  styleUrl: './add-problem.component.scss'
})
export class AddProblemComponent {
  private readonly additions = inject(ProblemAddingService)
  private readonly results = inject(AddingResultService)
  private readonly others = inject(OtherProblemsService)
  private readonly keptProblems = inject(KeptProblemService)
  private readonly suggestedTitle = inject(SuggestedProblemTitleService)
  private readonly takenTitles = inject(TakenProblemTitleService)
  private readonly messages = inject(MessageService)
  private readonly router = inject(Router)
  private readonly session = inject(SessionService)
  private readonly sheets = inject(SheetService)
  private readonly injector = inject(Injector)
  private readonly announcer = inject(LiveAnnouncer)
  protected readonly statementLimit = PROBLEM_STATEMENT_MAX_LENGTH
  protected readonly titleTakenMessage = PROBLEM_TITLE_TAKEN_MESSAGE
  private readonly formElement =
    viewChild<ElementRef<HTMLFormElement>>('formElement')
  protected readonly similarList = viewChild(SimilarProblemsComponent)
  private closed = false
  protected readonly refusal = signal<AddingRefusal | null>(null)
  protected readonly sheetOpened = signal(false)

  protected readonly draft = signal<CreateProblem>({title: '', statement: ''})
  private readonly title = computed(() => this.draft().title)
  /** The ID of the Problem that has the Title. */
  protected readonly titleHolderId = computed(() =>
    this.takenTitles.findHolder(this.title())
  )

  protected readonly form = form(
    this.draft,
    (draft) => {
      validateProblemTitle(draft.title)
      validateTitleNotTaken(
        draft.title,
        (title) => this.takenTitles.isKnownToBeTaken(title),
        PROBLEM_TITLE_TAKEN_MESSAGE
      )
      validateProblemStatement(draft.statement)
      // What is typed while the Problem is added would be lost.
      readonly(draft, {when: ({state}) => state.submitting()})
    },
    {
      submission: {
        action: () => this.add(),
        onInvalid: () => {
          this.focusFirstError()
        }
      }
    }
  )
  protected readonly adding = computed(() => this.form().submitting())
  protected readonly titleValid = computed(
    () => this.form.title().errors().length === 0
  )
  protected readonly statementValid = computed(
    () => this.form.statement().errors().length === 0
  )
  protected readonly missingParts = computed(() =>
    [
      describeMissing('Title', this.listErrors('title')),
      describeMissing('statement', this.listErrors('statement'))
    ]
      .filter((part) => part !== null)
      .join(', ')
  )

  constructor() {
    this.draft.update((draft) => ({
      ...draft,
      title: this.suggestedTitle.take()
    }))
    this.takeUpKeptProblem()
    void this.others.load()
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
      if (this.titleHolderId() !== null && !this.form.title().touched()) {
        void this.announcer.announce(PROBLEM_TITLE_TAKEN_MESSAGE)
      }
    })
    inject(DestroyRef).onDestroy(() => {
      this.closed = true
      if (this.session.account() === null) this.keepForLogin()
      else if (this.adding()) this.sayStillAdding()
    })
  }

  protected close(): void {
    void this.sheets.close()
  }

  protected openProblem(problemId: string): void {
    void this.sheets.openInside('add-problem', ['problems', problemId])
  }

  protected settleTitle(): void {
    this.takenTitles.settle(this.title())
  }

  // Enter would otherwise submit a form whose next field is still empty.
  protected goOnToStatement(event: Event): void {
    if (!(event instanceof KeyboardEvent) || event.isComposing) return
    event.preventDefault()
    this.form.statement().focusBoundControl()
  }

  protected submitFromKeyboard(event: Event): void {
    event.preventDefault()
    if (!this.adding()) this.formElement()?.nativeElement.requestSubmit()
  }

  private async add(): Promise<ValidationError.WithFieldTree | undefined> {
    // The Title may be taken without a pause in typing having shown it.
    this.settleTitle()
    if (this.takenTitles.isKnownToBeTaken(this.title())) {
      this.focusFirstError()
      return undefined
    }
    this.refusal.set(null)
    const {title, statement} = this.draft()
    const input = {title: title.trim(), statement: statement.trim()}
    try {
      return await this.showOutcome(
        await this.additions.add(input),
        input.title
      )
    } catch {
      await this.showFailure(input.title)
      return undefined
    }
  }

  private async showOutcome(
    outcome: AddingOutcome,
    title: string
  ): Promise<ValidationError.WithFieldTree | undefined> {
    if (outcome.status === 'title-taken') {
      if (this.closed) {
        await this.results.say({
          text: `“${title}” was not added, because another Problem has this Title`,
          stays: true
        })
        return undefined
      }
      this.takenTitles.rememberRefusal(title, outcome.holderId)
      this.focusFirstError()
      return buildProblemTitleTakenError(this.form.title)
    }
    const {problem} = outcome
    if (outcome.status === 'added-before-change' && !this.closed) {
      this.refusal.set({
        kind: outcome.status,
        problemId: problem.id,
        title: problem.title
      })
      // From now on it is one of the others.
      void this.others.load()
      return undefined
    }
    if (!this.closed) await this.sheets.close()
    await this.results.sayAdded(problem)
    return undefined
  }

  private async showFailure(title: string): Promise<void> {
    const loggedOut = this.session.account() === null
    const unanswered = this.additions.readLostTry() !== null
    if (!this.closed) {
      if (loggedOut) this.refusal.set({kind: 'logged-out'})
      else this.refusal.set({kind: unanswered ? 'unanswered' : 'failed'})
      return
    }
    if (loggedOut) {
      this.messages.keepForAfterLogin(
        `“${title}” was not added, because you were logged out`
      )
      return
    }
    await this.results.say({
      text: unanswered
        ? `Alexandria didn’t answer, so “${title}” may not be added. Look for it in your Problems before you add it again.`
        : `“${title}” was not added`,
      stays: true
    })
  }

  private sayStillAdding(): void {
    void this.messages.showAfterNavigation({
      text: `Still adding “${this.title().trim()}” …`,
      stays: true
    })
  }

  private keepForLogin(): void {
    this.keptProblems.keep({
      draft: this.draft(),
      interrupted: this.adding() || this.refusal()?.kind === 'logged-out',
      lostTry: this.additions.readLostTry()
    })
  }

  private takeUpKeptProblem(): void {
    const kept = this.keptProblems.take()
    const navigation = this.router.currentNavigation()
    const openedByPress =
      navigation?.previousNavigation != null &&
      navigation.trigger === 'imperative'
    // "Add a Problem" always opens without what was typed before.
    if (kept === null || openedByPress) return
    this.draft.set(kept.draft)
    this.additions.resumeAfter(kept.lostTry)
    if (kept.interrupted) this.refusal.set({kind: 'logged-out'})
  }

  // Waits for the next rendering: until the submission has ended, the form
  // is read-only and has no errors.
  private focusFirstError(): void {
    afterNextRender(
      () => {
        this.form().errorSummary().at(0)?.fieldTree().focusBoundControl()
      },
      {injector: this.injector}
    )
  }

  private listErrors(part: 'title' | 'statement'): string[] {
    return this.form[part]()
      .errors()
      .map(({kind}) => kind)
  }
}

function describeMissing(part: string, errorKinds: string[]): string | null {
  if (errorKinds.length === 0) return null
  if (errorKinds.includes('taken')) return `another ${part}`
  return errorKinds.includes('tooLong') ? `a shorter ${part}` : part
}
