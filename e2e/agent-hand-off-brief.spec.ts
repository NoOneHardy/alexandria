import {expect, type Locator, type Page, test} from '@playwright/test'
import {attachHandOffBrief} from './attach-hand-off-brief.ts'
import {KETTLE_HAND_OFF_BRIEF} from './kettle-hand-off-brief.ts'
import {logInAndCaptureIdeaWithAgentBrief} from './log-in-and-capture-idea-with-agent-brief.ts'
import {REWRITTEN_KETTLE_HAND_OFF_BRIEF} from './rewritten-kettle-hand-off-brief.ts'
import {tabUntilFocused} from './tab-until-focused.ts'

function locateBrief(page: Page): Locator {
  return page.getByRole('region', {name: 'Hand-off Brief', exact: true})
}

test("a person reads an Agent's Hand-off Brief first and copies it and the generated one with the keyboard alone", async ({
  page,
  context
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const run = await logInAndCaptureIdeaWithAgentBrief(
    page,
    KETTLE_HAND_OFF_BRIEF
  )
  const brief = locateBrief(page)
  const agentTab = brief.getByRole('tab', {name: 'By E2E Agent', exact: true})
  await expect(agentTab).toHaveAttribute('aria-selected', 'true')
  await expect(
    brief.getByLabel('Hand-off Brief by E2E Agent', {exact: true})
  ).toHaveText(KETTLE_HAND_OFF_BRIEF)

  await tabUntilFocused(
    page,
    brief.getByRole('button', {name: 'Copy as Markdown', exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(
    brief.getByText('The Hand-off Brief by E2E Agent is copied as Markdown.', {
      exact: true
    })
  ).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    KETTLE_HAND_OFF_BRIEF
  )

  await tabUntilFocused(page, agentTab, {backwards: true})
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Enter')
  await expect(
    brief.getByRole('tab', {name: 'Generated', exact: true})
  ).toHaveAttribute('aria-selected', 'true')
  await expect(
    brief.getByLabel('Generated Hand-off Brief', {exact: true})
  ).toContainText(`# Tea\\-minded kettle ${run}`)
  await tabUntilFocused(
    page,
    brief.getByRole('button', {name: 'Copy as Markdown', exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(
    brief.getByText('The generated Hand-off Brief is copied as Markdown.', {
      exact: true
    })
  ).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    `# Tea\\-minded kettle ${run}\n\n## Core Statement`
  )
})

test("a person finds an Agent's replaced Hand-off Brief in the history", async ({
  page
}) => {
  await logInAndCaptureIdeaWithAgentBrief(page, KETTLE_HAND_OFF_BRIEF)

  await attachHandOffBrief(page, REWRITTEN_KETTLE_HAND_OFF_BRIEF)

  await expect(
    locateBrief(page).getByLabel('Hand-off Brief by E2E Agent', {exact: true})
  ).toHaveText(REWRITTEN_KETTLE_HAND_OFF_BRIEF)
  const history = page.getByRole('list', {
    name: 'Notes and history',
    exact: true
  })
  await expect(
    history.getByText('Attached a Hand-off Brief', {exact: true})
  ).toBeVisible()
  await history.getByText('The replaced Hand-off Brief', {exact: true}).click()
  await expect(
    history.getByText('Replaced the Hand-off Brief', {exact: true})
  ).toBeVisible()
  await expect(
    history.getByText(KETTLE_HAND_OFF_BRIEF, {exact: true})
  ).toBeVisible()
})
