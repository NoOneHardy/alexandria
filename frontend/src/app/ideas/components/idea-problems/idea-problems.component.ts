import {CdkMenu, CdkMenuItem} from '@angular/cdk/menu'
import {Component, computed, inject, input, output, signal} from '@angular/core'
import {Router, RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {ProblemSearchComponent} from '../../../shared/components/problem-search/problem-search.component'
import {MenuTriggerDirective} from '../../../shared/directives/menu-trigger.directive'
import {FormOpenerDirective} from '../../../shared/directives/form-opener.directive'
import {OpenFormDirective} from '../../../shared/directives/open-form.directive'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {SaveRefusalComponent} from '../../../shared/components/save-refusal/save-refusal.component'

/**
 * The Problems an Idea addresses. Existing Problems are linked and unlinked
 * here; a new one is added with the arrow beside "Capture".
 */
@Component({
  selector: 'alx-idea-problems',
  imports: [
    CdkMenu,
    CdkMenuItem,
    FormOpenerDirective,
    IconComponent,
    SaveRefusalComponent,
    MenuTriggerDirective,
    OpenFormDirective,
    ProblemSearchComponent,
    RouterLink
  ],
  templateUrl: './idea-problems.component.html'
})
export class IdeaProblemsComponent {
  private readonly router = inject(Router)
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
    return this.allProblems()
      .filter(({id}) => !linkedIds.has(id))
      .toSorted((one, other) => one.title.localeCompare(other.title))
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

  protected openProblem(problemId: string): void {
    void this.router.navigate(['/problems', problemId])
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
