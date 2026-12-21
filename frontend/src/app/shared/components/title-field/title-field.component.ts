import {Component, input} from '@angular/core'
import {type FieldTree, FormField} from '@angular/forms/signals'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel
} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'
import {AutofocusDirective} from '../../directives/autofocus.directive'

// Ideas and Problems are named by a Title the same way when created and when
// renamed, so every one of those forms shares this field.
@Component({
  selector: 'alx-title-field',
  imports: [
    AutofocusDirective,
    FormField,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel
  ],
  templateUrl: './title-field.component.html',
  styleUrl: './title-field.component.scss'
})
export class TitleFieldComponent {
  readonly field = input.required<FieldTree<string>>()
  readonly label = input('Title')
  readonly autofocused = input(false)
  protected readonly limit = TITLE_MAX_LENGTH
}
