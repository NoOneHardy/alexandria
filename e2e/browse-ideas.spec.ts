import {showIdeaGroup} from './show-idea-group.ts'
import {getWayBack} from './get-way-back.ts'
import {expect, type Locator, type Page} from '@playwright/test'
import {test} from './test.ts'
import {callMcpTool} from './call-mcp-tool.ts'
import {captureIdea} from './capture-idea.ts'
import {captureIdeaOverApi} from './capture-idea-over-api.ts'
import {connectAgent} from './connect-agent.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {getIdeaGroup} from './get-idea-group.ts'
import {getIdeaGroupMenu} from './get-idea-group-menu.ts'
import {getMessage} from './get-message.ts'
import {KETTLE_NOTE} from './kettle-note.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_REPOSITORY_LINK} from './kettle-repository-link.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {logInAndCaptureGraduatedIdea} from './log-in-and-capture-graduated-idea.ts'
import {logInOverApi} from './log-in-over-api.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'
import {readIdeaId} from './read-idea-id.ts'
import {serveOnlyIdeasTitled} from './serve-only-ideas-titled.ts'
import {tabUntilFocused} from './tab-until-focused.ts'
import {openRow} from './open-row.ts'
import {openScreen} from './open-screen.ts'
import {unlinkProblem} from './unlink-problem.ts'
import {waitForDrawnFrame} from './wait-for-drawn-frame.ts'

function getSearch(page: Page): Locator {
  return page.getByRole('searchbox', {name: 'Search Ideas', exact: true})
}

function getIdeaLink(page: Page, title: string): Locator {
  return page.getByRole('link', {name: title, exact: true})
}

function getIdeaRow(page: Page, title: string): Locator {
  return page.getByRole('listitem').filter({has: getIdeaLink(page, title)})
}

function getIdeaTypeFilter(page: Page): Locator {
  return page.getByRole('combobox', {name: 'Filter by Idea Type', exact: true})
}

function getProblemFilter(page: Page): Locator {
  return page.getByRole('combobox', {name: 'Filter by Problem', exact: true})
}

function getSearchSummary(page: Page): Locator {
  return page
    .getByRole('region', {name: 'All Ideas', exact: true})
    .getByRole('status')
}

// A closed native select takes what is typed as the start of an option. For a
// second it adds to what was typed before, so another try may be needed.
async function chooseWithTyping(
  page: Page,
  select: Locator,
  option: string
): Promise<void> {
  await expect(select).toBeFocused()
  await expect(async () => {
    await page.keyboard.type(option)
    await expect(select.locator('option:checked')).toHaveText(option, {
      timeout: 1500
    })
  }).toPass()
}

