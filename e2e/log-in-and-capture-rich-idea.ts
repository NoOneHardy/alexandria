import type {Page} from '@playwright/test'
import {addRefutedAssumptionOverApi} from './add-refuted-assumption-over-api.ts'
import {changeIdea} from './change-idea.ts'
import {captureReadyIdeaOverApi} from './capture-ready-idea-over-api.ts'
import {KETTLE_ANSWER} from './kettle-answer.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {logInOverApi} from './log-in-over-api.ts'
import {LONG_KETTLE_QUESTION} from './long-kettle-question.ts'
import {openIdeaAtStage} from './open-idea-at-stage.ts'

// A Ready Idea with something in every panel: an answered Blocking Question,
// an open one and a Refuted Assumption with its note.
export async function logInAndCaptureRichIdea(
  page: Page,
  idea: Parameters<typeof captureReadyIdeaOverApi>[1]
): Promise<void> {
  await logInOverApi(page)
  let changed = await captureReadyIdeaOverApi(page, idea)
  changed = await changeIdea(page, changed, 'POST', 'questions', {
    text: KETTLE_QUESTION,
    blocking: true
  })
  const question = changed.questions.find(({text}) => text === KETTLE_QUESTION)
  changed = await changeIdea(
    page,
    changed,
    'PUT',
    `questions/${question?.id ?? ''}/answer`,
    {answer: KETTLE_ANSWER}
  )
  changed = await changeIdea(page, changed, 'POST', 'questions', {
    text: LONG_KETTLE_QUESTION
  })
  changed = await addRefutedAssumptionOverApi(page, changed)
  await openIdeaAtStage(page, changed, 'Ready')
}
