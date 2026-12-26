import {
  Component,
  computed,
  type ElementRef,
  inject,
  input,
  linkedSignal,
  output,
  viewChild,
  viewChildren
} from '@angular/core'
import type {CreateProblem} from '@alexandria/common/create-problem-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import type {CloseMatch} from '../../../shared/models/close-match'
import {countNoun} from '../../../shared/services/count-noun'
import {createSimilarProblemsFinder} from '../../../shared/services/create-similar-problems-finder'
import {watchBelowSight} from '../../../shared/services/watch-below-sight'
import {OtherProblemsService} from '../../services/other-problems.service'

const CLEARLY_CLOSER_FACTOR = 1.25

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
  /** The part of the form that scrolls, with this list in it. */
  readonly scrollArea = input.required<HTMLElement>()
  /** The ID of the Problem to open over the form. */
  readonly opened = output<string>()
  protected readonly state = computed(() => {
    const {title, statement} = this.written()
    return title === '' && statement === ''
      ? 'nothing-typed'
      : this.others.state()
  })
  private readonly findSimilar = computed(() =>
    createSimilarProblemsFinder(this.others.problems())
  )
  private readonly matches = linkedSignal<
    CloseMatch<Problem>[],
    CloseMatch<Problem>[]
  >({
    source: () => this.findSimilar()(this.written()),
    computation: (matches, previous) =>
      keepOrderOfCloseCalls(matches, previous?.value)
  })
  protected readonly similarProblems = computed(() =>
    this.matches().map(({entry}) => entry)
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

// While someone types, two rows that are about as close would change places
// again and again, and a press could hit the wrong one.
function keepOrderOfCloseCalls(
  matches: CloseMatch<Problem>[],
  shown: CloseMatch<Problem>[] = []
): CloseMatch<Problem>[] {
  const findPlace = ({entry}: CloseMatch<Problem>): number => {
    const place = shown.findIndex((row) => row.entry.id === entry.id)
    return place === -1 ? shown.length : place
  }
  const rows: CloseMatch<Problem>[] = []
  for (const match of matches.toSorted(
    (match, other) => findPlace(match) - findPlace(other)
  )) {
    const overtaken = rows.findIndex(
      ({points}) => match.points > points * CLEARLY_CLOSER_FACTOR
    )
    rows.splice(overtaken === -1 ? rows.length : overtaken, 0, match)
  }
  return rows
}
