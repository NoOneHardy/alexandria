import {getWayBack} from './get-way-back.ts'
import {getIdeaGroup} from './get-idea-group.ts'
import {expect, type Page} from '@playwright/test'
import {test} from './test.ts'
import {chooseForIdea} from './choose-for-idea.ts'
import {getMessage} from './get-message.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {logInAndCaptureReadyIdea} from './log-in-and-capture-ready-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_REPOSITORY_LINK} from './kettle-repository-link.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'

async function retypeTo(page: Page, ideaType: string): Promise<void> {
  await chooseForIdea(page, 'Change the Idea Type')
  await page.getByRole('radio', {name: ideaType, exact: true}).check()
  await page
    .getByRole('button', {name: 'Change Idea Type', exact: true})
    .click()
  await expect(getMessage(page, `Idea Type is now ${ideaType}`)).toBeVisible()
}

test('a person retypes an Explored Idea to Other and back, and it returns as a Spark with its Problem', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem
  })

  await retypeTo(page, 'Other')
  await expect(
    page.getByText('Current stage: Other', {exact: true})
  ).toBeVisible()
  // eslint-disable-next-line no-restricted-syntax -- no stage may be offered, whatever its name
  await expect(page.getByRole('button', {name: /^Move/})).toHaveCount(0)

  await getWayBack(page).click()
  await getIdeaGroup(page, 'Other').click()
  await expect(
    page
      .getByRole('list', {name: 'Other', exact: true})
      .getByRole('link', {name: title, exact: true})
  ).toBeVisible()
  await expect(
    page
      .getByRole('list', {name: 'Other', exact: true})
      .getByRole('listitem')
      .filter({has: page.getByRole('link', {name: title, exact: true})})
      .getByRole('img', {name: 'Other', exact: true})
  ).toBeVisible()

  await page.getByRole('link', {name: title, exact: true}).click()
  await retypeTo(page, 'Business')
  await expect(
    page.getByText('Current stage: Spark', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('button', {name: 'Problems', exact: true})
  ).toHaveAccessibleDescription(problem)
})

test('a Graduation Link typed on a Ready Idea outlives retyping it to Other and back', async ({
  page
}) => {
  const run = randomSuffix()
  await logInAndCaptureReadyIdea(page, {
    title: `${KETTLE_TITLE} ${run}`,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  const link = page.getByRole('textbox', {
    name: 'Link to where the work continues',
    exact: true
  })
  await link.fill(KETTLE_REPOSITORY_LINK)

  await retypeTo(page, 'Other')
  await expect(link).toBeHidden()
  await retypeTo(page, 'Software')
  for (const stage of ['Explored', 'Shaped', 'Ready']) {
    await page
      .getByRole('button', {name: `Move to ${stage}`, exact: true})
      .click()
  }

  await expect(link).toHaveValue(KETTLE_REPOSITORY_LINK)
})
