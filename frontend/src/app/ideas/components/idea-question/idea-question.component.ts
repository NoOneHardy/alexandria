import {Component, computed, inject, input, output} from '@angular/core'
import {MatButton, MatIconButton} from '@angular/material/button'
import {MatMenu, MatMenuItem, MatMenuTrigger} from '@angular/material/menu'
import {QUESTION_ANSWER_MAX_LENGTH} from '@alexandria/common/question-answer-max-length'
import type {Question} from '@alexandria/common/question-schema'
import {QUESTION_TEXT_MAX_LENGTH} from '@alexandria/common/question-text-max-length'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {LongTextComponent} from '../../../shared/components/long-text/long-text.component'
import {MenuFocusDirective} from '../../../shared/directives/menu-focus.directive'
import type {QuestionAnswer} from '../../models/question-answer'
import {FormOpenerDirective} from '../../directives/form-opener.directive'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {validateQuestionAnswer} from '../../validation/validate-question-answer'
import {validateQuestionText} from '../../validation/validate-question-text'
import {IdeaDraftFormComponent} from '../idea-draft-form/idea-draft-form.component'

/** One Question of an Idea, with its answer and what can be changed on it. */
@Component({
  selector: 'alx-idea-question',
  imports: [
    FormOpenerDirective,
    IdeaDraftFormComponent,
    IconComponent,
    LongTextComponent,
    MatButton,
    MatIconButton,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    MenuFocusDirective
  ],
  templateUrl: './idea-question.component.html',
  styleUrl: './idea-question.component.scss'
})
export class IdeaQuestionComponent {
  protected readonly forms = inject(IdeaFormsService)
  readonly question = input.required<Question>()
  readonly readOnly = input.required<boolean>()
  readonly editQuestion =
    input.required<
      (question: Pick<Question, 'id' | 'text'>) => Promise<boolean>
    >()
  readonly answerQuestion =
    input.required<(answer: QuestionAnswer) => Promise<boolean>>()
  readonly reopened = output()
  readonly blockingChanged = output<boolean>()
  protected readonly textLimit = QUESTION_TEXT_MAX_LENGTH
  protected readonly answerLimit = QUESTION_ANSWER_MAX_LENGTH
  protected readonly validateText = validateQuestionText
  protected readonly validateAnswer = validateQuestionAnswer
  protected readonly textKey = computed(() =>
    this.forms.buildRowKey('questions', this.question().id, 'text')
  )
  protected readonly answerKey = computed(() =>
    this.forms.buildRowKey('questions', this.question().id, 'answer')
  )
  protected readonly moreButtonId = computed(
    () => `more-for-question-${this.question().id}`
  )

  protected readonly saveText = (text: string): Promise<boolean> =>
    this.editQuestion()({id: this.question().id, text})

  protected readonly saveAnswer = (answer: string): Promise<boolean> =>
    this.answerQuestion()({id: this.question().id, answer})

  /** Opens the form for the answer, where the focus then goes. */
  openAnswer(): void {
    this.forms.open(this.answerKey())
  }
}
