import {openHistory} from './open-history.ts'
import {expect, type Locator, type Page, test} from '@playwright/test'
import {attachHandOffBrief} from './attach-hand-off-brief.ts'
import {blockCopying} from './block-copying.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {KETTLE_HAND_OFF_BRIEF} from './kettle-hand-off-brief.ts'
import {logInAndCaptureIdeaWithAgentBrief} from './log-in-and-capture-idea-with-agent-brief.ts'
import {LONG_KETTLE_HAND_OFF_BRIEF} from './long-kettle-hand-off-brief.ts'
import {REWRITTEN_KETTLE_HAND_OFF_BRIEF} from './rewritten-kettle-hand-off-brief.ts'
import {tabUntilFocused} from './tab-until-focused.ts'

const LAST_HEADING = 'What comes last'

function locateBrief(page: Page): Locator {
  return page.getByRole('region', {name: 'Hand-off Brief', exact: true})
}

function readClipboard(page: Page): Promise<string> {
  return page.evaluate(() => navigator.clipboard.readText())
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
  const agentVersion = brief.getByRole('button', {
    name: 'By E2E Agent',
    exact: true
  })
  const copyButton = brief.getByRole('button', {
    name: 'Copy as Markdown',
    exact: true
  })
  await expect(agentVersion).toHaveAttribute('aria-pressed', 'true')
  await expect(
    brief.getByText(
      'Build the temperature control first: green tea needs 80 °C, black tea 95 °C.',
      {exact: true}
    )
  ).toBeVisible()

  await tabUntilFocused(page, copyButton)
  await page.keyboard.press('Enter')
  await expect(
    brief.getByRole('button', {name: 'Copied', exact: true})
  ).toBeVisible()
  expect(await readClipboard(page)).toBe(KETTLE_HAND_OFF_BRIEF)

  await tabUntilFocused(page, agentVersion, {backwards: true})
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')
  await expect(
    brief.getByRole('button', {name: 'Generated', exact: true})
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(
    brief.getByRole('heading', {name: 'Core Statement', exact: true})
  ).toBeVisible()
  await tabUntilFocused(page, copyButton)
  await page.keyboard.press('Enter')
  await expect
    .poll(() => readClipboard(page))
    .toContain(`# Tea\\-minded kettle ${run}\n\n## Core Statement`)
})

