import {Component, effect, input, signal} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel
} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {PROBLEM_STATEMENT_MAX_LENGTH} from '@alexandria/common/problem-statement-max-length'
import {validateProblemStatement} from '../../validation/validate-problem-statement'

@Component({
  selector: 'alx-problem-statement-form',
  imports: [
    FormField,
    FormRoot,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel
  ],
  templateUrl: './problem-statement-form.component.html'
})
export class ProblemStatementFormComponent {
  readonly statement = input('')
  readonly submitLabel = input.required<string>()
  readonly save = input.required<(statement: string) => Promise<boolean>>()
  protected readonly statementLimit = PROBLEM_STATEMENT_MAX_LENGTH
  protected readonly form = form(
    signal({statement: ''}),
    (problem) => {
      validateProblemStatement(problem.statement)
    },
    {
      submission: {
        action: async (problem) => {
          const statement = problem.statement().value().trim()
          if (await this.save()(statement)) {
            // The saved statement reaches the input only after this save, so
            // a rewrite shows what it saved, and a new Problem clears.
            problem().reset({
              statement: this.statement() === '' ? '' : statement
            })
          }
        }
      }
    }
  )

  // Only a change to the saved statement refills the field, so a draft
  // outlasts a refused save.
  constructor() {
    effect(() => {
      this.form().reset({statement: this.statement()})
    })
  }
}
