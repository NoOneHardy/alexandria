import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  linkedSignal,
  output,
  signal,
  viewChild
} from '@angular/core'
import {FormField} from '@angular/forms/signals'
import type {Problem} from '@alexandria/common/problem-schema'
import {isSameTitle} from '@alexandria/common/is-same-title'
import {PROBLEM_STATEMENT_MAX_LENGTH} from '@alexandria/common/problem-statement-max-length'
import {FieldComponent} from '../../../shared/components/field/field.component'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'
import {FieldControlDirective} from '../../../shared/directives/field-control.directive'
import type {CloseMatch} from '../../../shared/models/close-match'
import {countNoun} from '../../../shared/services/count-noun'
import {createSimilarProblemsFinder} from '../../../shared/services/create-similar-problems-finder'
import {keepOrderOfCloseCalls} from '../../../shared/services/keep-order-of-close-calls'
import {PROBLEM_TITLE_TAKEN_MESSAGE} from '../../../shared/validation/problem-title-taken-message'
import {CaptureDraftService} from '../../services/capture-draft.service'
import {ExistingProblemsService} from '../../services/existing-problems.service'
import {NewProblemService} from '../../services/new-problem.service'

/**
 * The two fields of a new Problem inside the capture form, which take the place
 * of the search. They take the focus when they open.
 */
@Component({
  selector: 'alx-new-problem',
  imports: [
    FieldComponent,
    FieldControlDirective,
    FormField,
    TitleFieldComponent
  ],
  templateUrl: './new-problem.component.html',
  styleUrl: './new-problem.component.scss'
})
export class NewProblemComponent {
  private readonly newProblem = inject(NewProblemService)
  private readonly drafts = inject(CaptureDraftService)
  private readonly existing = inject(ExistingProblemsService)
  private readonly injector = inject(Injector)
  readonly backToSearch = output()
  /** It is linked now, or a change of it was given up. */
  readonly closed = output()
  /** An existing Problem to link instead. */
  readonly chosen = output<Problem>()
  private readonly area = viewChild.required<ElementRef<HTMLElement>>('area')
  protected readonly statementLimit = PROBLEM_STATEMENT_MAX_LENGTH
  protected readonly titleTakenMessage = PROBLEM_TITLE_TAKEN_MESSAGE
  protected readonly form = this.newProblem.form
  protected readonly titleTaken = this.newProblem.titleTaken
  protected readonly titleHolder = this.newProblem.titleHolder
  protected readonly changing = computed(
    () => this.newProblem.changedId() !== null
  )
  private readonly findSimilar = computed(() => {
    const linkedIds = new Set(this.drafts.problems().map(({id}) => id))
    return createSimilarProblemsFinder(
      this.existing.problems().filter(({id}) => !linkedIds.has(id))
    )
  })
  private readonly matches = linkedSignal<
    CloseMatch<Problem>[],
    CloseMatch<Problem>[]
  >({
    source: () => this.findSimilar()(this.newProblem.text()),
    computation: (matches, previous) =>
      keepOrderOfCloseCalls(matches, previous?.value)
  })
  // The one with the same Title is named at the Title.
  protected readonly similarProblems = computed(() =>
    this.changing()
      ? []
      : this.matches()
          .map(({entry}) => entry)
          .filter(
            ({title}) => !isSameTitle(title, this.newProblem.text().title)
          )
  )
  protected readonly countText = computed(
    () => countNoun(this.similarProblems().length, 'similar Problem') ?? ''
  )
  protected readonly allShown = signal(false)
  protected readonly shownProblems = computed(() =>
    this.allShown()
      ? this.similarProblems()
      : this.similarProblems().slice(0, 1)
  )

  constructor() {
    afterNextRender(() => {
      this.focus()
      this.area().nativeElement.scrollIntoView({block: 'nearest'})
    })
  }

  /** On the first error that shows, and otherwise on the Title. */
  focus(): void {
    const [error] = this.form().touched() ? this.form().errorSummary() : []
    const field = error?.fieldTree ?? this.form.title
    field().focusBoundControl()
  }

  protected settleTitle(): void {
    this.newProblem.settleTitle()
  }

  // Enter would submit the form around the two fields.
  protected goOnToStatement(event: Event): void {
    if (!(event instanceof KeyboardEvent) || event.isComposing) return
    event.preventDefault()
    this.form.statement().focusBoundControl()
  }

  // The sheet around it listens for Escape too.
  protected leaveOnEscape(event: Event): void {
    event.stopPropagation()
    this.leave()
  }

  protected leave(): void {
    const wasChanging = this.changing()
    this.newProblem.leave()
    if (wasChanging) this.closed.emit()
    else this.backToSearch.emit()
  }

  // Not the Idea around it, which these keys capture elsewhere in the form.
  protected keepFromKeyboard(event: Event): void {
    event.preventDefault()
    event.stopPropagation()
    this.keep()
  }

  protected keep(): void {
    if (this.newProblem.keep()) this.closed.emit()
    else {
      afterNextRender(
        () => {
          this.focus()
        },
        {injector: this.injector}
      )
    }
  }
}
