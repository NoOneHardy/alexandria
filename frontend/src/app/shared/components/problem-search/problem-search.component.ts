import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  input,
  output,
  signal,
  viewChild
} from '@angular/core'
import {form, FormField} from '@angular/forms/signals'
import {RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {textMatchesSearch} from '@alexandria/common/text-matches-search'
import {FieldControlDirective} from '../../directives/field-control.directive'
import {FieldComponent} from '../field/field.component'

const LISTED_WITHOUT_SCROLLING = 4

type SearchedProblem = Idea['problems'][number]

/** Finds the existing Problem that an Idea will be linked to. It takes the focus when it opens. */
@Component({
  selector: 'alx-problem-search',
  imports: [FieldComponent, FieldControlDirective, FormField, RouterLink],
  templateUrl: './problem-search.component.html',
  styleUrl: './problem-search.component.scss',
  host: {class: 'alx-form-search'}
})
export class ProblemSearchComponent {
  /** The Problems that aren't linked yet. */
  readonly problems = input.required<readonly SearchedProblem[]>()
  readonly anyLinked = input.required<boolean>()
  /** While a choice is saved, no other one can be made. */
  readonly disabled = input(false)
  /**
   * On an Idea's page it also says how many Problems a long list holds, and
   * where one can be added when none fits.
   */
  readonly onIdeaPage = input(false)
  readonly chosen = output<SearchedProblem>()
  private readonly searchField =
    viewChild<ElementRef<HTMLInputElement>>('searchField')
  protected readonly searchForm = form(signal({search: ''}))
  protected readonly matchingProblems = computed(() => {
    const search = this.searchForm.search().value()
    return this.problems().filter(({title, statement}) =>
      textMatchesSearch([title, statement], search)
    )
  })

  protected readonly namedCount = computed(() => {
    const count = this.matchingProblems().length
    return this.onIdeaPage() && count > LISTED_WITHOUT_SCROLLING ? count : null
  })

  constructor() {
    afterNextRender(() => {
      this.searchField()?.nativeElement.focus()
    })
  }

  protected choose(problem: SearchedProblem): void {
    if (!this.disabled()) this.chosen.emit(problem)
  }
}
