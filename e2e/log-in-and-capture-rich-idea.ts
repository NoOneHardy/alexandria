import type {Page} from '@playwright/test'
import {addAssumption} from './add-assumption.ts'
import {answerQuestion} from './answer-question.ts'
import {askQuestion} from './ask-question.ts'
import {markAssumption} from './mark-assumption.ts'
import {KETTLE_ANSWER} from './kettle-answer.ts'
import {KETTLE_ASSUMPTION} from './kettle-assumption.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_REFUTING_NOTE} from './kettle-refuting-note.ts'
import {logInAndCaptureReadyIdea} from './log-in-and-capture-ready-idea.ts'
import {LONG_KETTLE_QUESTION} from './long-kettle-question.ts'

// A Ready Idea with something in every panel: an answered Blocking Question,
// an open one and a Refuted Assumption with its note.
export async function logInAndCaptureRichIdea(
  page: Page,
  idea: Parameters<typeof logInAndCaptureReadyIdea>[1]
): Promise<void> {
  await logInAndCaptureReadyIdea(page, idea)
  await askQuestion(page, KETTLE_QUESTION, {blocking: true})
  await answerQuestion(page, KETTLE_QUESTION, KETTLE_ANSWER)
  await askQuestion(page, LONG_KETTLE_QUESTION)
  await addAssumption(page, KETTLE_ASSUMPTION)
  await markAssumption(page, KETTLE_ASSUMPTION, 'Refuted', KETTLE_REFUTING_NOTE)
}
