import {Component, input, output, signal} from '@angular/core'
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms'
import {MatButton} from '@angular/material/button'
import {MatCheckbox, type MatCheckboxChange} from '@angular/material/checkbox'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel
} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {QUESTION_ANSWER_MAX_LENGTH} from '@alexandria/common/question-answer-max-length'
import type {Question} from '@alexandria/common/question-schema'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import {AutofocusDirective} from '../../directives/autofocus.directive'

type QuestionPart = 'text' | 'answer'

function createDraftForm(maxLength: number) {
  return new FormGroup({draft: createDraftControl(maxLength)})
}

function createDraftControl(maxLength: number): FormControl<string> {
  return new FormControl('', {
    nonNullable: true,
    validators: [
      (control) => Validators.required(control),
      Validators.pattern(/\S/),
      Validators.maxLength(maxLength)
    ]
  })
}

@Component({
  selector: 'alx-idea-questions',
  imports: [
    AutofocusDirective,
    MatButton,
    MatCheckbox,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    ReactiveFormsModule
  ],
  templateUrl: './idea-questions.component.html'
})
export class IdeaQuestionsComponent {
  readonly questions = input.required<Question[]>()
  readonly added = output<Pick<Question, 'text' | 'blocking'>>()
  readonly edited = output<Pick<Question, 'id' | 'text'>>()
  readonly answered = output<{id: string; answer: string}>()
  readonly reopened = output<string>()
  readonly blockingChanged = output<Pick<Question, 'id' | 'blocking'>>()
  protected readonly textLimit = QUESTION_TEXT_MAX_LENGTH
  protected readonly answerLimit = QUESTION_ANSWER_MAX_LENGTH
  protected readonly editing = signal<{
    questionId: string
    part: QuestionPart
  } | null>(null)
  protected readonly returnFocusTo = signal<string | null>(null)
  protected readonly newQuestionForm = new FormGroup({
    text: createDraftControl(this.textLimit),
    blocking: new FormControl(false, {nonNullable: true})
  })
  protected readonly draftForms = {
    text: createDraftForm(this.textLimit),
    answer: createDraftForm(this.answerLimit)
  }

  clearNewQuestion(): void {
    this.newQuestionForm.reset()
  }

  closeEditor(): void {
    const editing = this.editing()
    if (editing === null) return
    this.returnFocusTo.set(`${editing.questionId}-${editing.part}`)
    this.editing.set(null)
  }

  protected isEditing(question: Question, part: QuestionPart): boolean {
    const editing = this.editing()
    return editing?.questionId === question.id && editing.part === part
  }

  protected openEditor(question: Question, part: QuestionPart): void {
    this.draftForms[part].reset({
      draft: part === 'text' ? question.text : (question.answer ?? '')
    })
    this.returnFocusTo.set(null)
    this.editing.set({questionId: question.id, part})
  }

  protected add(): void {
    const {text, blocking} = this.newQuestionForm.getRawValue()
    if (this.newQuestionForm.invalid) {
      this.newQuestionForm.markAllAsTouched()
      return
    }
    this.added.emit({text: text.trim(), blocking})
  }

  protected saveDraft(question: Question, part: QuestionPart): void {
    const form = this.draftForms[part]
    if (form.invalid) {
      form.markAllAsTouched()
      return
    }
    const value = form.getRawValue().draft.trim()
    if (part === 'text') this.edited.emit({id: question.id, text: value})
    else this.answered.emit({id: question.id, answer: value})
  }

  protected changeBlocking(question: Question, change: MatCheckboxChange) {
    this.blockingChanged.emit({id: question.id, blocking: change.checked})
  }
}
