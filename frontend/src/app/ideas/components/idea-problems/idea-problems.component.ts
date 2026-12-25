import {
  Component,
  computed,
  type ElementRef,
  input,
  output,
  signal,
  viewChild
} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {MatOption, MatSelect} from '@angular/material/select'
import {RouterLink} from '@angular/router'
import type {Idea} from '@alexandria/common/idea-schema'
import type {Problem} from '@alexandria/common/problem-schema'
import {requireProblem} from '../../validation/require-problem'

@Component({
  selector: 'alx-idea-problems',
  imports: [
    FormField,
    FormRoot,
    MatButton,
    MatFormField,
    MatLabel,
    MatOption,
    MatSelect,
    RouterLink
  ],
  templateUrl: './idea-problems.component.html',
  styleUrl: './idea-problems.component.scss'
})
export class IdeaProblemsComponent {
  readonly problems = input.required<Idea['problems']>()
  readonly allProblems = input.required<Pick<Problem, 'id' | 'title'>[]>()
  readonly readOnly = input.required<boolean>()
  readonly linkProblem =
    input.required<(problemId: string) => Promise<boolean>>()
  readonly unlinked = output<string>()
  private readonly heading =
    viewChild.required<ElementRef<HTMLHeadingElement>>('heading')
  private readonly problemToLink = viewChild(MatSelect)
  protected readonly unlinkedProblems = computed(() => {
    const linkedIds = new Set(this.problems().map(({id}) => id))
    return this.allProblems().filter(({id}) => !linkedIds.has(id))
  })
  protected readonly linkProblemForm = form(
    signal<{problemId: string | null}>({problemId: null}),
    (link) => {
      requireProblem(link.problemId)
    },
    {
      submission: {
        action: async (link) => {
          const {problemId} = link().value()
          if (problemId === null) return
          if (await this.linkProblem()(problemId)) {
            link().reset({problemId: null})
          }
        }
      }
    }
  )

  // Where the button for a missing Problem leads: the choice of one to link,
  // or the heading when there is none left to choose.
  focusForm(): void {
    const problemToLink = this.problemToLink()
    if (problemToLink === undefined) this.heading().nativeElement.focus()
    else problemToLink.focus()
  }
}
