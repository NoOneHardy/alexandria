import {
  Component,
  computed,
  type ElementRef,
  inject,
  input,
  signal,
  viewChildren
} from '@angular/core'
import {MatButton} from '@angular/material/button'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {NOTE_TEXT_MAX_LENGTH} from '@alexandria/common/note-text-max-length'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {LongTextComponent} from '../../../shared/components/long-text/long-text.component'
import {FormOpenerDirective} from '../../directives/form-opener.directive'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {listNotes} from '../../services/list-notes'
import {pageEntries} from '../../services/page-entries'
import {validateNoteText} from '../../validation/validate-note-text'
import {ContributionOriginComponent} from '../contribution-origin/contribution-origin.component'
import {IdeaDraftFormComponent} from '../idea-draft-form/idea-draft-form.component'

const FIRST_SHOWN_COUNT = 3
const PAGE_SIZE = 10

@Component({
  selector: 'alx-idea-notes',
  imports: [
    ContributionOriginComponent,
    FormOpenerDirective,
    IconComponent,
    IdeaDraftFormComponent,
    LongTextComponent,
    MatButton
  ],
  templateUrl: './idea-notes.component.html',
  host: {class: 'alx-entries'}
})
export class IdeaNotesComponent {
  protected readonly forms = inject(IdeaFormsService)
  readonly contributions = input.required<Contribution[]>()
  readonly readOnly = input.required<boolean>()
  readonly addNote = input.required<(text: string) => Promise<boolean>>()
  protected readonly textLimit = NOTE_TEXT_MAX_LENGTH
  protected readonly validateText = validateNoteText
  protected readonly formKey = computed(() =>
    this.forms.buildRowKey('notes', 'new')
  )
  private readonly entries = viewChildren<ElementRef<HTMLElement>>('entry')
  private readonly notes = computed(() => listNotes(this.contributions()))
  private readonly pages = pageEntries(
    this.notes,
    this.entries,
    signal(FIRST_SHOWN_COUNT),
    PAGE_SIZE
  )
  protected readonly nextCount = this.pages.nextCount
  protected readonly showOlder = this.pages.showOlder
  // Notes are only ever added, so counted from the oldest one each keeps its
  // number, and with it what the person has opened in it.
  protected readonly shownNotes = computed(() =>
    this.pages
      .shownEntries()
      .map((note, index) => ({note, number: this.notes().length - index}))
  )
}
