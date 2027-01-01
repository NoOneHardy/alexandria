import {addAssumption} from './add-assumption.ts'
import {askQuestion} from './ask-question.ts'
import {blockCopying} from './block-copying.ts'
import {captureIdea} from './capture-idea.ts'
import {callMcpTool} from './call-mcp-tool.ts'
import {connectAgent} from './connect-agent.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {getMessage} from './get-message.ts'
import {getNeedsYouCard} from './get-needs-you-card.ts'
import {graduateForGood} from './graduate-for-good.ts'
import {KETTLE_ASSUMPTION} from './kettle-assumption.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {openRow} from './open-row.ts'
import {proposeCoreStatementOverMcp} from './propose-core-statement-over-mcp.ts'
import {readIdeaId} from './read-idea-id.ts'
import {serveOnlyIdeasTitled} from './serve-only-ideas-titled.ts'
import {showIdeaGroup} from './show-idea-group.ts'
import {startGraduating} from './start-graduating.ts'
import {getWayBack} from './get-way-back.ts'
import {getIdeaGroup} from './get-idea-group.ts'
import {expect, type Page} from '@playwright/test'
import {test} from './test.ts'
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
  await page.getByRole('button', {name: 'Graduate …', exact: true}).click()
  await expect(
    page.getByText('Give a link that starts with http or https.', {
      exact: true
    })
  ).toBeVisible()
  await expect(link).toBeFocused()

  const stage = page.getByRole('region', {name: 'Stage', exact: true})
  await expect(stage.getByText('No link yet', {exact: true})).toBeVisible()
  await link.fill('github.com/example/tea-kettle')
  await expect(stage.getByText('github.com', {exact: true})).toBeVisible()
  await expect(
    stage.getByText('Worth a second look', {exact: true})
  ).toHaveCount(0)
  await page.getByRole('button', {name: 'Graduate …', exact: true}).click()
  const confirmation = page.getByRole('dialog', {
    name: `Graduate “${title}”?`,
    exact: true
  })
  await expect(
    confirmation.getByRole('link', {
      name: `${KETTLE_REPOSITORY_LINK} (opens in a new tab)`,
      exact: true
    })
  ).toBeVisible()
  await confirmation.getByRole('button', {name: 'Not yet', exact: true}).click()
  await expect(link).toBeFocused()
  await expect(link).toHaveValue(KETTLE_REPOSITORY_LINK)
  await page.keyboard.press('Enter')
  await graduateForGood(page)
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

  await getWayBack(page).click()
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
    page
      .getByRole('region', {name: 'Hand-off Brief', exact: true})
      .getByRole('paragraph')
      .filter({has: openHistoryLink})
  ).toHaveText(
    'Changed on the Idea since: Title. This Brief stays as it was today. Open the History'
  )
  await openHistoryLink.click()
  const history = page.getByRole('dialog', {name: 'History', exact: true})
  await expect(
    history.getByText('Changed the Title', {exact: true})
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(openHistoryLink).toBeFocused()
})

