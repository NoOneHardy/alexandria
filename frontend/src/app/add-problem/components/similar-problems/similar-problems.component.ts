import {
  Component,
  computed,
  type ElementRef,
  inject,
  input,
  output,
  viewChild,
  viewChildren
} from '@angular/core'
import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {countNoun} from '../../../shared/services/count-noun'
import {followSimilarProblems} from '../../../shared/services/follow-similar-problems'
import {holdWhilePressed} from '../../../shared/services/hold-while-pressed'
import {watchBelowSight} from '../../../shared/services/watch-below-sight'
import {OtherProblemsService} from '../../services/other-problems.service'

/** The Problems that resemble the one being written, the closest first. */
@Component({
  selector: 'alx-similar-problems',
  imports: [IconComponent],
  templateUrl: './similar-problems.component.html',
  styleUrl: './similar-problems.component.scss',
  host: {'[class.empty]': 'empty()'}
})
export class SimilarProblemsComponent {
  private readonly others = inject(OtherProblemsService)
  readonly written = input.required<CreateProblem>()
  /** Those that may be listed. */
  readonly problems = input.required<readonly Problem[]>()
  /** The part of the form that scrolls, with this list in it. */
  readonly scrollArea = input.required<HTMLElement>()
  /** The ID of the Problem to open over the form. */
  readonly opened = output<string>()
  protected readonly state = holdWhilePressed(() => {
    const {title, statement} = this.written()
    return title === '' && statement === ''
      ? 'nothing-typed'
      : this.others.state()
  })
  protected readonly similarProblems = followSimilarProblems(
    this.written,
    this.problems
  )
  protected readonly countText = computed(
    () => countNoun(this.similarProblems().length, 'similar Problem') ?? ''
  )
  protected readonly empty = computed(
    () =>
      this.state() === 'nothing-typed' ||
      (this.state() === 'loaded' && this.similarProblems().length === 0)
  )
  private readonly section =
    viewChild.required<ElementRef<HTMLElement>>('section')
  private readonly rows = viewChildren<ElementRef<HTMLElement>>('row')
  private readonly firstRow = computed(() => this.rows()[0]?.nativeElement)
  private readonly belowSight = watchBelowSight(this.firstRow, this.scrollArea)
  /** How many there are, while they are below the visible part of the form. */
  readonly countBelow = computed(() =>
    this.belowSight() ? this.similarProblems().length : 0
  )

  /** Scrolls to the list and goes on there. */
  reveal(): void {
    this.section().nativeElement.scrollIntoView({block: 'start'})
    this.firstRow()?.focus({preventScroll: true})
  }
}
