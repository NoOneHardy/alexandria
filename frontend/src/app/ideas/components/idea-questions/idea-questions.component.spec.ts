import {type ComponentFixture, TestBed} from '@angular/core/testing'
import type {Question} from '@alexandria/common/question-schema'
import {beforeEach, describe, expect, it} from 'vitest'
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

interface QuestionsPanel {
  isEditing: (question: Question, part: 'text' | 'answer') => boolean
}

describe('IdeaQuestionsComponent', () => {
  let fixture: ComponentFixture<IdeaQuestionsComponent>
  let panel: QuestionsPanel

  beforeEach(() => {
    fixture = TestBed.createComponent(IdeaQuestionsComponent)
    fixture.componentRef.setInput('readOnly', false)
    for (const save of ['addQuestion', 'editQuestion', 'answerQuestion']) {
      fixture.componentRef.setInput(save, () => Promise.resolve(true))
    }
    panel = fixture.componentInstance as unknown as QuestionsPanel
  })

  it('opens the answer of the first Blocking Question without one', async () => {
    const questions = [OPEN, ANSWERED_BLOCKING, OPEN_BLOCKING]
    fixture.componentRef.setInput('questions', questions)
    await fixture.whenStable()

    fixture.componentInstance.focusFirstOpenBlockingQuestion()

    expect(
      questions.filter((question) => panel.isEditing(question, 'answer'))
    ).toEqual([OPEN_BLOCKING])
  })

  it('opens no answer when every Blocking Question has one', async () => {
    const questions = [OPEN, ANSWERED_BLOCKING]
    fixture.componentRef.setInput('questions', questions)
    await fixture.whenStable()

    fixture.componentInstance.focusFirstOpenBlockingQuestion()

    expect(
      questions.filter((question) => panel.isEditing(question, 'answer'))
    ).toEqual([])
  })
})
