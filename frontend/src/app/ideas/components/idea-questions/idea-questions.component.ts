import {DOCUMENT} from '@angular/common'
import {
  Component,
  type ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  output,
  signal,
  viewChild
} from '@angular/core'
import {
  form,
  FormField,
  FormRoot,
  type SchemaPath
} from '@angular/forms/signals'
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
import {AutofocusDirective} from '../../../shared/directives/autofocus.directive'
import type {QuestionAnswer} from '../../models/question-answer'
import {validateQuestionAnswer} from '../../validation/validate-question-answer'
import {validateQuestionText} from '../../validation/validate-question-text'

type QuestionPart = 'text' | 'answer'

@Component({
  selector: 'alx-idea-questions',
  imports: [
    AutofocusDirective,
    FormField,
    FormRoot,
    MatButton,
    MatCheckbox,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel
  ],
  templateUrl: './idea-questions.component.html',
  styleUrl: './idea-questions.component.scss'
})
export class IdeaQuestionsComponent {
  readonly questions = input.required<Question[]>()
  readonly readOnly = input.required<boolean>()
  readonly addQuestion =
    input.required<
      (question: Pick<Question, 'text' | 'blocking'>) => Promise<boolean>
    >()
  readonly editQuestion =
    input.required<
      (question: Pick<Question, 'id' | 'text'>) => Promise<boolean>
    >()
  readonly answerQuestion =
    input.required<(answer: QuestionAnswer) => Promise<boolean>>()
  readonly reopened = output<string>()
  readonly blockingChanged = output<Pick<Question, 'id' | 'blocking'>>()
  protected readonly textLimit = QUESTION_TEXT_MAX_LENGTH
  protected readonly answerLimit = QUESTION_ANSWER_MAX_LENGTH
  private readonly editing = signal<{
    questionId: string
    part: QuestionPart
  } | null>(null)
  private readonly document = inject(DOCUMENT)
  private readonly injector = inject(Injector)
  private readonly heading =
    viewChild.required<ElementRef<HTMLHeadingElement>>('heading')
  private unsavedBlockingBox: MatCheckbox | null = null
  protected readonly newQuestionForm = form(
    signal({text: '', blocking: false}),
    (question) => {
      validateQuestionText(question.text)
    },
    {
      submission: {
        action: async (question) => {
          const {text, blocking} = question().value()
          if (await this.addQuestion()({text: text.trim(), blocking})) {
            question().reset({text: '', blocking: false})
          }
        }
      }
    }
  )
  protected readonly draftForms = {
    text: this.createDraftForm(validateQuestionText, (id, text) =>
      this.editQuestion()({id, text})
    ),
    answer: this.createDraftForm(validateQuestionAnswer, (id, answer) =>
      this.answerQuestion()({id, answer})
    )
  }

  // Where the button for an unanswered Blocking Question leads: the answer
  // field of the first one takes the focus as it opens.
  focusFirstOpenBlockingQuestion(): void {
    const question = this.questions().find(
      ({blocking, answer}) => blocking && answer === null
    )
    if (question === undefined) this.heading().nativeElement.focus()
    else this.openEditor(question, 'answer')
  }

  // A refused change leaves the questions input as it was, so the binding
  // never resets the box the person ticked.
  undoBlockingChange(): void {
    if (this.unsavedBlockingBox === null) return
    this.unsavedBlockingBox.checked = !this.unsavedBlockingBox.checked
    this.unsavedBlockingBox = null
  }

  protected closeEditor(): void {
    const editing = this.editing()
    if (editing === null) return
    this.editing.set(null)
    this.focusAfterRender(editing.questionId, editing.part)
  }

  protected buildButtonId(questionId: string, part: QuestionPart): string {
    return `question-${questionId}-${part}`
  }

  protected isEditing(question: Question, part: QuestionPart): boolean {
    const editing = this.editing()
    return (
      !this.readOnly() &&
      editing?.questionId === question.id &&
      editing.part === part
    )
  }

  protected openEditor(question: Question, part: QuestionPart): void {
    this.draftForms[part]().reset({
      draft: part === 'text' ? question.text : (question.answer ?? '')
    })
    this.editing.set({questionId: question.id, part})
  }

  // The Reopen button disappears with the answer, so focus moves on to the
  // Answer button that stays.
  protected reopen(question: Question): void {
    this.reopened.emit(question.id)
    this.focusAfterRender(question.id, 'answer')
  }

  private focusAfterRender(questionId: string, part: QuestionPart): void {
    afterNextRender(
      () =>
        this.document
          .getElementById(this.buildButtonId(questionId, part))
          ?.focus(),
      {injector: this.injector}
    )
  }

  protected changeBlocking(question: Question, change: MatCheckboxChange) {
    this.unsavedBlockingBox = change.source
    this.blockingChanged.emit({id: question.id, blocking: change.checked})
  }

  private createDraftForm(
    validateDraft: (path: SchemaPath<string>) => void,
    saveDraft: (questionId: string, draft: string) => Promise<boolean>
  ) {
    return form(
      signal({draft: ''}),
      (draft) => {
        validateDraft(draft.draft)
      },
      {
        submission: {
          action: async (draft) => {
            const questionId = this.editing()?.questionId
            if (questionId === undefined) return
            if (await saveDraft(questionId, draft.draft().value().trim())) {
              this.closeEditor()
            }
          }
        }
      }
    )
  }
}
