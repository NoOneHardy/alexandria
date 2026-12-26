import {
  Component,
  computed,
  inject,
  input,
  output,
  signal,
  viewChildren
} from '@angular/core'
import {form, FormField} from '@angular/forms/signals'
import type {Question} from '@alexandria/common/question-schema'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import type {QuestionAnswer} from '../../models/question-answer'
import {FormOpenerDirective} from '../../../shared/directives/form-opener.directive'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {validateQuestionText} from '../../validation/validate-question-text'
import {DraftFormComponent} from '../../../shared/components/draft-form/draft-form.component'
import {IdeaQuestionComponent} from '../idea-question/idea-question.component'

const BLOCKING_CHOICE = 'blocking'

@Component({
  selector: 'alx-idea-questions',
  imports: [
    FormOpenerDirective,
    DraftFormComponent,
    FormField,
    IconComponent,
    IdeaQuestionComponent
  ],
  templateUrl: './idea-questions.component.html'
})
export class IdeaQuestionsComponent {
  protected readonly forms = inject(IdeaFormsService)
  readonly questions = input.required<Question[]>()
  // What is still open comes first, and of that what is Blocking.
  protected readonly orderedQuestions = computed(() =>
    this.questions().toSorted(
      (one, other) =>
        Number(one.answer !== null) - Number(other.answer !== null) ||
        Number(other.blocking) - Number(one.blocking)
    )
  )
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
  protected readonly validateText = validateQuestionText
  protected readonly newQuestionKey = computed(() =>
    this.forms.buildRowKey('questions', 'new')
  )
  private readonly shownQuestions = viewChildren(IdeaQuestionComponent)
  protected readonly blockingChoice = BLOCKING_CHOICE
  // The text of a new Question is a draft, and whether it is Blocking, chosen
  // beside it, goes with it.
  protected readonly newQuestionForm = form(signal({blocking: false}))

  protected readonly saveNewQuestion = (text: string): Promise<boolean> =>
    this.addQuestion()({
      text,
      blocking: this.newQuestionForm.blocking().value()
    })

  /**
   * Where the button for an unanswered Blocking Question leads: the form for
   * the answer to the first one.
   */
  openFirstBlockingAnswer(): void {
    this.shownQuestions()
      .find((shown) => {
        const {blocking, answer} = shown.question()
        return blocking && answer === null
      })
      ?.openAnswer()
  }
}
