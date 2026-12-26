import {Component, input} from '@angular/core'
import {type FieldTree, FormField} from '@angular/forms/signals'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import {FieldControlDirective} from '../../directives/field-control.directive'
import {FieldComponent} from '../field/field.component'

@Component({
  selector: 'alx-core-statement-field',
  imports: [FieldComponent, FieldControlDirective, FormField],
  templateUrl: './core-statement-field.component.html',
  styleUrl: './core-statement-field.component.scss'
})
export class CoreStatementFieldComponent {
  readonly field = input.required<FieldTree<string>>()
  readonly placeholder = input('')
  protected readonly limit = CORE_STATEMENT_MAX_LENGTH
}
