import {Component, input} from '@angular/core'
import {type FieldTree, FormField} from '@angular/forms/signals'
import {PROBLEM_STATEMENT_MAX_LENGTH} from '@alexandria/common/problem-statement-max-length'
import {FieldComponent} from '../../../shared/components/field/field.component'
import {FieldControlDirective} from '../../../shared/directives/field-control.directive'

@Component({
  selector: 'alx-problem-statement-field',
  imports: [FieldComponent, FieldControlDirective, FormField],
  templateUrl: './problem-statement-field.component.html',
  styleUrl: './problem-statement-field.component.scss'
})
export class ProblemStatementFieldComponent {
  readonly field = input.required<FieldTree<string>>()
  protected readonly limit = PROBLEM_STATEMENT_MAX_LENGTH
}
