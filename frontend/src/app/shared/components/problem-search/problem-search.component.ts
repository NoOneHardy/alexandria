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
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {
  MatActionList,
  MatListItem,
  MatListItemLine,
  MatListItemTitle
} from '@angular/material/list'
import type {Idea} from '@alexandria/common/idea-schema'
import {textMatchesSearch} from '@alexandria/common/text-matches-search'

type SearchedProblem = Idea['problems'][number]

/** Finds the existing Problem that an Idea will be linked to. It takes the focus when it opens. */
@Component({
  selector: 'alx-problem-search',
  imports: [
    FormField,
    MatActionList,
    MatFormField,
    MatInput,
    MatLabel,
    MatListItem,
    MatListItemLine,
    MatListItemTitle
  ],
  templateUrl: './problem-search.component.html',
  styleUrl: './problem-search.component.scss',
  host: {class: 'alx-entries'}
})
export class ProblemSearchComponent {
  /** The Problems that aren't linked yet. */
  readonly problems = input.required<readonly SearchedProblem[]>()
  /** While a choice is saved, no other one can be made. */
  readonly disabled = input(false)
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

  constructor() {
    afterNextRender(() => {
      this.searchField()?.nativeElement.focus()
    })
  }
}
