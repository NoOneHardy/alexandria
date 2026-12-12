import {DOCUMENT} from '@angular/common'
import {
  Component,
  Injector,
  afterNextRender,
  inject,
  input,
  output,
  signal
} from '@angular/core'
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
import {MatRadioButton, MatRadioGroup} from '@angular/material/radio'
import {ASSUMPTION_NOTE_MAX_LENGTH} from '@alexandria/common/assumption-note-max-length'
import type {Assumption} from '@alexandria/common/assumption-schema'
import {
  type AssumptionState,
  assumptionStateSchema
} from '@alexandria/common/assumption-state-schema'
import {ASSUMPTION_TEXT_MAX_LENGTH} from '@alexandria/common/assumption-text-max-length'
import type {SetAssumptionState} from '@alexandria/common/set-assumption-state-schema'
import {AutofocusDirective} from '../../directives/autofocus.directive'
import {ASSUMPTION_STATE_LABELS} from '@alexandria/common/assumption-state-labels'

type AssumptionPart = 'text' | 'state'

function createTextControl(): FormControl<string> {
  return new FormControl('', {
    nonNullable: true,
    validators: [
      (control) => Validators.required(control),
      Validators.pattern(/\S/),
      Validators.maxLength(ASSUMPTION_TEXT_MAX_LENGTH)
    ]
  })
}

@Component({
  selector: 'alx-idea-assumptions',
  imports: [
    AutofocusDirective,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    MatRadioButton,
    MatRadioGroup,
    ReactiveFormsModule
  ],
  templateUrl: './idea-assumptions.component.html',
  styleUrl: './idea-assumptions.component.scss'
})
export class IdeaAssumptionsComponent {
  readonly assumptions = input.required<Assumption[]>()
  readonly added = output<string>()
  readonly edited = output<Pick<Assumption, 'id' | 'text'>>()
  readonly stateChanged =
    output<Pick<SetAssumptionState, 'assumptionId' | 'state' | 'note'>>()
  protected readonly textLimit = ASSUMPTION_TEXT_MAX_LENGTH
  protected readonly noteLimit = ASSUMPTION_NOTE_MAX_LENGTH
  protected readonly states = assumptionStateSchema.options
  protected readonly stateLabels = ASSUMPTION_STATE_LABELS
  private readonly editing = signal<{
    assumptionId: string
    part: AssumptionPart
  } | null>(null)
  private readonly document = inject(DOCUMENT)
  private readonly injector = inject(Injector)
  protected readonly newAssumptionForm = new FormGroup({
    text: createTextControl()
  })
  protected readonly textForm = new FormGroup({text: createTextControl()})
  protected readonly stateForm = new FormGroup({
    state: new FormControl<AssumptionState>('untested', {nonNullable: true}),
    note: new FormControl('', {
      nonNullable: true,
      validators: [Validators.maxLength(ASSUMPTION_NOTE_MAX_LENGTH)]
    })
  })

  clearNewAssumption(): void {
    this.newAssumptionForm.reset()
  }

  closeEditor(): void {
    const editing = this.editing()
    if (editing === null) return
    this.editing.set(null)
    afterNextRender(
      () =>
        this.document
          .getElementById(this.buttonId(editing.assumptionId, editing.part))
          ?.focus(),
      {injector: this.injector}
    )
  }

  protected buttonId(assumptionId: string, part: AssumptionPart): string {
    return `assumption-${assumptionId}-${part}`
  }

  protected isEditing(assumption: Assumption, part?: AssumptionPart): boolean {
    const editing = this.editing()
    return (
      editing?.assumptionId === assumption.id &&
      (part === undefined || editing.part === part)
    )
  }

  protected openEditor(assumption: Assumption, part: AssumptionPart): void {
    if (part === 'text') this.textForm.reset({text: assumption.text})
    else {
      this.stateForm.reset({
        state: assumption.state,
        note: assumption.note ?? ''
      })
    }
    this.editing.set({assumptionId: assumption.id, part})
  }

  protected add(): void {
    if (this.newAssumptionForm.invalid) {
      this.newAssumptionForm.markAllAsTouched()
      return
    }
    this.added.emit(this.newAssumptionForm.getRawValue().text.trim())
  }

  protected saveText(assumption: Assumption): void {
    if (this.textForm.invalid) {
      this.textForm.markAllAsTouched()
      return
    }
    this.edited.emit({
      id: assumption.id,
      text: this.textForm.getRawValue().text.trim()
    })
  }

  protected saveState(assumption: Assumption): void {
    if (this.stateForm.invalid) {
      this.stateForm.markAllAsTouched()
      return
    }
    const {state, note} = this.stateForm.getRawValue()
    const trimmedNote = note.trim()
    this.stateChanged.emit({
      assumptionId: assumption.id,
      state,
      ...(trimmedNote === '' ? {} : {note: trimmedNote})
    })
  }
}
