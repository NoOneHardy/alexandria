import {
  afterNextRender,
  Component,
  computed,
  DOCUMENT,
  type ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild,
  viewChildren
} from '@angular/core'
import {form, FormField} from '@angular/forms/signals'
import type {Idea} from '@alexandria/common/idea-schema'
import {textMatchesSearch} from '@alexandria/common/text-matches-search'
import {BuildingComponent} from '../../../shared/components/building/building.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {IdeaBuildingPipe} from '../../../shared/pipes/idea-building.pipe'
import {sortFoundIdeas} from '../../../shared/services/sort-found-ideas'
import type {TextAroundMatch} from '../../models/text-around-match'
import {StageAndTypePipe} from '../../pipes/stage-and-type.pipe'
import {findMergeRefusal} from '../../services/find-merge-refusal'
import {findTextAroundMatch} from '../../services/find-text-around-match'
import {listLikelyOriginals} from '../../services/list-likely-originals'

interface MergePickerRow {
  idea: Idea
  /** Why it is offered or can't be chosen. */
  note: string | null
  refused: boolean
  coreStatement: TextAroundMatch
}

interface MergePickerGroup {
  heading: string | null
  rows: MergePickerRow[]
}

/**
 * Finds the Ideas to merge. It stays open, so that several can be added one
 * after the other, and offers the likely ones first.
 */
@Component({
  selector: 'alx-merge-picker',
  imports: [
    BuildingComponent,
    FormField,
    IconComponent,
    IdeaBuildingPipe,
    StageAndTypePipe
  ],
  templateUrl: './merge-picker.component.html',
  styleUrl: './merge-picker.component.scss',
  host: {
    '(keydown.arrowdown)': 'moveFocus($event, 1)',
    '(keydown.arrowup)': 'moveFocus($event, -1)',
    '(keydown.escape)': 'clearSearch()'
  }
})
export class MergePickerComponent {
  private readonly document = inject(DOCUMENT)
  private readonly injector = inject(Injector)
  /** All Ideas, also those that can't be merged. */
  readonly ideas = input.required<readonly Idea[]>()
  /** The Ideas already in the Merge. */
  readonly originals = input.required<readonly Idea[]>()
  /** What is wrong with the choice so far. */
  readonly error = input.required<string | null>()
  /** What to tell a screen reader after the choice changed. */
  readonly announcement = input.required<string>()
  readonly chosen = output<Idea>()
  private readonly searchField =
    viewChild.required<ElementRef<HTMLInputElement>>('searchField')
  private readonly rowButtons =
    viewChildren<ElementRef<HTMLButtonElement>>('rowButton')
  protected readonly searchForm = form(signal({search: ''}))
  protected readonly search = computed(() =>
    this.searchForm.search().value().trim()
  )
  protected readonly groups = computed((): MergePickerGroup[] =>
    this.search() === ''
      ? this.listOffers()
      : [{heading: null, rows: this.listMatches(this.search())}]
  )
  protected readonly rows = computed(() =>
    this.groups().flatMap(({rows}) => rows)
  )
  /** The one that Enter adds from the search. */
  protected readonly marked = computed(() =>
    this.search() === ''
      ? null
      : (this.rows().find(({refused}) => !refused) ?? null)
  )
  protected readonly status = computed(() =>
    this.search() === ''
      ? this.announcement()
      : `${String(this.rows().length)} found`
  )

  focusSearch(): void {
    this.searchField().nativeElement.focus({preventScroll: true})
  }

  protected choose({idea, refused}: MergePickerRow): void {
    if (refused) return
    const search = this.searchField().nativeElement
    const topBefore = search.getBoundingClientRect().top
    this.searchForm.search().value.set('')
    this.chosen.emit(idea)
    this.focusSearch()
    // The Idea joins those above, and the search stays under the hand.
    afterNextRender(
      () => {
        const moved = search.getBoundingClientRect().top - topBefore
        this.document.defaultView?.scrollBy({top: moved, behavior: 'instant'})
      },
      {injector: this.injector}
    )
  }

  protected chooseMarked(event: Event): void {
    event.preventDefault()
    const marked = this.marked()
    if (marked !== null) this.choose(marked)
  }

  protected moveFocus(event: Event, step: 1 | -1): void {
    event.preventDefault()
    const stops: HTMLElement[] = [
      this.searchField().nativeElement,
      ...this.rowButtons().map(({nativeElement}) => nativeElement)
    ]
    const focused = stops.findIndex(
      (stop) => stop === this.document.activeElement
    )
    stops[focused + step]?.focus()
  }

  protected clearSearch(): void {
    if (this.searchForm.search().value() === '') return
    this.searchForm.search().value.set('')
    this.focusSearch()
  }

  private listOffers(): MergePickerGroup[] {
    const likely = listLikelyOriginals(this.originals(), this.ideas())
    const likelyIds = new Set(likely.map(({idea}) => idea.id))
    const otherIdeas = this.ideas()
      .filter(
        (idea) => this.findRefusal(idea) === null && !likelyIds.has(idea.id)
      )
      .toSorted((one, other) => one.title.localeCompare(other.title))
    const others: MergePickerGroup = {
      heading: likely.length > 0 ? 'Other Ideas' : 'Ideas you can merge',
      rows: otherIdeas.map((idea) => this.buildRow(idea, null))
    }
    if (likely.length === 0) return [others]
    return [
      {
        heading: 'Likely to belong together',
        rows: likely.map(({idea, reason}) => this.buildRow(idea, reason))
      },
      others
    ]
  }

  private listMatches(search: string): MergePickerRow[] {
    const matches = this.ideas().filter(({title, coreStatement}) =>
      textMatchesSearch([title, coreStatement], search)
    )
    return sortFoundIdeas(
      matches.map((idea) => this.buildRow(idea, null)),
      search
    )
  }

  private buildRow(idea: Idea, reason: string | null): MergePickerRow {
    const refusal = this.findRefusal(idea)
    return {
      idea,
      note: refusal ?? reason,
      refused: refusal !== null,
      coreStatement: findTextAroundMatch(idea.coreStatement, this.search())
    }
  }

  private findRefusal(idea: Idea): string | null {
    return this.originals().some(({id}) => id === idea.id)
      ? 'Already in this Merge'
      : findMergeRefusal(idea)
  }
}
