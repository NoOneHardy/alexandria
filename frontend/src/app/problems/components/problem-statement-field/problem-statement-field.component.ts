import {Component, input} from '@angular/core'
import {type FieldTree, FormField} from '@angular/forms/signals'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel
} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {PROBLEM_STATEMENT_MAX_LENGTH} from '@alexandria/common/problem-statement-max-length'

@Component({
  selector: 'alx-problem-statement-field',
  imports: [FormField, MatError, MatFormField, MatHint, MatInput, MatLabel],
  templateUrl: './problem-statement-field.component.html',
  styleUrl: './problem-statement-field.component.scss'
})
export class ProblemStatementFieldComponent {
  readonly field = input.required<FieldTree<string>>()
  protected readonly limit = PROBLEM_STATEMENT_MAX_LENGTH
}
