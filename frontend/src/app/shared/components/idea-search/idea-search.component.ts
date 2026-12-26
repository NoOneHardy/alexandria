import {NgTemplateOutlet} from '@angular/common'
import {
  afterNextRender,
  Component,
  computed,
  contentChild,
  type ElementRef,
  input,
  output,
  signal,
  TemplateRef,
  viewChild
} from '@angular/core'
import {form, FormField} from '@angular/forms/signals'
import type {Idea} from '@alexandria/common/idea-schema'
import {ideaMatchesSearch} from '@alexandria/common/idea-matches-search'
import {textMatchesSearch} from '@alexandria/common/text-matches-search'
import {FieldControlDirective} from '../../directives/field-control.directive'
import type {LikelyIdea} from '../../models/likely-idea'
import {IdeaBuildingPipe} from '../../pipes/idea-building.pipe'
import {BuildingComponent} from '../building/building.component'
import {FieldComponent} from '../field/field.component'

interface IdeaSearchRow {
  idea: Idea
  note: string
  refused: boolean
}

/**
 * Finds the Idea that something is about to be done with, such as linking it.
 * It takes the focus when it opens. What an `ng-template` in it holds stands
 * below the expanded Idea.
 */
@Component({
  selector: 'alx-idea-search',
  imports: [
    BuildingComponent,
    FieldComponent,
    FieldControlDirective,
    FormField,
    IdeaBuildingPipe,
    NgTemplateOutlet
  ],
  templateUrl: './idea-search.component.html',
  styleUrl: './idea-search.component.scss',
  host: {class: 'alx-form-search'}
})
export class IdeaSearchComponent {
  readonly label = input.required<string>()
  /** All Ideas, also those that can't be chosen. */
  readonly ideas = input.required<readonly Idea[]>()
  /** The Ideas to offer first, in this order. */
  readonly likely = input.required<readonly LikelyIdea[]>()
  /** Why an Idea can't be chosen, by its ID. */
  readonly refusals = input.required<ReadonlyMap<string, string>>()
  readonly expandedId = input<string | null>(null)
  /** Whether each Idea is drawn as its Building beside its Title. */
  readonly showsBuildings = input(false)
  /** What is said when there is nothing to search. */
  readonly noIdeaText = input('There is no other Idea yet.')
  readonly chosen = output<Idea>()
  protected readonly details = contentChild(TemplateRef)
  private readonly searchField =
    viewChild<ElementRef<HTMLInputElement>>('searchField')
  protected readonly searchForm = form(signal({search: ''}))
  protected readonly search = computed(() =>
    this.searchForm.search().value().trim()
  )
  private readonly allRows = computed((): IdeaSearchRow[] => {
    const refusals = this.refusals()
    const reasons = new Map(
      this.likely().map(({ideaId, reason}) => [ideaId, reason])
    )
    const likelyIds = [...reasons.keys()]
    const rows = this.ideas()
      .toSorted((idea, other) => idea.title.localeCompare(other.title))
      .map((idea) => {
        const refusal = refusals.get(idea.id)
        return {
          idea,
          note: refusal ?? reasons.get(idea.id) ?? idea.coreStatement,
          refused: refusal !== undefined
        }
      })
    const [likely, others] = splitBy(rows, ({idea}) => reasons.has(idea.id))
    return [
      ...likely.toSorted(
        (row, other) =>
          likelyIds.indexOf(row.idea.id) - likelyIds.indexOf(other.idea.id)
      ),
      ...others
    ]
  })
  protected readonly rows = computed(() => {
    const search = this.search()
    const [refused, open] = splitBy(this.allRows(), (row) => row.refused)
    // With none left to choose, the reasons are all there is to show.
    if (search === '') return open.length > 0 ? open : refused
    const [inTitle, elsewhere] = splitBy(open, ({idea}) =>
      textMatchesSearch([idea.title], search)
    )
    return [...inTitle, ...elsewhere, ...refused].filter(({idea}) =>
      ideaMatchesSearch(idea, search)
    )
  })

  constructor() {
    afterNextRender(() => {
      this.searchField()?.nativeElement.focus()
    })
  }

  protected choose({idea, refused}: IdeaSearchRow): void {
    if (!refused) this.chosen.emit(idea)
  }
}

function splitBy<T>(
  items: readonly T[],
  belongsFirst: (item: T) => boolean
): [T[], T[]] {
  return [
    items.filter(belongsFirst),
    items.filter((item) => !belongsFirst(item))
  ]
}
