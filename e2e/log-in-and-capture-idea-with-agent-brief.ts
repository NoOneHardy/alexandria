import type {Page} from '@playwright/test'
import {attachHandOffBrief} from './attach-hand-off-brief.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureGraduatedIdea} from './log-in-and-capture-graduated-idea.ts'
import {randomSuffix} from './random-suffix.ts'

// Answers with the run suffix the Idea's texts end in.
export async function logInAndCaptureIdeaWithAgentBrief(
  page: Page,
  handOffBrief: string
): Promise<string> {
  const run = randomSuffix()
  await logInAndCaptureGraduatedIdea(page, {
    title: `${KETTLE_TITLE} ${run}`,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  await attachHandOffBrief(page, handOffBrief)
  return run
}
