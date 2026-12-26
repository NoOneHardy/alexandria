import type {Page} from '@playwright/test'
import {addAssumption} from '../../e2e/add-assumption.ts'
import {addProblem} from '../../e2e/add-problem.ts'
import {answerQuestion} from '../../e2e/answer-question.ts'
import {askQuestion} from '../../e2e/ask-question.ts'
import {chooseScale} from '../../e2e/choose-scale.ts'
import {KETTLE_ANSWER} from '../../e2e/kettle-answer.ts'
import {KETTLE_ASSUMPTION} from '../../e2e/kettle-assumption.ts'
import {KETTLE_PROBLEM_TITLE} from '../../e2e/kettle-problem-title.ts'
import {KETTLE_QUESTION} from '../../e2e/kettle-question.ts'
import {KETTLE_STATEMENT} from '../../e2e/kettle-statement.ts'
import {KETTLE_TITLE} from '../../e2e/kettle-title.ts'
import {logInAndCaptureExploredIdea} from '../../e2e/log-in-and-capture-explored-idea.ts'
import {logInAndCaptureGraduatedIdea} from '../../e2e/log-in-and-capture-graduated-idea.ts'
import {logInAndCaptureReadyIdea} from '../../e2e/log-in-and-capture-ready-idea.ts'
import {proposeMergeAndChangeIdea} from './propose-merge-and-change-idea.ts'
import type {ComparedContent} from './compared-content.ts'

/** Logs in and brings the app into the states the prototypes show. */
export async function captureComparedContent(
  page: Page
): Promise<ComparedContent> {
  // First, so that these two stand last wherever Ideas are listed.
  await proposeMergeAndChangeIdea(page)

  await logInAndCaptureGraduatedIdea(page, {
    title: `${KETTLE_TITLE} graduated`,
    idea: `${KETTLE_STATEMENT} graduated`,
    problem: `${KETTLE_PROBLEM_TITLE} graduated`
  })
  const graduatedIdea = page.url()

  await logInAndCaptureReadyIdea(page, {
    title: `${KETTLE_TITLE} ready`,
    idea: `${KETTLE_STATEMENT} ready`,
    problem: `${KETTLE_PROBLEM_TITLE} ready`
  })
  const readyIdea = page.url()

  // Like "Holiday Drip" in the prototypes, it has all it needs to be Shaped.
  await logInAndCaptureExploredIdea(page, {
    title: KETTLE_TITLE,
    idea: KETTLE_STATEMENT,
    problem: KETTLE_PROBLEM_TITLE
  })
  await chooseScale(page, 'Small')
  await askQuestion(page, KETTLE_QUESTION)
  await answerQuestion(page, KETTLE_QUESTION, KETTLE_ANSWER)
  await addAssumption(page, KETTLE_ASSUMPTION)
  const exploredIdea = page.url()

  await page.goto('/problems')
  // The first of the list has no Ideas, as in the prototype.
  await addProblem(page, 'Bored on the train')
  await page
    .getByRole('list', {name: 'Problems', exact: true})
    .getByRole('link', {name: KETTLE_PROBLEM_TITLE, exact: true})
    .click()
  await page.waitForURL('**/problems/*')
  const problem = page.url()
  await page.goto('/problems')
  await page
    .getByRole('list', {name: 'Problems', exact: true})
    .getByRole('link', {name: 'Bored on the train', exact: true})
    .click()
  await page.waitForURL('**/problems/*')
  return {
    exploredIdea,
    readyIdea,
    graduatedIdea,
    problem,
    unusedProblem: page.url()
  }
}
