import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  viewChild,
  viewChildren
} from '@angular/core'
import {CdkTextareaAutosize} from '@angular/cdk/text-field'
import {toObservable, toSignal} from '@angular/core/rxjs-interop'
import {
  FormArray,
  FormControl,
  ReactiveFormsModule,
  Validators
} from '@angular/forms'
import {MatButton, MatIconButton} from '@angular/material/button'
import {map, startWith, switchMap} from 'rxjs'
import {AutofocusDirective} from '../../directives/autofocus.directive'

function createEntryControl(maxLength: number): FormControl<string> {
  return new FormControl('', {
    nonNullable: true,
    validators: [Validators.maxLength(maxLength)]
  })
}

// One field per Question or Assumption on Capture an Idea, so long text wraps
// inside its entry instead of turning into a second one. It edits the
// parent's FormArray in place, so the parent's form validates and submits the
// entries like any other control.
@Component({
  selector: 'alx-entry-list',
  imports: [
    AutofocusDirective,
    CdkTextareaAutosize,
    MatButton,
    MatIconButton,
    ReactiveFormsModule
  ],
  templateUrl: './entry-list.component.html',
  styleUrl: './entry-list.component.scss'
})
export class EntryListComponent {
  readonly entries = input.required<FormArray<FormControl<string>>>()
  readonly noun = input.required<string>()
  readonly article = input.required<'a' | 'an'>()
  readonly prefix = input.required<string>()
  readonly limit = input.required<number>()
  readonly placeholder = input('')
  private readonly injector = inject(Injector)
  private readonly fields =
    viewChildren<ElementRef<HTMLTextAreaElement>>('field')
  private readonly addButton = viewChild.required<
    string,
    ElementRef<HTMLElement>
  >('addButton', {read: ElementRef})
  protected readonly hintId = `entry-hint-${crypto.randomUUID()}`
  private readonly values = toSignal(
    toObservable(this.entries).pipe(
      switchMap((entries) =>
        entries.valueChanges.pipe(
          startWith(entries.getRawValue()),
          map(() => entries.getRawValue())
        )
      )
    ),
    {initialValue: []}
  )
  protected readonly longest = computed(() =>
    this.values().reduce((most, text) => Math.max(most, text.length), 0)
  )
  protected readonly overLimit = computed(() => this.longest() > this.limit())

  protected add(after = this.entries().length - 1): void {
    this.entries().insert(after + 1, createEntryControl(this.limit()))
  }

  protected remove(index: number): void {
    this.entries().removeAt(index)
    afterNextRender(
      () => {
        const above = this.fields()[index - 1] ?? this.addButton()
        above.nativeElement.focus()
      },
      {injector: this.injector}
    )
  }

  protected addOrRemoveOnKey(event: KeyboardEvent, index: number): void {
    if (event.key === 'Enter') {
      event.preventDefault()
      this.add(index)
    } else if (
      event.key === 'Backspace' &&
      this.entries().at(index).value === ''
    ) {
      event.preventDefault()
      this.remove(index)
    }
  }

  protected joinLines(control: FormControl<string>): void {
    if (/[\r\n]/.test(control.value)) {
      control.setValue(control.value.replace(/\r?\n|\r/g, ' '))
    }
  }
}
