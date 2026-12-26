import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  signal,
  viewChild
} from '@angular/core'
import type {ChosenProblem} from '@alexandria/common/chosen-problem-schema'
import type {LinkableProblem} from '../../../shared/models/linkable-problem'
import {ProblemSearchComponent} from '../../../shared/components/problem-search/problem-search.component'
import {CaptureDraftService} from '../../services/capture-draft.service'
import {ExistingProblemsService} from '../../services/existing-problems.service'
import {NewProblemService} from '../../services/new-problem.service'
import {LinkPickerComponent} from '../link-picker/link-picker.component'
import {LinkedRowComponent} from '../linked-row/linked-row.component'
import {NewProblemComponent} from '../new-problem/new-problem.component'

/**
 * The Problems that a new Idea will address: existing ones, and new ones that
 * are saved together with it.
 */
@Component({
  selector: 'alx-capture-problems',
  imports: [
    LinkPickerComponent,
    LinkedRowComponent,
    NewProblemComponent,
    ProblemSearchComponent
  ],
  templateUrl: './capture-problems.component.html',
  styleUrl: './capture-problems.component.scss'
})
export class CaptureProblemsComponent {
  private readonly drafts = inject(CaptureDraftService)
  private readonly existing = inject(ExistingProblemsService)
  private readonly newProblem = inject(NewProblemService)
  private readonly injector = inject(Injector)
  private readonly picker = viewChild(LinkPickerComponent)
  private readonly search = viewChild(ProblemSearchComponent)
  private readonly newFields = viewChild(NewProblemComponent)
  private readonly continueButton =
    viewChild<ElementRef<HTMLButtonElement>>('continueButton')
  protected readonly linked = this.drafts.problems
  protected readonly state = this.existing.state
  protected readonly newOpened = this.newProblem.opened
  protected readonly unfinished = this.newProblem.unfinished
  protected readonly decisionMissing = this.newProblem.decisionMissing
  protected readonly searching = signal(false)
  protected readonly listed = computed(() =>
    this.drafts
      .otherProblems()
      .filter(({id}) => id !== this.newProblem.changedId())
  )
  protected readonly linkableProblems = this.existing.linkable
  protected readonly anyExisting = computed(
    () => this.existing.problems().length > 0
  )
  protected readonly takenTitles = computed(() =>
    [...this.existing.problems(), ...this.drafts.newProblems()].map(
      ({title}) => title
    )
  )
  protected readonly unfinishedTitle = computed(() =>
    (this.unfinished()?.title ?? '').trim()
  )
  protected readonly unfinishedText = computed(
    () => this.unfinishedTitle() || this.unfinished()?.statement.trim()
  )

  constructor() {
    void this.existing.load()
  }

  /** On what keeps the Idea from being captured. */
  focusUnfinished(): void {
    if (this.newOpened()) this.newFields()?.focus()
    else this.continueButton()?.nativeElement.focus()
  }

  protected link(problem: LinkableProblem): void {
    this.drafts.linkProblem(problem)
    this.newProblem.discardUnfinished()
    this.closeSearch()
  }

  protected linkInstead(problem: LinkableProblem): void {
    this.newProblem.linkInstead(problem)
    this.closeSearch()
  }

  protected unlink(problemId: string): void {
    this.drafts.unlinkProblem(problemId)
    this.focusWayOn()
  }

  protected write(title: string): void {
    this.newProblem.write(title)
  }

  protected change(problem: ChosenProblem): void {
    this.newProblem.change(problem)
  }

  protected continue(): void {
    this.newProblem.continue()
  }

  protected discard(): void {
    this.newProblem.discardUnfinished()
    this.focusWayOn()
  }

  protected returnToSearch(): void {
    this.searching.set(true)
  }

  protected closeSearch(): void {
    this.searching.set(false)
    this.focusWayOn()
  }

  // What had the focus is gone. The button that opens the search may only
  // come back with the next rendering.
  private focusWayOn(): void {
    afterNextRender(
      () => {
        if (this.newOpened()) this.newFields()?.focus()
        else if (this.searching()) this.search()?.focusSearch()
        else this.picker()?.focusOpener()
      },
      {injector: this.injector}
    )
  }
}
