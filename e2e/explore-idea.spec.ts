import {TITLE_MAX_LENGTH} from '../common/src/title-max-length.ts'
import {expectNoAxeViolations} from './expect-no-axe-violations.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {openRow} from './open-row.ts'
import {expect, test} from '@playwright/test'
import {unlinkProblem} from './unlink-problem.ts'
import {addProblem} from './add-problem.ts'
import {captureIdea} from './capture-idea.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {getMessage} from './get-message.ts'
import {chooseMoveBackOrShelve} from './choose-move-back-or-shelve.ts'

test('a person links a Problem to a Spark, moves it to Explored and back', async ({
  page
}) => {
  const run = randomSuffix()
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  const idea = `${SECOND_KETTLE_STATEMENT} ${run}`
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, idea)
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Problems', exact: true})
    .click()
  await addProblem(page, problem)
  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Ideas', exact: true})
    .click()
  await page.getByRole('link', {name: title, exact: true}).click()

  await expect(
    page
      .getByRole('list', {name: 'Needed for Explored', exact: true})
      .getByRole('listitem')
  ).toHaveText(['Link a Problem'])
  await page
    .getByRole('list', {name: 'Needed for Explored', exact: true})
    .getByRole('button', {name: 'Link a Problem', exact: true})
    .click()
  const problems = page.getByRole('region', {name: 'Problems', exact: true})
  const search = problems.getByRole('searchbox', {
    name: 'Which Problem does it address?',
    exact: true
  })
  await expect(search).toBeFocused()
  await expect(
    page.getByRole('button', {name: 'Move to Explored', exact: true})
  ).toHaveCount(0)

  await search.fill(problem)
  await problems
    .getByRole('button')
    .filter({has: page.getByText(problem, {exact: true})})
    .click()
  await expect(getMessage(page, 'Problem linked')).toBeVisible()
  await expect(search).toBeHidden()
  await page
    .getByRole('button', {name: 'Move to Explored', exact: true})
    .click()
  await expect(
    page.getByText('Current stage: Explored', {exact: true})
  ).toBeVisible()

  await unlinkProblem(page, problem)
  await expect(
    problems.getByRole('button', {name: 'Link a Problem', exact: true})
  ).toBeFocused()
  await expect(
    page.getByText('Current stage: Explored', {exact: true})
  ).toBeVisible()
  await expect(
    page
      .getByRole('list', {name: 'Needed for Shaped', exact: true})
      .getByRole('listitem')
  ).toHaveText([
    'Link a Problem',
    'Choose the Scale',
    'No Blocking Question is open'
  ])

  await chooseMoveBackOrShelve(page, 'Move back to Spark')
  await expect(
    page.getByText('Current stage: Spark', {exact: true})
  ).toBeVisible()
})

test('a Problem with a long word as its Title does not make its Idea scroll sideways on a narrow phone', async ({
  page
}) => {
  const run = randomSuffix()
  const problem = run.padEnd(TITLE_MAX_LENGTH, 'kettle')
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem
  })

  await page.setViewportSize({width: 320, height: 700})
  await page.reload()
  await expect(
    page.getByRole('button', {name: 'Problems', exact: true})
  ).toHaveAccessibleDescription(problem)
  await expectNoSidewaysScroll(page)

  const problems = await openRow(page, 'Problems')
  await expect(
    problems.getByRole('link', {name: problem, exact: true})
  ).toBeVisible()
  await expectNoSidewaysScroll(page)

  await problems.getByRole('link', {name: problem, exact: true}).click()
  await page
    .getByRole('list', {name: '1 Idea', exact: true})
    .getByRole('link', {name: title, exact: true})
    .click()
  await expect(
    page.getByRole('link', {
      name: `Back to the Problem: ${problem}`,
      exact: true
    })
  ).toBeVisible()
  await expectNoSidewaysScroll(page)
  await openRow(page, 'Problems')

  await unlinkProblem(page, problem)
  await problems
    .getByRole('button', {name: 'Link a Problem', exact: true})
    .click()
  await problems
    .getByRole('searchbox', {
      name: 'Which Problem does it address?',
      exact: true
    })
    .fill(problem)
  await expect(
    problems
      .getByRole('button')
      .filter({has: page.getByText(problem, {exact: true})})
  ).toBeVisible()
  await expectNoSidewaysScroll(page)

  await problems.getByRole('searchbox').fill(`Nothing like it ${run}`)
  await expect(
    problems.getByText(
      `No Problem matches “Nothing like it ${run}”. You can add one under Problems.`,
      {exact: true}
    )
  ).toBeVisible()
  await expectNoAxeViolations(page)
  await problems.getByRole('link', {name: 'Problems', exact: true}).click()
  await expect(page).toHaveURL('/problems')
})
