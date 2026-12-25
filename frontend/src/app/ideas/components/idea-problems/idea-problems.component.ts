import {Component, computed, inject, input, output, signal} from '@angular/core'
import {MatButton} from '@angular/material/button'
import {RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {ProblemSearchComponent} from '../../../shared/components/problem-search/problem-search.component'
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
    FormOpenerDirective,
    IconComponent,
    IdeaSaveRefusalComponent,
    OpenFormDirective,
    ProblemSearchComponent,
    MatButton,
    RouterLink
  ],
  templateUrl: './idea-problems.component.html',
  host: {class: 'alx-entries'}
})
export class IdeaProblemsComponent {
  protected readonly forms = inject(IdeaFormsService)
  readonly problems = input.required<Idea['problems']>()
  readonly allProblems = input.required<Idea['problems']>()
  readonly readOnly = input.required<boolean>()
  readonly linkProblem =
    input.required<(problemId: string) => Promise<boolean>>()
  readonly unlinked = output<string>()
  protected readonly formKey = computed(() =>
    this.forms.buildRowKey('problems')
  )
  protected readonly linking = signal(false)
  protected readonly unlinkedProblems = computed(() => {
    const linkedIds = new Set(this.problems().map(({id}) => id))
    return this.allProblems().filter(({id}) => !linkedIds.has(id))
  })
  /** Where the button for a missing Problem leads: the search takes the focus. */
  openForm(): void {
    this.forms.open(this.formKey())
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