test('a person opens a long Hand-off Brief, and copies all of it while it is shortened', async ({
  page,
  context
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await logInAndCaptureIdeaWithAgentBrief(page, LONG_KETTLE_HAND_OFF_BRIEF)
  const brief = locateBrief(page)
  const lastHeading = brief.getByRole('heading', {
    name: LAST_HEADING,
    exact: true
  })
  const showAll = brief.getByRole('button', {
    name: 'Show all, about 350 words',
    exact: true
  })
  const showLess = brief.getByRole('button', {name: 'Show less', exact: true})

  await expect(showAll).toBeVisible()
  await expect(lastHeading).toHaveCount(0)
  await brief
    .getByRole('button', {name: 'Copy as Markdown', exact: true})
    .click()
  await expect.poll(() => readClipboard(page)).toBe(LONG_KETTLE_HAND_OFF_BRIEF)

  await showAll.click()
  await expect(lastHeading).toBeVisible()
  await expect(showLess).toBeFocused()
  await expect(lastHeading).not.toBeInViewport()
  await expect(showLess).toBeInViewport({ratio: 1})

  await showLess.click()
  await expect(lastHeading).toHaveCount(0)
  await expect(showAll).toBeFocused()
})

test('a person selects the Markdown when copying is blocked, and goes back to the formatted text', async ({
  page
}) => {
  await logInAndCaptureIdeaWithAgentBrief(page, LONG_KETTLE_HAND_OFF_BRIEF)
  await blockCopying(page)
  const brief = locateBrief(page)

  await brief
    .getByRole('button', {name: 'Copy as Markdown', exact: true})
    .click()

  await expect(
    brief.getByText(
      'Copying is blocked. The Markdown is selected, so you can copy it yourself.',
      {exact: true}
    )
  ).toBeVisible()
  const markdown = brief.getByRole('group', {
    name: 'Hand-off Brief as Markdown',
    exact: true
  })
  await expect(markdown).toBeFocused()
  expect(await page.evaluate(() => getSelection()?.toString())).toBe(
    LONG_KETTLE_HAND_OFF_BRIEF
  )

  await brief
    .getByRole('button', {name: 'Show it formatted', exact: true})
    .click()
  await expect(markdown).toHaveCount(0)
  await expect(
    brief.getByRole('heading', {name: 'In short', exact: true})
  ).toBeVisible()
})

test('a Hand-off Brief loads nothing from another site', async ({page}) => {
  const origins = new Set<string>()
  await logInAndCaptureIdeaWithAgentBrief(page, LONG_KETTLE_HAND_OFF_BRIEF)
  page.on('request', (request) => {
    origins.add(new URL(request.url()).origin)
  })
  await page.reload()
  const brief = locateBrief(page)

  await expect(
    brief.getByRole('link', {
      name: 'Image: Sketch of the kettle (opens in a new tab)',
      exact: true
    })
  ).toHaveAttribute('href', 'https://images.example/kettle.png')
  await expect(
    brief.getByText(
      `<img src="https://images.example/pixel.png" onerror="document.title = 'Taken over'">`,
      {exact: true}
    )
  ).toBeVisible()
  await brief
    .getByRole('button', {name: 'Show all, about 350 words', exact: true})
    .click()
  await expect(
    brief.getByRole('link', {
      name: 'parts list (opens in a new tab)',
      exact: true
    })
  ).toBeVisible()
  await expect(
    brief.getByText(
      'The pump (P-100) fits, see the parts list (opens in a new tab).',
      {exact: true}
    )
  ).toBeVisible()
  await expect(brief.locator('img')).toHaveCount(0)
  expect([...origins]).toEqual([new URL(page.url()).origin])
})

for (const [device, viewport] of [
  ['desktop', {width: 1280, height: 900}],
  ['phone', {width: 390, height: 844}]
] as const) {
  test(`a Graduated Idea shows its link and the start of its Hand-off Brief without scrolling on a ${device}`, async ({
    page
  }) => {
    await page.setViewportSize(viewport)
    await logInAndCaptureIdeaWithAgentBrief(page, LONG_KETTLE_HAND_OFF_BRIEF)

    await expect(
      page.getByRole('link', {
        name: 'github.com/example/tea-kettle (opens in a new tab)',
        exact: true
      })
    ).toBeInViewport({ratio: 1})
    await expect(
      locateBrief(page).getByRole('heading', {
        name: 'Building the kettle',
        exact: true
      })
    ).toBeInViewport({ratio: 1})
    await expectNoSidewaysScroll(page)
  })
}

test("a person finds an Agent's replaced Hand-off Brief in the history", async ({
  page
}) => {
  await logInAndCaptureIdeaWithAgentBrief(page, KETTLE_HAND_OFF_BRIEF)

  await attachHandOffBrief(page, REWRITTEN_KETTLE_HAND_OFF_BRIEF)

  await expect(
    locateBrief(page).getByText(
      'Start with a hot plate and a thermometer, then build the temperature control.',
      {exact: true}
    )
  ).toBeVisible()
  const history = await openHistory(page)
  await expect(
    history.getByText('Attached a Hand-off Brief', {exact: true})
  ).toBeVisible()
  await history.getByText('Replaced the Hand-off Brief', {exact: true}).click()
  await expect(
    history.getByText('The replaced Hand-off Brief', {exact: true})
  ).toBeVisible()
  await expect(
    history.getByText(KETTLE_HAND_OFF_BRIEF, {exact: true})
  ).toBeVisible()
})