test('a person reaches every group from the top, and a search finds Ideas in all of them, from the keyboard', async ({
  page
}) => {
  const run = randomSuffix()
  const explored = `${KETTLE_TITLE} ${run}`
  const spark = `Bedtime lamp ${run}`
  await logInAndCaptureExploredIdea(page, {
    title: explored,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  await getWayBack(page).click()
  await captureIdea(page, spark, `A lamp that dims at bedtime ${run}`)

  await expect(getIdeaGroup(page, 'Spark')).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  await expect(getIdeaLink(page, explored)).toBeHidden()
  await expect(
    page
      .getByRole('group', {name: 'Groups of Ideas', exact: true})
      .getByRole('button')
  ).toHaveText([
    /^\s*Needs you\s+\d+\s*$/,
    /^\s*Spark\s+\d+\s*$/,
    /^\s*Explored\s+\d+\s*$/,
    /^\s*Shaped\s+\d+\s*$/,
    /^\s*Ready\s+\d+\s*$/,
    /^\s*Other\s+\d+\s*$/,
    /^\s*Graduated\s+\d+\s*$/,
    /^\s*Shelved\s+\d+\s*$/,
    /^\s*Merged\s+\d+\s*$/
  ])
  await getIdeaGroup(page, 'Explored').focus()
  await page.keyboard.press('Enter')
  await expect(
    page
      .getByRole('list', {name: 'Explored', exact: true})
      .getByRole('link', {name: explored, exact: true})
  ).toBeVisible()
  await expect(getIdeaLink(page, spark)).toBeHidden()

  const search = getSearch(page)
  await search.focus()
  await page.keyboard.type(run)

  await expect(getIdeaGroup(page, 'All groups')).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  await expect(getSearchSummary(page)).toHaveText('2 found in all groups')
  const found = page.getByRole('list', {name: 'All groups', exact: true})
  await expect(found.getByRole('link')).toHaveText([spark, explored])
  await expect(
    getIdeaRow(page, spark).getByRole('img', {
      name: 'Software, Spark',
      exact: true
    })
  ).toBeVisible()
  await expect(
    getIdeaRow(page, explored).getByRole('img', {
      name: 'Software, Explored',
      exact: true
    })
  ).toBeVisible()
  await expect(getIdeaGroup(page, 'Spark')).toHaveAccessibleName('Spark 1')
  await expect(getIdeaGroup(page, 'Explored')).toHaveAccessibleName(
    'Explored 1'
  )
  await expect(getIdeaGroup(page, 'Other')).toHaveAccessibleName('Other 0')

  await getIdeaGroup(page, 'Other').click()
  await expect(getSearchSummary(page)).toHaveText('0 found in Other')
  await expect(
    page.getByText('No Idea in “Other” matches the search and filters.', {
      exact: true
    })
  ).toBeVisible()
  await page
    .getByRole('button', {name: 'Clear search and filters', exact: true})
    .click()
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('')
  await expect(getIdeaGroup(page, 'All groups')).toBeHidden()
  await expect(getIdeaGroup(page, 'Other')).toHaveAttribute(
    'aria-pressed',
    'true'
  )

  await page.keyboard.type(explored.toUpperCase())
  await expect(getSearchSummary(page)).toHaveText('1 found in all groups')
  await expect(getIdeaLink(page, spark)).toBeHidden()
  await tabUntilFocused(page, getIdeaLink(page, explored))
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', {level: 1, name: explored, exact: true})
  ).toBeVisible()
})

test('a person narrows every group by Idea Type and Problem from the keyboard', async ({
  page
}) => {
  const run = randomSuffix()
  const explored = `${KETTLE_TITLE} ${run}`
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  const spark = `Bedtime lamp ${run}`
  const business = `Kettle shop ${run}`
  await logInAndCaptureExploredIdea(page, {
    title: explored,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem
  })
  await getWayBack(page).click()
  await captureIdea(page, spark, `A lamp that dims at bedtime ${run}`)
  await captureIdea(
    page,
    business,
    `A shop that sells warm kettles ${run}`,
    'business'
  )
  await expect(getIdeaLink(page, business)).toBeVisible()

  await getSearch(page).focus()
  await page.keyboard.type(run)
  const ideaType = getIdeaTypeFilter(page)
  const problemFilter = getProblemFilter(page)
  await page.keyboard.press('Tab')
  await expect(ideaType).toBeFocused()
  await chooseWithTyping(page, ideaType, 'Business')

  await expect(getSearchSummary(page)).toHaveText('1 found in all groups')
  await expect(getIdeaLink(page, business)).toBeVisible()
  await expect(getIdeaLink(page, spark)).toBeHidden()
  await expect(getIdeaGroup(page, 'Spark')).toHaveAccessibleName('Spark 1')
  await expect(getIdeaGroup(page, 'Explored')).toHaveAccessibleName(
    'Explored 0'
  )

  await chooseWithTyping(page, ideaType, 'Software')
  await page.keyboard.press('Tab')
  await expect(problemFilter).toBeFocused()
  await chooseWithTyping(page, problemFilter, problem)

  await expect(getSearchSummary(page)).toHaveText('1 found in all groups')
  await expect(getIdeaLink(page, explored)).toBeVisible()
  await expect(getIdeaLink(page, spark)).toBeHidden()
  await expect(getIdeaLink(page, business)).toBeHidden()
  await expect(getIdeaGroup(page, 'Spark')).toHaveAccessibleName('Spark 0')

  await page.getByRole('button', {name: 'Clear filters', exact: true}).click()
  await expect(getSearchSummary(page)).toHaveText('3 found in all groups')
  await expect(getSearch(page)).toHaveValue(run)
  await expect(getSearch(page)).toBeFocused()
})

test('the filter keeps the Title of a Problem once its last Idea is unlinked', async ({
  page
}) => {
  const run = randomSuffix()
  const explored = `${KETTLE_TITLE} ${run}`
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title: explored,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem
  })
  await getWayBack(page).click()
  const problemFilter = getProblemFilter(page)
  await problemFilter.selectOption({label: problem})
  await getIdeaLink(page, explored).click()

  await openRow(page, 'Problems')
  await unlinkProblem(page, problem)
  await expect(getMessage(page, 'Problem unlinked')).toBeVisible()
  await getWayBack(page).click()

  await expect(
    page.getByText(`No Idea is linked to “${problem}” any more.`, {exact: true})
  ).toBeVisible()
  await expect(problemFilter.getByRole('option', {selected: true})).toHaveText(
    problem
  )
})

