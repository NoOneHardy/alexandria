import {getIdeaGroup} from './get-idea-group.ts'
import {expect, test} from '@playwright/test'
import {KETTLE_PROBLEM} from './kettle-problem.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_REPOSITORY_LINK} from './kettle-repository-link.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureGraduatedIdea} from './log-in-and-capture-graduated-idea.ts'
import {renameShownIdea} from './rename-shown-idea.ts'
import {logInAndCaptureReadyIdea} from './log-in-and-capture-ready-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {chooseMoveBackOrShelve} from './choose-move-back-or-shelve.ts'

test('a person copies the Hand-off Brief of a Ready Idea without giving a link', async ({
  page,
  context
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const run = randomSuffix()
  await logInAndCaptureReadyIdea(page, {
    title: `${KETTLE_TITLE} ${run}`,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  const brief = page.getByRole('region', {name: 'Hand-off Brief', exact: true})

  await expect(
    brief.getByRole('heading', {name: 'Core Statement', exact: true})
  ).toBeVisible()
  await brief
    .getByRole('button', {name: 'Show all, about 50 words', exact: true})
    .click()
  await expect(
    brief.getByRole('heading', {name: 'First Step', exact: true})
  ).toBeVisible()
  await expect(
    brief.getByRole('button', {name: 'Show less', exact: true})
  ).toBeInViewport({ratio: 1})
  await brief
    .getByRole('button', {name: 'Copy as Markdown', exact: true})
    .click()
  await expect(
    brief.getByRole('button', {name: 'Copied', exact: true})
  ).toBeVisible()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toBe(`# Tea\\-minded kettle ${run}

## Core Statement

${SECOND_KETTLE_STATEMENT} ${run}

## Idea Type

Software

## Scale

Small

## Problems

- ${KETTLE_PROBLEM_TITLE} ${run}: ${KETTLE_PROBLEM}

## First Step

Ask five tea drinkers how they take their tea
`)

  await chooseMoveBackOrShelve(page, 'Move back to Shaped')
  await expect(
    page.getByText('Current stage: Shaped', {exact: true})
  ).toBeVisible()
  await expect(brief).toBeHidden()
})

test('a person graduates a Ready Idea with a link and copies its Hand-off Brief', async ({
  page,
  context
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndCaptureReadyIdea(page, {
    title,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  const link = page.getByRole('textbox', {
    name: 'Link to where the work continues',
    exact: true
  })

  await link.fill('ftp://example.com/tea-kettle')
  await page.getByRole('button', {name: 'Graduate', exact: true}).click()
  await expect(
    page.getByText('Give a link that starts with http or https.', {
      exact: true
    })
  ).toBeVisible()

  await link.fill(KETTLE_REPOSITORY_LINK)
  await page.getByRole('button', {name: 'Graduate', exact: true}).click()
  await expect(
    page.getByText('Current stage: Graduated today', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('link', {
      name: 'github.com/example/tea-kettle (opens in a new tab)',
      exact: true
    })
  ).toHaveAttribute('href', KETTLE_REPOSITORY_LINK)
  await expect(
    page.getByRole('button', {name: 'Move back or shelve', exact: true})
  ).toBeHidden()
  // eslint-disable-next-line no-restricted-syntax -- no stage may be offered, whatever its name
  await expect(page.getByRole('button', {name: /^Move/})).toHaveCount(0)
  await page
    .getByRole('button', {name: 'More for this Idea', exact: true})
    .click()
  await expect(
    page.getByRole('menuitem', {name: 'Rename', exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('menuitem', {name: 'Change the Idea Type', exact: true})
  ).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(
    page.getByText('A Graduated Idea keeps its Idea Type.', {exact: true})
  ).toBeVisible()

  const brief = page.getByRole('region', {name: 'Hand-off Brief', exact: true})
  const titleHeading = `# Tea\\-minded kettle ${run}`
  await expect(
    brief.getByRole('heading', {name: 'Core Statement', exact: true})
  ).toBeVisible()
  await brief
    .getByRole('button', {name: 'Copy as Markdown', exact: true})
    .click()
  await expect(
    brief.getByRole('button', {name: 'Copied', exact: true})
  ).toBeVisible()
  const copied = await page.evaluate(() => navigator.clipboard.readText())
  expect(copied).toBe(`${titleHeading}

## Core Statement

${SECOND_KETTLE_STATEMENT} ${run}

## Idea Type

Software

## Scale

Small

## Problems

- ${KETTLE_PROBLEM_TITLE} ${run}: ${KETTLE_PROBLEM}

## First Step

Ask five tea drinkers how they take their tea

## Graduation Link

<${KETTLE_REPOSITORY_LINK}>
`)

  await page.getByRole('link', {name: 'All Ideas', exact: true}).click()
  await getIdeaGroup(page, 'Graduated').click()
  await expect(
    page
      .getByRole('list', {name: 'Graduated', exact: true})
      .getByRole('link', {name: title, exact: true})
  ).toBeVisible()
})

test('a person sees what changed on an Idea since it Graduated, and opens its History from there', async ({
  page
}) => {
  const run = randomSuffix()
  await logInAndCaptureGraduatedIdea(page, {
    title: `${KETTLE_TITLE} ${run}`,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  const openHistoryLink = page.getByRole('button', {
    name: 'Open the History',
    exact: true
  })
  await expect(
    page.getByRole('heading', {name: 'The Idea as it is now', exact: true})
  ).toBeVisible()
  await expect(openHistoryLink).toHaveCount(0)

  await renameShownIdea(page, `Tea kettle ${run}`)

  await expect(
    page.getByText(
      'Changed on the Idea since: Title. This Hand-off Brief stays as it was at Graduation.',
      {exact: true}
    )
  ).toBeVisible()
  await openHistoryLink.click()
  const history = page.getByRole('dialog', {name: 'History', exact: true})
  await expect(
    history.getByText('Changed the Title', {exact: true})
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(openHistoryLink).toBeFocused()
})
