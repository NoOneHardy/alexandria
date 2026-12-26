import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  signal,
  viewChild,
  viewChildren
} from '@angular/core'
import {CdkTextareaAutosize} from '@angular/cdk/text-field'
import {type FieldTree, FormField} from '@angular/forms/signals'
import type {EntryDraft} from '@alexandria/common/entry-draft-schema'
import {FieldComponent} from '../../../shared/components/field/field.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {AutofocusDirective} from '../../../shared/directives/autofocus.directive'
import {FieldControlDirective} from '../../../shared/directives/field-control.directive'

// One field per Question or Assumption on Capture an Idea, so long text wraps
// inside its entry instead of turning into a second one. It edits the
// parent's field in place, so the parent's form validates and submits the
// entries like any other field.
@Component({
  selector: 'alx-entry-list',
  imports: [
    AutofocusDirective,
    CdkTextareaAutosize,
    FieldComponent,
    FieldControlDirective,
    FormField,
    IconComponent
  ],
  templateUrl: './entry-list.component.html',
  styleUrl: './entry-list.component.scss'
})
export class EntryListComponent {
  readonly entries = input.required<FieldTree<EntryDraft[]>>()
  readonly noun = input.required<string>()
  readonly article = input.required<'a' | 'an'>()
  readonly limit = input.required<number>()
  readonly placeholder = input('')
  private readonly injector = inject(Injector)
  private readonly fields =
    viewChildren<ElementRef<HTMLTextAreaElement>>('field')
  private readonly addButton = viewChild.required<
    string,
    ElementRef<HTMLElement>
  >('addButton', {read: ElementRef})
  // Where the theme's `field-sizing` isn't known, the CDK sets the height.
  protected readonly growsByItself = CSS.supports('field-sizing', 'content')
  // Only a new entry takes the focus, not those of a list shown again.
  protected readonly addedIndex = signal<number | null>(null)

  protected add(after = this.entries().length - 1): void {
    this.addedIndex.set(after + 1)
    this.entries()().value.update((entries) =>
      entries.toSpliced(after + 1, 0, {text: ''})
    )
  }

  protected remove(index: number): void {
    this.entries()().value.update((entries) => entries.toSpliced(index, 1))
    afterNextRender(
      () => {
        const above = this.fields()[index - 1] ?? this.addButton()
        above.nativeElement.focus()
      },
      {injector: this.injector}
    )
  }

  protected addOrRemoveOnKey(event: KeyboardEvent, index: number): void {
    // Ctrl or Cmd with Enter submits the form.
    if (event.key === 'Enter' && !event.ctrlKey && !event.metaKey) {
      event.preventDefault()
      this.add(index)
    } else if (
      event.key === 'Backspace' &&
      this.entries()().value()[index]?.text === ''
    ) {
      event.preventDefault()
      this.remove(index)
    }
  }

  // Runs before Signal Forms reads the textarea, so the model takes the
  // joined text.
  protected joinLines(field: HTMLTextAreaElement): void {
    if (/[\r\n]/.test(field.value)) {
      field.value = field.value.replace(/\r?\n|\r/g, ' ')
    }
  }
}
