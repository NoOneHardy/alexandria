import {
  afterNextRender,
  Component,
  computed,
  effect,
  type ElementRef,
  inject,
  Injector,
  input,
  model,
  type OnInit,
  signal,
  untracked,
  viewChild
} from '@angular/core'
import {
  form,
  FormField,
  FormRoot,
  type SchemaPath
} from '@angular/forms/signals'
import {FieldComponent} from '../field/field.component'
import {FieldControlDirective} from '../../directives/field-control.directive'
import {DraftService} from '../../services/draft.service'
import {MessageService} from '../../services/message.service'
import {OpenFormDirective} from '../../directives/open-form.directive'
import {FormsService} from '../../services/forms.service'
import {SaveRefusalComponent} from '../save-refusal/save-refusal.component'

const CHOICE_KEY_SUFFIX = '#choice'

/**
 * A form for one text of an Idea or a Problem, which stands where its result will stand
 * while `FormsService` has its `formKey` open. What is typed is kept as a
 * draft until it is saved: Escape closes the form and keeps the draft, Cancel
 * discards it and offers Undo. What else the form asks, such as whether a
 * Question is Blocking, is put inside it and bound to `choice`, which is kept
 * and discarded with the text.
 */
@Component({
  selector: 'alx-draft-form',
  imports: [
    FieldComponent,
    FieldControlDirective,
    FormField,
    FormRoot,
    SaveRefusalComponent,
    OpenFormDirective
  ],
  templateUrl: './draft-form.component.html',
  styleUrl: './draft-form.component.scss'
})
export class DraftFormComponent implements OnInit {
  private readonly drafts = inject(DraftService)
  private readonly forms = inject(FormsService)
  private readonly messages = inject(MessageService)
  private readonly injector = inject(Injector)
  /** Names the form among all forms of all records, starting with the ID of its record. */
  readonly formKey = input.required<string>()
  readonly label = input.required<string>()
  readonly saveLabel = input.required<string>()
  readonly limit = input.required<number>()
  readonly validateText = input.required<(text: SchemaPath<string>) => void>()
  /** Resolves to whether the text was saved. */
  readonly save = input.required<(text: string) => Promise<boolean>>()
  /** The text as it is saved now, which the form starts from. */
  readonly savedText = input('')
  /** What is chosen beside the text; the caller shows the control for it. */
  readonly choice = model('')
  /** The choice as it is saved now, or the one a new entry starts with. */
  readonly savedChoice = input('')
  readonly hint = input('')
  readonly multiline = input(true)
  /** Whether saving is the way on, unlike rejecting a Proposal. */
  readonly leads = input(true)
  private readonly field =
    viewChild<ElementRef<HTMLInputElement | HTMLTextAreaElement>>('field')
  // Built on first use: the inputs it reads aren't bound before.
  protected readonly draftForm = computed(() =>
    untracked(() => this.buildForm())
  )
  // Whether the form opened with a text that was typed earlier.
  protected readonly restored = computed(() =>
    untracked(() => {
      const draft = this.drafts.read(this.formKey())
      return draft !== null && draft !== this.savedText() && draft.trim() !== ''
    })
  )
  protected readonly shownHint = computed(() =>
    [this.restored() ? 'This is what you wrote earlier.' : '', this.hint()]
      .join(' ')
      .trim()
  )

  /** What is typed while it is refused, for a way out that stands beside the reason. */
  readonly refusedText = computed(() => {
    const text = this.draftForm().text()
    return text.touched() && text.invalid() ? text.value().trim() : null
  })

  constructor() {
    effect(() => {
      const text = this.draftForm().text().value()
      untracked(() => {
        this.keepOrDiscard(this.formKey(), text, this.savedText())
      })
    })
    effect(() => {
      const choice = this.choice()
      untracked(() => {
        this.keepOrDiscard(this.choiceKey(), choice, this.savedChoice())
      })
    })
    afterNextRender(() => {
      this.focusField()
    })
  }

  focusField(): void {
    const field = this.field()?.nativeElement
    if (field === undefined) return
    field.focus()
    field.setSelectionRange(field.value.length, field.value.length)
  }

  ngOnInit(): void {
    this.choice.set(this.drafts.read(this.choiceKey()) ?? this.savedChoice())
  }

  protected cancel(): void {
    const formKey = this.formKey()
    const choiceKey = this.choiceKey()
    const text = this.draftForm().text().value()
    const choice = this.choice()
    const openerId = this.forms.findOpenerId(formKey)
    const discardsText = text !== this.savedText() && text.trim() !== ''
    this.discardDraft()
    this.forms.close(formKey)
    if (!discardsText) return
    this.messages.show({
      text: 'Text discarded',
      undo: {
        run: () => {
          this.drafts.keep(formKey, text)
          this.drafts.keep(choiceKey, choice)
          this.forms.open(formKey, openerId)
          return Promise.resolve(true)
        },
        undoneText: 'Your text is back'
      }
    })
  }

  protected focusRefusedField(): void {
    if (this.draftForm().text().invalid()) this.focusField()
  }

  protected submitFromKeyboard(formElement: HTMLFormElement): void {
    formElement.requestSubmit()
  }

  private choiceKey(): string {
    return this.formKey() + CHOICE_KEY_SUFFIX
  }

  private keepOrDiscard(key: string, value: string, saved: string): void {
    if (value === saved) this.drafts.discard(key)
    else this.drafts.keep(key, value)
  }

  private discardDraft(): void {
    this.drafts.discard(this.formKey())
    this.drafts.discard(this.choiceKey())
  }

  private buildForm() {
    const formKey = this.formKey()
    return form(
      signal({text: this.drafts.read(formKey) ?? this.savedText()}),
      (draft) => {
        this.validateText()(draft.text)
      },
      {
        injector: this.injector,
        submission: {
          action: async (draft) => {
            const text = draft.text().value().trim()
            const saved = await this.forms.sendFrom(formKey, () =>
              this.save()(text)
            )
            if (!saved) {
              // A refusal of the text itself, such as a taken Title.
              this.focusRefusedField()
              return
            }
            this.discardDraft()
            this.forms.close(formKey)
          }
        }
      }
    )
  }
}
