import type {Signal} from '@angular/core'
import {type ComponentFixture, TestBed} from '@angular/core/testing'
import type {Question} from '@alexandria/common/question-schema'
import {provideRouter} from '@angular/router'
import {beforeEach, describe, expect, it} from 'vitest'
import {ideaFormsProviders} from '../../services/idea-forms-providers'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {IdeaQuestionsComponent} from './idea-questions.component'

const OPEN: Question = {
  id: 'open',
  text: 'Does it whistle?',
  blocking: false,
  answer: null
}
const ANSWERED_BLOCKING: Question = {
  id: 'answered-blocking',
  text: 'Who shares a kettle?',
  blocking: true,
  answer: 'Flatmates'
}
const OPEN_BLOCKING: Question = {
  id: 'open-blocking',
  text: 'Who pays for it?',
  blocking: true,
  answer: null
}

interface IdeaQuestions {
  orderedQuestions: Signal<Question[]>
}

describe('IdeaQuestionsComponent', () => {
  let fixture: ComponentFixture<IdeaQuestionsComponent>
  let forms: IdeaFormsService

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [ideaFormsProviders, provideRouter([])]
    })
    forms = TestBed.inject(IdeaFormsService)
    forms.startOverFor('kettle')
    fixture = TestBed.createComponent(IdeaQuestionsComponent)
    fixture.componentRef.setInput('readOnly', false)
    for (const save of ['addQuestion', 'editQuestion', 'answerQuestion']) {
      fixture.componentRef.setInput(save, () => Promise.resolve(true))
    }
  })

  function listOpenAnswers(questions: Question[]): Question[] {
    return questions.filter(({id}) =>
      forms.isOpen(forms.buildRowKey('questions', id, 'answer'))
    )
  }

  it('lists what is still open first, and of that what is Blocking', () => {
    fixture.componentRef.setInput('questions', [
      ANSWERED_BLOCKING,
      OPEN,
      OPEN_BLOCKING
    ])

    const {orderedQuestions} =
      fixture.componentInstance as unknown as IdeaQuestions
    expect(orderedQuestions()).toEqual([OPEN_BLOCKING, OPEN, ANSWERED_BLOCKING])
  })

  it('has no answer open until one is asked for', async () => {
    const questions = [OPEN, ANSWERED_BLOCKING, OPEN_BLOCKING]
    fixture.componentRef.setInput('questions', questions)
    await fixture.whenStable()

    expect(listOpenAnswers(questions)).toEqual([])
  })

  it('opens the answer of the first Blocking Question without one', async () => {
    const questions = [OPEN, ANSWERED_BLOCKING, OPEN_BLOCKING]
    fixture.componentRef.setInput('questions', questions)
    await fixture.whenStable()

    fixture.componentInstance.openFirstBlockingAnswer()

    expect(listOpenAnswers(questions)).toEqual([OPEN_BLOCKING])
  })

  it('opens no answer when every Blocking Question has one', async () => {
    const questions = [OPEN, ANSWERED_BLOCKING]
    fixture.componentRef.setInput('questions', questions)
    await fixture.whenStable()

    fixture.componentInstance.openFirstBlockingAnswer()

    expect(listOpenAnswers(questions)).toEqual([])
  })
})
