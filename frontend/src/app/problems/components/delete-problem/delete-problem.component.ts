import {DIALOG_DATA, DialogRef} from '@angular/cdk/dialog'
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
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import type {DeletionOutcome} from '../../models/deletion-outcome'
import {StageOrTypePipe} from '../../pipes/stage-or-type.pipe'
import type {ProblemDeletion} from '../../models/problem-deletion'
import {DELETE_PROBLEM_TITLE_ID} from './delete-problem-title-id'

const IDEAS_WITHOUT_SCROLLING = 5

/**
 * Asks before a Problem is deleted. While Ideas are linked it can't be, and the
 * dialog names them instead. Closes with "review" to go to these Ideas.
 */
@Component({
  selector: 'alx-delete-problem',
  imports: [
    BuildingComponent,
    IconComponent,
    IdeaBuildingPipe,
    StageOrTypePipe
  ],
  templateUrl: './delete-problem.component.html',
  styleUrl: './delete-problem.component.scss'
})
export class DeleteProblemComponent {
  private readonly deletion = inject<ProblemDeletion>(DIALOG_DATA)
  protected readonly dialogRef = inject<DialogRef<'review'>>(DialogRef)
  private readonly injector = inject(Injector)
  private readonly heading =
    viewChild.required<ElementRef<HTMLElement>>('heading')
  protected readonly titleId = DELETE_PROBLEM_TITLE_ID
  protected readonly title = computed(
    () => this.deletion.street().problem.title
  )
  protected readonly linkedIdeas = computed(() => {
    const {ideas, mergedOriginals} = this.deletion.street()
    return [...ideas, ...mergedOriginals]
  })
  protected readonly mergedCount = computed(
    () => this.deletion.street().mergedOriginals.length
  )
  protected readonly scrolls = computed(
    () => this.linkedIdeas().length > IDEAS_WITHOUT_SCROLLING
  )
  protected readonly deleting = signal(false)
  protected readonly lastOutcome = signal<DeletionOutcome | null>(null)
  protected readonly linkedMeanwhile = computed(() => {
    const outcome = this.lastOutcome()
    return outcome === 'still-linked' || outcome === 'still-linked-not-loaded'
  })
  protected readonly linkedNotLoaded = computed(
    () =>
      this.lastOutcome() === 'still-linked-not-loaded' &&
      this.linkedIdeas().length === 0
  )

  protected async delete(): Promise<void> {
    if (this.deleting()) return
    this.deleting.set(true)
    this.lastOutcome.set(null)
    const outcome = await this.deletion.deleteProblem()
    this.deleting.set(false)
    this.lastOutcome.set(outcome)
    if (this.linkedMeanwhile()) this.focusHeading()
  }

  protected async loadLinkedIdeas(): Promise<void> {
    if (!(await this.deletion.loadLinkedIdeas())) return
    this.lastOutcome.set('still-linked')
    this.focusHeading()
  }

  // The button that was pressed is gone.
  private focusHeading(): void {
    afterNextRender(
      () => {
        this.heading().nativeElement.focus()
      },
      {injector: this.injector}
    )
  }
}
