import {DatePipe} from '@angular/common'
import {Component, input, signal} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'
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
import {validateNoteText} from '../../validation/validate-note-text'

@Component({
  selector: 'alx-idea-contributions',
  imports: [
    ContributionSummaryPipe,
    DatePipe,
    FormField,
    FormRoot,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel
  ],
  templateUrl: './idea-contributions.component.html',
  styleUrl: './idea-contributions.component.scss'
})
export class IdeaContributionsComponent {
  readonly contributions = input.required<Contribution[]>()
  readonly readOnly = input.required<boolean>()
  readonly addNote = input.required<(text: string) => Promise<boolean>>()
  protected readonly noteLimit = NOTE_TEXT_MAX_LENGTH
  protected readonly noteForm = form(
    signal({text: ''}),
    (note) => {
      validateNoteText(note.text)
    },
    {
      submission: {
        action: async (note) => {
          if (await this.addNote()(note.text().value().trim())) {
            note().reset({text: ''})
          }
        }
      }
    }
  )
}
