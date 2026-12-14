import {Component, input} from '@angular/core'
import {type FieldTree, FormField} from '@angular/forms/signals'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel
} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'

@Component({
  selector: 'alx-core-statement-field',
  imports: [FormField, MatError, MatFormField, MatHint, MatInput, MatLabel],
  templateUrl: './core-statement-field.component.html',
  styleUrl: './core-statement-field.component.scss'
})
export class CoreStatementFieldComponent {
  readonly field = input.required<FieldTree<string>>()
  protected readonly limit = CORE_STATEMENT_MAX_LENGTH
}
