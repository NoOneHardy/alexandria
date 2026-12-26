import type {Page} from '@playwright/test'
import {addAssumption} from '../../e2e/add-assumption.ts'
import {addProblem} from '../../e2e/add-problem.ts'
import {answerQuestion} from '../../e2e/answer-question.ts'
import {askQuestion} from '../../e2e/ask-question.ts'
import {chooseForFirstStep} from '../../e2e/choose-for-first-step.ts'
import {chooseScale} from '../../e2e/choose-scale.ts'
import {KETTLE_ANSWER} from '../../e2e/kettle-answer.ts'
import {KETTLE_ASSUMPTION} from '../../e2e/kettle-assumption.ts'
import {KETTLE_PROPOSAL_REASON} from '../../e2e/kettle-proposal-reason.ts'
import {KETTLE_PROPOSED_STATEMENT} from '../../e2e/kettle-proposed-statement.ts'
import {openRow} from '../../e2e/open-row.ts'
import {proposeCoreStatement} from '../../e2e/propose-core-statement.ts'
import {KETTLE_PROBLEM_TITLE} from '../../e2e/kettle-problem-title.ts'
import {KETTLE_QUESTION} from '../../e2e/kettle-question.ts'
import {KETTLE_STATEMENT} from '../../e2e/kettle-statement.ts'
import {KETTLE_TITLE} from '../../e2e/kettle-title.ts'
import {logInAndCaptureExploredIdea} from '../../e2e/log-in-and-capture-explored-idea.ts'
import {logInAndCaptureGraduatedIdea} from '../../e2e/log-in-and-capture-graduated-idea.ts'
import {logInAndCaptureReadyIdea} from '../../e2e/log-in-and-capture-ready-idea.ts'
import {proposeMergeAndChangeIdea} from './propose-merge-and-change-idea.ts'
import {captureOtherStates} from './capture-other-states.ts'
import type {ComparedContent} from './compared-content.ts'

/** Logs in and brings the app into the states the prototypes show. */
export async function captureComparedContent(
  page: Page
): Promise<ComparedContent> {
  // First, so that these two stand last wherever Ideas are listed.
  const proposed = await proposeMergeAndChangeIdea(page)

  await logInAndCaptureGraduatedIdea(
    page,
    {
      title: `${KETTLE_TITLE} graduated`,
      idea: `${KETTLE_STATEMENT} graduated`,
      problem: `${KETTLE_PROBLEM_TITLE} graduated`
    },
    // As in the prototype: the address below the Building is as wide as its text.
    'https://example.org/pencil'
  )
  const graduatedIdea = page.url()
  await proposeCoreStatement(page, {
    coreStatement: KETTLE_PROPOSED_STATEMENT,
    reason: KETTLE_PROPOSAL_REASON
  })
  await rewriteFirstStep(page)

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

  const other = await captureOtherStates(page)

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
    ...other,
    exploredIdea,
    readyIdea,
    graduatedIdea,
    ...proposed,
    problem,
    unusedProblem: page.url()
  }
}

// The Hand-off Brief then says what changed on the Idea since Graduation.
async function rewriteFirstStep(page: Page): Promise<void> {
  const row = await openRow(page, 'First Step')
  await chooseForFirstStep(page, 'Rewrite')
  await row
    .getByRole('textbox', {name: 'First Step', exact: true})
    .fill('Ask ten tea drinkers how they take their tea')
  await row.getByRole('button', {name: 'Save First Step', exact: true}).click()
  await page.getByText('Changed on the Idea since').waitFor()
}
