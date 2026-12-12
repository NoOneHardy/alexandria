import {Component, input} from '@angular/core'
import {type FormControl, ReactiveFormsModule} from '@angular/forms'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel
} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {TITLE_MAX_LENGTH} from '@alexandria/common/title-max-length'

// The Title is named the same way on Capture an Idea and when renaming, so
// both forms share this field. The parent owns the control and marks it
// `taken` when another Idea holds the Title.
@Component({
  selector: 'alx-title-field',
  imports: [
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    ReactiveFormsModule
  ],
  templateUrl: './title-field.component.html',
  styleUrl: './title-field.component.scss'
})
export class TitleFieldComponent {
  readonly control = input.required<FormControl<string>>()
  protected readonly limit = TITLE_MAX_LENGTH
}