async function captureReadyIdea(page: Page, run: string): Promise<string> {
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndCaptureReadyIdea(page, {
    title,
    idea: `${SECOND_KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  return title
}

test('a person sees what is loose and which Merge turns stale, gets to each point, and Graduates all the same', async ({
  page
}) => {
  const run = randomSuffix()
  const title = await captureReadyIdea(page, run)
  await askQuestion(page, KETTLE_QUESTION)
  await addAssumption(page, KETTLE_ASSUMPTION)
  const ideaUrl = page.url()
  const ideaId = new URL(ideaUrl).pathname.split('/').at(-1) ?? ''
  const teapot = `Self-warming teapot ${run}`
  await page.goto('/ideas')
  await captureIdea(page, teapot, `A teapot that stays warm ${run}`)
  await showIdeaGroup(page, 'Spark')
  const teapotId = await readIdeaId(page, teapot)
  const accessToken = await connectAgent(page)
  await proposeCoreStatementOverMcp(page, accessToken, ideaId, {
    coreStatement: `A kettle that listens ${run}`,
    reason: 'It should'
  })
  await callMcpTool(page, accessToken, 'propose_merge', {
    ideaIds: [ideaId, teapotId],
    title: `Tea set ${run}`,
    coreStatement: 'Tea things that belong together',
    ideaType: 'software',
    reason: 'Both make tea'
  })
  await page.goto(ideaUrl)

  const stage = page.getByRole('region', {name: 'Stage', exact: true})
  for (const {point, target} of [
    {
      point: 'E2E Agent proposes a new Core Statement',
      target: page.getByRole('heading', {
        name: 'E2E Agent proposes a new Core Statement',
        exact: true
      })
    },
    {
      point: '1 unanswered Question',
      target: page.getByRole('button', {name: 'Questions', exact: true})
    },
    {
      point: '1 Untested Assumption',
      target: page.getByRole('button', {name: 'Assumptions', exact: true})
    }
  ]) {
    await stage.getByRole('button', {name: point, exact: true}).click()
    await expect(target).toBeFocused()
    await expect(target).toBeInViewport()
  }

  const confirmation = await startGraduating(page, KETTLE_REPOSITORY_LINK)
  await expect(
    confirmation.getByText(
      'With an open Proposal, 1 unanswered Question and 1 Untested Assumption.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(
    confirmation.getByText('This Merge Proposal turns stale', {exact: true})
  ).toBeVisible()
  await expect(
    confirmation.getByText(
      `${title} and ${teapot}, proposed by E2E Agent. It can no longer be decided.`,
      {exact: true}
    )
  ).toBeVisible()
  await graduateForGood(page)

  await expect(
    page.getByText('Current stage: Graduated today', {exact: true})
  ).toBeVisible()
})

test('a double press on “Graduate …” does not confirm', async ({page}) => {
  await captureReadyIdea(page, randomSuffix())
  await page
    .getByRole('textbox', {
      name: 'Link to where the work continues',
      exact: true
    })
    .fill(KETTLE_REPOSITORY_LINK)

  const confirmation = page.getByRole('dialog')
  await page.getByRole('button', {name: 'Graduate …', exact: true}).click()
  await confirmation
    .getByRole('button', {name: 'Graduate for good', exact: true})
    .dispatchEvent('click')

  await expect(
    confirmation.getByRole('button', {name: 'Graduate for good', exact: true})
  ).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(confirmation).toBeHidden()
  await expect(
    page.getByText('Current stage: Ready', {exact: true})
  ).toBeVisible()
})

for (const [device, viewport] of [
  ['desktop', {width: 1280, height: 720}],
  ['phone', {width: 390, height: 844}]
] as const) {
  test(`a person Graduates an Idea in the card on a ${device}, with the link begun on its page`, async ({
    page
  }) => {
    const run = randomSuffix()
    const title = await captureReadyIdea(page, run)
    await page.setViewportSize(viewport)
    const link = page.getByRole('textbox', {
      name: 'Link to where the work continues',
      exact: true
    })
    await link.fill('github.com/exa')
    await page.reload()
    await expect(link).toHaveValue('github.com/exa')
    await serveOnlyIdeasTitled(page, [title])
    await page.goto('/ideas')

    const card = getNeedsYouCard(page, title)
    await expect(link).toHaveValue('github.com/exa')
    await expect(card.getByText('github.com', {exact: true})).toBeVisible()
    await expectNoSidewaysScroll(page)
    await startGraduating(page, KETTLE_REPOSITORY_LINK)
    await expectNoSidewaysScroll(page)
    await graduateForGood(page)

    await expect(
      card.getByRole('heading', {name: 'Graduated', exact: true})
    ).toBeVisible()
    await expect(card.getByRole('heading', {level: 1})).toBeFocused()
    await expect(
      card.getByRole('link', {
        name: 'github.com/example/tea-kettle (opens in a new tab)',
        exact: true
      })
    ).toBeVisible()
    await expectNoSidewaysScroll(page)
    await blockCopying(page)
    await card
      .getByRole('button', {name: 'Copy as Markdown', exact: true})
      .click()
    await expect(
      card.getByRole('group', {name: 'Hand-off Brief as Markdown', exact: true})
    ).toBeFocused()
    await card.getByRole('link', {name: 'Open the Idea', exact: true}).click()
    await expect(
      page.getByRole('heading', {name: 'What went along', exact: true})
    ).toBeVisible()
  })
}

test('a Graduation that was not saved says so below the link and keeps it', async ({
  page
}) => {
  await captureReadyIdea(page, randomSuffix())
  await page.route('**/api/ideas/*/graduate', (route) => route.abort())
  await startGraduating(page, KETTLE_REPOSITORY_LINK)
  await graduateForGood(page)

  const stage = page.getByRole('region', {name: 'Stage', exact: true})
  await expect(stage.getByRole('alert')).toHaveText(
    /The change was not saved\.\s+What you wrote is still here\./
  )
  await expect(
    stage.getByRole('textbox', {
      name: 'Link to where the work continues',
      exact: true
    })
  ).toHaveValue(KETTLE_REPOSITORY_LINK)

  await page.unroute('**/api/ideas/*/graduate')
  await page.getByRole('button', {name: 'Graduate …', exact: true}).click()
  await graduateForGood(page)
  await expect(
    page.getByText('Current stage: Graduated today', {exact: true})
  ).toBeVisible()
})

test('an Idea that an Agent changed meanwhile Graduates once the new version is loaded, with the same link', async ({
  page
}) => {
  await captureReadyIdea(page, randomSuffix())
  const ideaId = new URL(page.url()).pathname.split('/').at(-1) ?? ''
  const link = page.getByRole('textbox', {
    name: 'Link to where the work continues',
    exact: true
  })
  const {version} = (await (
    await page.request.get(`/api/ideas/${ideaId}`)
  ).json()) as {version: number}
  await page.request.post(`/api/ideas/${ideaId}/questions`, {
    data: {text: KETTLE_QUESTION, blocking: false, version}
  })
  await startGraduating(page, KETTLE_REPOSITORY_LINK)
  await graduateForGood(page)

  await page
    .getByRole('button', {name: 'Load the new version', exact: true})
    .click()
  await expect(link).toBeFocused()
  await expect(link).toHaveValue(KETTLE_REPOSITORY_LINK)
  await expect(
    page.getByRole('button', {name: '1 unanswered Question', exact: true})
  ).toBeVisible()
  await page.keyboard.press('Enter')
  await graduateForGood(page)
  await expect(
    page.getByText('Current stage: Graduated today', {exact: true})
  ).toBeVisible()
})

test('after Graduating on its page, a person goes on with the next Idea that needs them', async ({
  page
}) => {
  const run = randomSuffix()
  const next = `Bedtime lamp ${run}`
  const title = await captureReadyIdea(page, run)
  const ideaUrl = page.url()
  await page.goto('/ideas')
  await captureIdea(page, next, `A lamp that dims ${run}`)
  await page.getByRole('link', {name: next, exact: true}).click()
  await askQuestion(page, KETTLE_QUESTION, {blocking: true})
  await serveOnlyIdeasTitled(page, [title, next])
  await page.goto(ideaUrl)

  await startGraduating(page, KETTLE_REPOSITORY_LINK)
  await graduateForGood(page)
  const message = getMessage(page, 'Graduated')
  await expect(
    message.getByRole('button', {name: 'Copy as Markdown', exact: true})
  ).toBeVisible()
  await message.getByRole('button', {name: 'Next Idea', exact: true}).click()

  await expect(
    getNeedsYouCard(page, next).getByRole('button', {
      name: 'Answer',
      exact: true
    })
  ).toBeVisible()
})

test('a link leads from the card to the Questions and to the Hand-off Brief of the Idea', async ({
  page
}) => {
  const title = await captureReadyIdea(page, randomSuffix())
  await askQuestion(page, KETTLE_QUESTION)
  await serveOnlyIdeasTitled(page, [title])
  await page.goto('/ideas')
  const card = getNeedsYouCard(page, title)

  await card
    .getByRole('button', {name: '1 unanswered Question', exact: true})
    .click()
  await expect(
    page.getByRole('button', {name: 'Questions', exact: true})
  ).toBeFocused()
  await expect(
    (await openRow(page, 'Questions')).getByText(KETTLE_QUESTION, {exact: true})
  ).toBeVisible()

  await page.goto('/ideas')
  await card.getByRole('link', {name: 'Hand-off Brief', exact: true}).click()
  await expect(
    page.getByRole('button', {name: 'Hand-off Brief', exact: true})
  ).toBeFocused()
})
