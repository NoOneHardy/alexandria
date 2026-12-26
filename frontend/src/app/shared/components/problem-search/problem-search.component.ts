import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  input,
  output,
  linkedSignal,
  viewChild
} from '@angular/core'
import {form, FormField} from '@angular/forms/signals'
import type {Idea} from '@alexandria/common/idea-schema'
import {isSameTitle} from '@alexandria/common/is-same-title'
import {textMatchesSearch} from '@alexandria/common/text-matches-search'
import {FieldControlDirective} from '../../directives/field-control.directive'
import {FieldComponent} from '../field/field.component'
import {IconComponent} from '../icon/icon.component'

const LISTED_WITHOUT_SCROLLING = 4

type SearchedProblem = Idea['problems'][number]

/** Finds the existing Problem that an Idea will be linked to. It takes the focus when it opens. */
@Component({
  selector: 'alx-problem-search',
  imports: [FieldComponent, FieldControlDirective, FormField, IconComponent],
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
  readonly initialSearch = input('')
  /** The Titles a new Problem can't have. Without them, none can be added. */
  readonly takenTitles = input<readonly string[]>()
  readonly chosen = output<SearchedProblem>()
  /** The Title for a new Problem, which is empty when there are none yet. */
  readonly newRequested = output<string>()
  private readonly searchField =
    viewChild<ElementRef<HTMLInputElement>>('searchField')
  protected readonly searchForm = form(
    linkedSignal(() => ({search: this.initialSearch()}))
  )
  protected readonly matchingProblems = computed(() => {
    const search = this.searchForm.search().value()
    return this.problems().filter(({title, statement}) =>
      textMatchesSearch([title, statement], search)
    )
  })

  protected readonly searchText = computed(() =>
    this.searchForm.search().value().trim()
  )
  protected readonly offersNew = computed(() => {
    const takenTitles = this.takenTitles()
    if (takenTitles === undefined) return false
    const text = this.searchText()
    if (text === '') return this.problems().length === 0 && !this.anyLinked()
    return !takenTitles.some((title) => isSameTitle(title, text))
  })
  protected readonly namedCount = computed(() => {
    const count = this.matchingProblems().length
    return this.onIdeaPage() && count > LISTED_WITHOUT_SCROLLING ? count : null
  })

  constructor() {
    afterNextRender(() => {
      this.focusSearch()
    })
  }

  focusSearch(): void {
    this.searchField()?.nativeElement.focus()
  }

  protected choose(problem: SearchedProblem): void {
    if (!this.disabled()) this.chosen.emit(problem)
  }
}
