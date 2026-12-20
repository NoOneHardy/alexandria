import {Component, effect, inject, signal} from '@angular/core'
import {debounce, form, FormField, FormRoot} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {MatFormField, MatLabel} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {RouterLink} from '@angular/router'
import type {Problem} from '@alexandria/common/problem-schema'
import {TitleFieldComponent} from '../../../shared/components/title-field/title-field.component'
import {PageFocusDirective} from '../../../shared/directives/page-focus.directive'
import {ProblemsService} from '../../../shared/services/problems.service'
import {buildProblemTitleTakenError} from '../../validation/build-problem-title-taken-error'
import {validateProblemStatement} from '../../validation/validate-problem-statement'
import {validateProblemTitle} from '../../validation/validate-problem-title'
import {ProblemStatementFieldComponent} from '../problem-statement-field/problem-statement-field.component'

const EMPTY_DRAFT = {title: '', statement: ''}

@Component({
  selector: 'alx-problem-list',
  imports: [
    FormField,
    FormRoot,
    MatButton,
    MatFormField,
    MatInput,
    MatLabel,
    PageFocusDirective,
    ProblemStatementFieldComponent,
    RouterLink,
    TitleFieldComponent
  ],
  templateUrl: './problem-list.component.html',
  styleUrl: './problem-list.component.scss'
})
export class ProblemListComponent {
  private readonly problemsService = inject(ProblemsService)
  private latestLoadNumber = 0
  protected readonly problems = signal<Problem[]>([])
  protected readonly loadFailed = signal(false)
  protected readonly createFailed = signal(false)
  protected readonly search = form(signal(''), (search) => {
    debounce(search, 200)
  })
  protected readonly createForm = form(
    signal(EMPTY_DRAFT),
    (draft) => {
      validateProblemTitle(draft.title)
      validateProblemStatement(draft.statement)
    },
    {
      submission: {
        action: async (draft) => {
          this.createFailed.set(false)
          const {title, statement} = draft().value()
          try {
            const outcome = await this.problemsService.create({
              title: title.trim(),
              statement: statement.trim()
            })
            if (outcome.status === 'title-taken') {
              return buildProblemTitleTakenError(draft.title)
            }
            draft().reset(EMPTY_DRAFT)
          } catch {
            this.createFailed.set(true)
            return undefined
          }
          await this.loadProblems(this.search().value())
          return undefined
        }
      }
    }
  )

  constructor() {
    effect(() => {
      void this.loadProblems(this.search().value())
    })
  }

  // Loads can answer out of order, so only the newest one may set the list.
  private async loadProblems(search: string): Promise<void> {
    const loadNumber = ++this.latestLoadNumber
    try {
      const problems = await this.problemsService.list(search)
      if (loadNumber !== this.latestLoadNumber) {
        return
      }
      this.problems.set(problems)
      this.loadFailed.set(false)
    } catch {
      if (loadNumber === this.latestLoadNumber) {
        this.loadFailed.set(true)
      }
    }
  }
}
