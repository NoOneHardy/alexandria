import {DatePipe} from '@angular/common'
import {Component, input, output} from '@angular/core'
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms'
import {MatButton} from '@angular/material/button'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel
} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {NOTE_TEXT_MAX_LENGTH} from '@alexandria/common/note-text-max-length'
import {ContributionSummaryPipe} from '../../pipes/contribution-summary.pipe'
import {trimmedMaxLength} from '../../validators/trimmed-max-length'

@Component({
  selector: 'alx-idea-contributions',
  imports: [
    ContributionSummaryPipe,
    DatePipe,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    ReactiveFormsModule
  ],
  templateUrl: './idea-contributions.component.html',
  styleUrl: './idea-contributions.component.scss'
})
export class IdeaContributionsComponent {
  readonly contributions = input.required<Contribution[]>()
  readonly noted = output<string>()
  protected readonly noteLimit = NOTE_TEXT_MAX_LENGTH
  protected readonly noteForm = new FormGroup({
    text: new FormControl('', {
      nonNullable: true,
      validators: [
        (control) => Validators.required(control),
        Validators.pattern(/\S/),
        trimmedMaxLength(NOTE_TEXT_MAX_LENGTH)
      ]
    })
  })

  clearNewNote(): void {
    this.noteForm.reset()
  }

  protected addNote(): void {
    if (this.noteForm.invalid) {
      this.noteForm.markAllAsTouched()
      return
    }
    this.noted.emit(this.noteForm.getRawValue().text.trim())
  }
}
