import {Component, effect, input, signal} from '@angular/core'
import {form, FormRoot} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {validateProblemStatement} from '../../validation/validate-problem-statement'
import {ProblemStatementFieldComponent} from '../problem-statement-field/problem-statement-field.component'

@Component({
  selector: 'alx-problem-statement-form',
  imports: [FormRoot, MatButton, ProblemStatementFieldComponent],
  templateUrl: './problem-statement-form.component.html'
})
export class ProblemStatementFormComponent {
  readonly statement = input.required<string>()
  readonly save = input.required<(statement: string) => Promise<boolean>>()
  protected readonly form = form(
    signal({statement: ''}),
    (rewrite) => {
      validateProblemStatement(rewrite.statement)
    },
    {
      submission: {
        action: async (rewrite) => {
          const statement = rewrite.statement().value().trim()
          if (await this.save()(statement)) {
            // The saved statement reaches the input only after this save, so
            // the field shows what it saved.
            rewrite().reset({statement})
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
