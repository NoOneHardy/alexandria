import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  input,
  output,
  signal,
  viewChild
} from '@angular/core'
import {form, FormField} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {
  MatActionList,
  MatListItem,
  MatListItemLine,
  MatListItemTitle
} from '@angular/material/list'
import {RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {textMatchesSearch} from '@alexandria/common/text-matches-search'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {FormOpenerDirective} from '../../directives/form-opener.directive'
import {OpenFormDirective} from '../../directives/open-form.directive'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {IdeaSaveRefusalComponent} from '../idea-save-refusal/idea-save-refusal.component'

/**
 * The Problems an Idea addresses. Existing Problems are linked and unlinked
 * here; a new one is added on the Problems page.
 */
@Component({
  selector: 'alx-idea-problems',
  imports: [
    FormField,
    FormOpenerDirective,
    IconComponent,
    IdeaSaveRefusalComponent,
    OpenFormDirective,
    MatActionList,
    MatButton,
    MatFormField,
    MatInput,
    MatLabel,
    MatListItem,
    MatListItemLine,
    MatListItemTitle,
    RouterLink
  ],
  templateUrl: './idea-problems.component.html',
  styleUrl: './idea-problems.component.scss',
  host: {class: 'alx-entries'}
})
export class IdeaProblemsComponent {
  protected readonly forms = inject(IdeaFormsService)
  private readonly injector = inject(Injector)
  readonly problems = input.required<Idea['problems']>()
  readonly allProblems = input.required<Idea['problems']>()
  readonly readOnly = input.required<boolean>()
  readonly linkProblem =
    input.required<(problemId: string) => Promise<boolean>>()
  readonly unlinked = output<string>()
  protected readonly formKey = computed(() =>
    this.forms.buildRowKey('problems')
  )
  private readonly searchField =
    viewChild<ElementRef<HTMLInputElement>>('searchField')
  protected readonly searchForm = form(signal({search: ''}))
  protected readonly linking = signal(false)
  protected readonly unlinkedProblems = computed(() => {
    const linkedIds = new Set(this.problems().map(({id}) => id))
    return this.allProblems().filter(({id}) => !linkedIds.has(id))
  })
  protected readonly matchingProblems = computed(() => {
    const search = this.searchForm.search().value()
    return this.unlinkedProblems().filter(({title, statement}) =>
      textMatchesSearch([title, statement], search)
    )
  })

  /** Where the button for a missing Problem leads: the search takes the focus. */
  openForm(): void {
    this.forms.open(this.formKey())
    this.prepareForm()
  }

  protected prepareForm(): void {
    this.searchForm().reset({search: ''})
    afterNextRender(() => this.searchField()?.nativeElement.focus(), {
      injector: this.injector
    })
  }

  // The Unlink button leaves with its Problem, so the focus goes on to the
  // button that links another.
  focusOpener(): void {
    this.forms.focusOpener(this.formKey())
  }

  protected async link(problemId: string): Promise<void> {
    const formKey = this.formKey()
    this.linking.set(true)
    const linked = await this.forms.sendFrom(formKey, () =>
      this.linkProblem()(problemId)
    )
    this.linking.set(false)
    if (linked) this.forms.close(formKey)
  }
}