test('a search finds a Graduated Idea by its link', async ({page}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndCaptureGraduatedIdea(page, {
    title,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  await getWayBack(page).click()

  await getSearch(page).fill(`${KETTLE_REPOSITORY_LINK.toUpperCase()} `)
  await expect(
    getIdeaRow(page, title).getByText(`${KETTLE_STATEMENT} ${run}`, {
      exact: true
    })
  ).toBeVisible()
  await getIdeaGroup(page, 'Graduated').click()

  await expect(
    getIdeaRow(page, title).getByText('Continues at github.com', {exact: true})
  ).toBeVisible()
})

test('an Idea that an Agent changed carries a mark until it is opened', async ({
  page
}) => {
  const run = randomSuffix()
  const changed = `${KETTLE_TITLE} ${run}`
  const untouched = `Bedtime lamp ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, changed, `${KETTLE_STATEMENT} ${run}`)
  await captureIdea(page, untouched, `A lamp that dims at bedtime ${run}`)
  const ideaId = await readIdeaId(page, changed)
  const accessToken = await connectAgent(page)
  const {version} = await callMcpTool(page, accessToken, 'get_idea', {ideaId})
  await callMcpTool(page, accessToken, 'add_note', {
    ideaId,
    text: `${KETTLE_NOTE} ${run}`,
    version
  })

  await page.goto('/ideas')
  await getSearch(page).fill(run)
  const mark = page.getByText('new, changed by an Agent', {exact: true})
  await expect(getIdeaRow(page, changed).filter({has: mark})).toBeVisible()
  await expect(getIdeaRow(page, untouched)).toBeVisible()
  await expect(mark).toHaveCount(1)

  await page.reload()
  await getSearch(page).fill(run)
  await expect(getIdeaRow(page, changed).filter({has: mark})).toBeVisible()

  await getIdeaLink(page, changed).click()
  await getWayBack(page).click()
  await expect(getIdeaLink(page, changed)).toBeVisible()
  await expect(mark).toBeHidden()
})

test('coming back from an Idea finds group, search, filters and place as they were', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await page.setViewportSize({width: 390, height: 240})
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  await captureIdea(page, `Bedtime lamp ${run}`, `A lamp that dims ${run}`)
  // A form that was used is not as high as a new one, which the way back shows.
  await page.reload()
  await getSearch(page).fill(run)
  await page.getByRole('button', {name: 'Filters', exact: true}).click()
  const ideaType = getIdeaTypeFilter(page)
  await ideaType.selectOption('Software')
  await getIdeaGroupMenu(page).click()
  await page.getByRole('menuitemradio', {name: 'Spark 2', exact: true}).click()
  // Opened with Enter: a click may scroll the page once more before it lands.
  await getIdeaLink(page, title).focus()
  const place = await page.evaluate(() => window.scrollY)
  expect(place).toBeGreaterThan(0)

  async function expectListAsLeft(): Promise<void> {
    await expect(getSearch(page)).toHaveValue(run)
    await expect(ideaType).toHaveValue('software')
    await expect(getSearchSummary(page)).toHaveText('2 found in Spark')
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(place)
  }

  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()
  await getWayBack(page).click()
  await expectListAsLeft()

  await getIdeaLink(page, title).focus()
  await expectListAsLeft()
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()
  await page.goBack()
  await expectListAsLeft()

  await openScreen(page, 'Problems')
  await expect(
    page.getByRole('heading', {level: 1, name: 'Problems', exact: true})
  ).toBeVisible()
  await openScreen(page, 'Ideas')
  await expect(getSearch(page)).toHaveValue(run)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})

test('on the phone the groups are a menu with the same counts, and nothing scrolls sideways', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await page.setViewportSize({width: 320, height: 640})
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  await expect(
    page.getByRole('group', {name: 'Groups of Ideas', exact: true})
  ).toBeHidden()
  await expectNoSidewaysScroll(page)

  await getSearch(page).fill(run)
  const groupMenu = getIdeaGroupMenu(page)
  await expect(groupMenu).toHaveAccessibleName('Group of Ideas: All groups 1')
  await groupMenu.click()
  await expect(page.getByRole('menuitemradio')).toHaveText([
    /^\s*All groups\s+1\s*$/,
    /^\s*Needs you\s+0\s*$/,
    /^\s*Spark\s+1\s*$/,
    /^\s*Explored\s+0\s*$/,
    /^\s*Shaped\s+0\s*$/,
    /^\s*Ready\s+0\s*$/,
    /^\s*Other\s+0\s*$/,
    /^\s*Graduated\s+0\s*$/,
    /^\s*Shelved\s+0\s*$/,
    /^\s*Merged\s+0\s*$/
  ])
  await expect(
    page.getByRole('menuitemradio', {name: 'All groups 1', exact: true})
  ).toHaveAttribute('aria-checked', 'true')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toBeHidden()
  await expect(groupMenu).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('menuitemradio', {name: 'All groups 1', exact: true})
  ).toBeFocused()
  await page.keyboard.press('End')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowUp')
  await expect(
    page.getByRole('menuitemradio', {name: 'Other 0', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(groupMenu).toBeFocused()
  await expect(groupMenu).toHaveAccessibleName('Group of Ideas: Other 0')
  await expectNoSidewaysScroll(page)

  const filters = page.getByRole('button', {name: 'Filters', exact: true})
  await expect(filters).toHaveAttribute('aria-expanded', 'false')
  const ideaType = getIdeaTypeFilter(page)
  await expect(ideaType).toBeHidden()
  await filters.click()
  await ideaType.focus()
  await chooseWithTyping(page, ideaType, 'Business')
  await expect(
    page.getByRole('button', {name: 'Filters, 1 active', exact: true})
  ).toHaveAttribute('aria-expanded', 'true')
  await expectNoSidewaysScroll(page)

  await page
    .getByRole('button', {name: 'Clear search and filters', exact: true})
    .click()
  await expect(groupMenu).toContainText('Other')
  await expect(ideaType).toBeVisible()
  await expect(filters).toHaveAttribute('aria-expanded', 'true')
})

test('the list shows placeholders while it loads, and says when it could not be loaded until another try works', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  let letIdeasThrough = (): void => undefined
  const held = new Promise<void>((resolve) => {
    letIdeasThrough = resolve
  })
  await page.route('**/api/ideas', async (route) => {
    await held
    await route.abort()
  })

  await page.reload()
  await expect(page.getByRole('main').getByRole('status')).toHaveText(
    'Loading the Ideas'
  )
  await expect(getSearch(page)).toBeHidden()
  letIdeasThrough()

  await expect(page.getByRole('alert')).toHaveText(
    /^\s*The Ideas could not be loaded\s*Alexandria can’t be reached right now\. Nothing is lost\.\s*Try again\s*$/
  )
  await page.unroute('**/api/ideas')
  await page.getByRole('button', {name: 'Try again', exact: true}).click()

  const heading = page.getByRole('main').getByRole('heading', {level: 1})
  await expect(heading).toBeFocused()
  await showIdeaGroup(page, 'Spark')
  await expect(getIdeaLink(page, title)).toBeVisible()
})

test('a person is told when only the Proposals could not be loaded, and tries again until they are', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  await page.route('**/api/proposals?*', (route) => route.abort())

  await page.reload()
  const alert = page.getByRole('alert')
  await expect(alert.getByRole('paragraph')).toHaveText(
    'The Proposals could not be loaded, so Ideas with one are not marked.'
  )
  await showIdeaGroup(page, 'Spark')
  await expect(getIdeaLink(page, title)).toBeVisible()

  const tryAgain = alert.getByRole('button', {name: 'Try again', exact: true})
  await tryAgain.focus()
  const failedAgain = page.waitForEvent('requestfailed')
  await page.keyboard.press('Enter')
  await failedAgain
  await expect(tryAgain).not.toHaveAttribute('aria-disabled')
  await expect(tryAgain).toBeFocused()

  await page.unroute('**/api/proposals?*')
  await page.keyboard.press('Enter')
  await expect(alert).toBeHidden()
  await expect(
    page.getByRole('main').getByRole('heading', {level: 1})
  ).toBeFocused()
})

test('loading the Proposals again leaves the focus with a person who went on to the search', async ({
  page
}) => {
  const run = randomSuffix()
  await logInAndOpenIdeas(page)
  await captureIdea(
    page,
    `${KETTLE_TITLE} ${run}`,
    `${KETTLE_STATEMENT} ${run}`
  )
  await page.route('**/api/proposals?*', (route) => route.abort())
  await page.reload()
  const alert = page.getByRole('alert')
  await expect(alert).toBeVisible()

  let letProposalsThrough = (): void => undefined
  const held = new Promise<void>((resolve) => {
    letProposalsThrough = resolve
  })
  await page.unroute('**/api/proposals?*')
  await page.route('**/api/proposals?*', async (route) => {
    await held
    await route.fallback()
  })
  await alert.getByRole('button', {name: 'Try again', exact: true}).click()
  await getSearch(page).focus()
  letProposalsThrough()

  await expect(alert).toBeHidden()
  await expect(getSearch(page)).toBeFocused()
})

test('without Ideas the page invites to capture the first one and leads to the form', async ({
  page
}) => {
  await page.setViewportSize({width: 320, height: 640})
  await page.route('**/api/ideas', (route) =>
    route.request().method() === 'GET'
      ? route.fulfill({json: []})
      : route.fallback()
  )
  await logInAndOpenIdeas(page)

  await expect(
    page.getByRole('heading', {
      level: 1,
      name: 'Capture your first Idea',
      exact: true
    })
  ).toBeVisible()
  await expect(page.getByRole('figure')).toHaveText([
    'SparkBrick',
    'Ready house'
  ])
  await expect(getSearch(page)).toBeHidden()
  await expectNoSidewaysScroll(page)
  await page.getByRole('button', {name: 'Capture an Idea', exact: true}).click()

  await expect(
    page
      .getByRole('dialog', {name: 'Capture an Idea', exact: true})
      .getByLabel('Title', {exact: true})
  ).toBeFocused()
})

test('a group without Ideas says so, and offers nothing to clear', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  await serveOnlyIdeasTitled(page, [title])
  await page.reload()

  await expect(getIdeaGroup(page, 'Spark')).toHaveAccessibleName('Spark 1')
  await getIdeaGroup(page, 'Ready').click()

  await expect(
    page.getByText('No Idea in “Ready” right now.', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('button', {name: 'Clear search and filters', exact: true})
  ).toBeHidden()
  await expect(getIdeaLink(page, title)).toBeHidden()
})

for (const width of [320, 1280]) {
  test(`a long Title of one word wraps inside its row at ${String(width)} px`, async ({
    page
  }) => {
    const title = `Teekesselwarmhalter${randomSuffix()}`.padEnd(55, 'n')
    await page.setViewportSize({width, height: 800})
    await logInAndOpenIdeas(page)
    await captureIdea(page, title, `${KETTLE_STATEMENT} ${title}`)

    await expectNoSidewaysScroll(page)
    const row = await getIdeaRow(page, title).boundingBox()
    const link = await getIdeaLink(page, title).boundingBox()
    expect(link?.x).toBeGreaterThanOrEqual(row?.x ?? Infinity)
    expect((link?.x ?? 0) + (link?.width ?? Infinity)).toBeLessThanOrEqual(
      (row?.x ?? 0) + (row?.width ?? 0)
    )
  })
}

test('a press on an Idea counts, although what needs the person loads in the meantime', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInOverApi(page)
  await captureIdeaOverApi(page, title, KETTLE_STATEMENT)
  await serveOnlyIdeasTitled(page, [title])
  await page.goto('/ideas')
  await showIdeaGroup(page, 'Spark')
  const idea = getIdeaRow(page, title)
  await expect(idea).toBeVisible()
  const problemsLoaded = page.waitForResponse('**/api/proposals?*')
  await openScreen(page, 'Problems')
  await (await problemsLoaded).finished()
  await expect(idea).toBeHidden()
  const loadAllowed = Promise.withResolvers<undefined>()
  await page.route('**/api/proposals?*', async (route) => {
    await loadAllowed.promise
    await route.continue()
  })
  // The list is there again at once. What needs the person loads above it and
  // moves it up by half a row, so the press is near the row's lower edge.
  const ideasLoaded = page.waitForResponse('**/api/ideas')
  await openScreen(page, 'Ideas')
  await (await ideasLoaded).finished()
  await idea.hover({position: {x: 200, y: 46}})
  await page.mouse.down()
  const loaded = page.waitForResponse('**/api/proposals?*')
  loadAllowed.resolve(undefined)
  await (await loaded).finished()
  await waitForDrawnFrame(page)
  await page.mouse.up()

  await expect(
    page.getByRole('heading', {name: title, level: 1, exact: true})
  ).toBeVisible()
})
