import {showIdeaGroup} from './show-idea-group.ts'
import {expect, type Page} from '@playwright/test'
import {test} from './test.ts'
import {addToMerge} from './add-to-merge.ts'
import {captureIdea} from './capture-idea.ts'
import {chooseForIdea} from './choose-for-idea.ts'
import {expectInHistory} from './expect-in-history.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {fillCaptureForm} from './fill-capture-form.ts'
import {getMessage} from './get-message.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {linkProblem} from './link-problem.ts'
import {logInThroughFake} from './log-in.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {logInAndProposeMerge} from './log-in-and-propose-merge.ts'
import {mergeIdeas} from './merge-ideas.ts'
import {openCapture} from './open-capture.ts'
import {openMerge} from './open-merge.ts'
import {randomSuffix} from './random-suffix.ts'
import {readIdeaId} from './read-idea-id.ts'
import {shelveSpark} from './shelve-spark.ts'
import {tabUntilFocused} from './tab-until-focused.ts'

async function logInAndCaptureIdeas(
  page: Page,
  names: string[]
): Promise<{run: string; titles: string[]}> {
  const run = randomSuffix()
  const titles = names.map((name) => `${name} ${run}`)
  await logInAndOpenIdeas(page)
  for (const title of titles) {
    await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  }
  return {run, titles}
}

function getTitle(page: Page) {
  return page.getByLabel('Title', {exact: true})
}

function getCoreStatement(page: Page) {
  return page.getByLabel('Core Statement', {exact: true})
}

function getSearch(page: Page) {
  return page.getByRole('searchbox', {
    name: 'Search Ideas to merge',
    exact: true
  })
}

function getHeading(page: Page, name: string) {
  return page.getByRole('heading', {level: 1, name, exact: true})
}

function getMergeButton(page: Page, name: string) {
  return page.getByRole('button', {name, exact: true})
}

async function openSpark(page: Page, title: string): Promise<void> {
  await showIdeaGroup(page, 'Spark')
  await page.getByRole('link', {name: title, exact: true}).click()
  await expect(getHeading(page, title)).toBeVisible()
}

// Past the page, as someone else would do it. The Idea is as it was captured.
async function retypeToOther(page: Page, ideaId: string): Promise<void> {
  const retyped = await page.request.put(`/api/ideas/${ideaId}/type`, {
    data: {ideaType: 'other', version: 1}
  })
  expect(retyped.ok()).toBe(true)
}

test('a person starts a Merge from a Shelved Idea, adds a likely one and opens the new Spark', async ({
  page
}) => {
  test.slow()
  const run = randomSuffix()
  const kettle = `Tea-minded kettle ${run}`
  const teapot = `Self-warming teapot ${run}`
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  const merged = `Warm tea set ${run}`
  await logInAndCaptureExploredIdea(page, {
    title: kettle,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem
  })
  await page.goto('/ideas')
  await captureIdea(page, teapot, `A teapot that stays warm ${run}`)
  await openSpark(page, teapot)
  await linkProblem(page, problem)
  await shelveSpark(page)
  await expect(
    page.getByText('Current stage: Shelved', {exact: true})
  ).toBeVisible()

  await openMerge(page)
  await expect(getSearch(page)).toBeFocused()
  await expect(getTitle(page)).toHaveValue('')
  await expect(getTitle(page)).toHaveAccessibleDescription(
    'A new one, because the merged Ideas keep theirs.'
  )
  await expect(getCoreStatement(page)).toHaveValue('')
  await getMergeButton(page, 'Merge Ideas …').click()
  await expect(
    page.getByText('Choose at least one more Idea.', {exact: true})
  ).toBeVisible()
  await expect(getSearch(page)).toBeFocused()

  await page
    .getByRole('list', {name: 'Likely to belong together', exact: true})
    .getByRole('button')
    .filter({has: page.getByText(kettle, {exact: true})})
    .filter({
      has: page.getByText(`Shares the Problem “${problem}”`, {exact: true})
    })
    .click()
  await expect(
    page.getByRole('heading', {name: '2 Ideas to merge', exact: true})
  ).toBeVisible()
  await expect(
    page.getByText('shared by 2 of these Ideas', {exact: true})
  ).toHaveCount(2)
  await expect(
    page
      .getByRole('list', {name: 'It starts with', exact: true})
      .getByRole('listitem')
  ).toHaveText([
    '1 Problem 1 shared, counted once',
    '0 open Questions',
    '0 Assumptions'
  ])
  await expect(
    page.getByText('the stage Explored', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('radio', {name: 'Software', exact: true})
  ).toBeChecked()

  await getCoreStatement(page).fill('My own words')
  await page
    .getByRole('button', {
      name: `Use this text: Core Statement of “${teapot}”`,
      exact: true
    })
    .click()
  await expect(getCoreStatement(page)).toHaveValue(
    `A teapot that stays warm ${run}`
  )
  await getMessage(page, 'Core Statement replaced')
    .getByRole('button', {name: 'Undo', exact: true})
    .click()
  await expect(getCoreStatement(page)).toHaveValue('My own words')

  await getTitle(page).fill(kettle)
  await getMergeButton(page, 'Merge 2 Ideas …').click()
  await expect(
    page.getByText(
      'One of the merged Ideas keeps this Title. Choose another one.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(getTitle(page)).toBeFocused()
  await getTitle(page).fill(merged)
  await getMergeButton(page, 'Merge 2 Ideas …').click()
  const confirmation = page.getByRole('dialog', {
    name: `Merge 2 Ideas into “${merged}”?`,
    exact: true
  })
  const frozen = confirmation
    .getByRole('list', {name: 'Ideas that will be frozen', exact: true})
    .getByRole('listitem')
  await expect(frozen).toHaveCount(2)
  for (const title of [teapot, kettle]) {
    await expect(frozen.getByText(title, {exact: true})).toBeVisible()
  }
  await confirmation.getByRole('button', {name: 'Not yet', exact: true}).click()
  await expect(getMergeButton(page, 'Merge 2 Ideas …')).toBeFocused()
  await getMergeButton(page, 'Merge 2 Ideas …').click()
  await confirmation
    .getByRole('button', {name: 'Merge for good', exact: true})
    .click()

  await expect(getHeading(page, merged)).toBeVisible()
  await expect(
    getMessage(page, `2 Ideas merged into “${merged}”`)
  ).toBeVisible()
  await expect(
    page.getByText('Current stage: Spark', {exact: true})
  ).toBeVisible()
  const originals = page.getByRole('list', {name: 'Merged from', exact: true})
  await expect(originals.getByRole('link')).toHaveText([teapot, kettle])
  await originals.getByRole('link', {name: teapot, exact: true}).click()
  await expect(getHeading(page, teapot)).toBeVisible()
  await expectInHistory(page, `Merged Into “${merged}” in a Merge`)
})

test('a person merges two Ideas with the keyboard alone', async ({page}) => {
  const {run, titles} = await logInAndCaptureIdeas(page, [
    'Tea-minded kettle',
    'Self-warming teapot'
  ])
  const [kettle = '', teapot = ''] = titles
  const merged = `Warm tea set ${run}`
  await openSpark(page, kettle)

  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'More for this Idea', exact: true})
  )
  await page.keyboard.press('Enter')
  await page.keyboard.press('m')
  await expect(
    page.getByRole('menuitem', {name: 'Merge with other Ideas', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(getSearch(page)).toBeFocused()

  await page.keyboard.type(run)
  const found = page.getByRole('list', {name: 'Found Ideas', exact: true})
  await expect(found.getByRole('button')).toHaveCount(2)
  await page.keyboard.press('ArrowDown')
  await expect(found.getByRole('button').first()).toBeFocused()
  await page.keyboard.press('ArrowUp')
  await expect(getSearch(page)).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(getSearch(page)).toHaveValue('')
  await page.keyboard.type(teapot)
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', {name: '2 Ideas to merge', exact: true})
  ).toBeVisible()
  await expect(getSearch(page)).toBeFocused()
  await expect(getSearch(page)).toHaveValue('')

  await tabUntilFocused(page, getTitle(page))
  await page.keyboard.type(merged)
  await page.keyboard.press('Tab')
  await page.keyboard.type(`Tea things that stay warm ${run}`)
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('radio', {name: 'Software', exact: true})
  ).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(
    page.getByRole('radio', {name: 'Physical Product', exact: true})
  ).toBeChecked()
  await page.keyboard.press('Tab')
  await expect(getMergeButton(page, 'Merge 2 Ideas …')).toBeFocused()
  await page.keyboard.press('Enter')
  const confirm = page.getByRole('button', {
    name: 'Merge for good',
    exact: true
  })
  await expect(confirm).toBeVisible()
  await tabUntilFocused(page, confirm)
  await page.keyboard.press('Enter')

  await expect(getHeading(page, merged)).toBeVisible()
  await expect(
    page.getByRole('main').getByText('Physical Product', {exact: true})
  ).toBeVisible()
})

test('the search says why an Idea can not be merged', async ({page}) => {
  const {run, titles} = await logInAndCaptureIdeas(page, [
    'Tea-minded kettle',
    'Self-warming teapot',
    'Heated cup'
  ])
  const [kettle = '', teapot = '', cup = ''] = titles
  const samovar = `Samovar ${run}`
  await captureIdea(page, samovar, `${KETTLE_STATEMENT} ${run}`)
  await retypeToOther(page, await readIdeaId(page, samovar))
  await mergeIdeas(page, {
    titles: [kettle, teapot],
    merged: `Warm tea set ${run}`,
    coreStatement: `Tea things that stay warm ${run}`
  })
  await page.goto('/ideas')
  await openSpark(page, cup)
  await openMerge(page)
  await getSearch(page).fill(run)

  for (const {title, reason} of [
    {title: kettle, reason: 'Already merged'},
    {title: samovar, reason: 'Type Other, so it can’t be merged'},
    {title: cup, reason: 'Already in this Merge'}
  ]) {
    const row = page
      .getByRole('list', {name: 'Found Ideas', exact: true})
      .getByRole('button')
      .filter({has: page.getByText(title, {exact: true})})
    await expect(row.getByText(reason, {exact: true})).toBeVisible()
    await expect(row).toHaveAttribute('aria-disabled', 'true')
    // Playwright itself wouldn't press what says that it is disabled.
    await row.click({force: true})
  }
  await expect(
    page.getByRole('heading', {name: '1 Idea to merge', exact: true})
  ).toBeVisible()
  await getSearch(page).fill(`nothing ${run}`)
  await expect(
    page.getByText(`No Idea matches “nothing ${run}”.`, {exact: true})
  ).toBeVisible()
})

test('an unfinished Merge is kept over a reload and offered on every Idea in it, until it is cancelled', async ({
  page
}) => {
  const {run, titles} = await logInAndCaptureIdeas(page, [
    'Tea-minded kettle',
    'Self-warming teapot'
  ])
  const [kettle = '', teapot = ''] = titles
  const teapotId = await readIdeaId(page, teapot)
  const merged = `Warm tea set ${run}`
  await openSpark(page, kettle)
  await openMerge(page)
  await addToMerge(page, teapot)
  await getTitle(page).fill(merged)
  await page.reload()
  await expect(getTitle(page)).toHaveValue(merged)

  await page
    .getByRole('link', {name: `Back to the Idea: ${kettle}`, exact: true})
    .click()
  await expect(getHeading(page, kettle)).toBeVisible()
  const unfinished = page
    .getByRole('main')
    .getByText(
      `You have an unfinished Merge of ${kettle} and ${teapot}. Continue the Merge`,
      {exact: true}
    )
  await expect(unfinished).toBeVisible()
  await chooseForIdea(page, 'Continue the Merge')
  await expect(getTitle(page)).toHaveValue(merged)
  await expect(getSearch(page)).not.toBeFocused()

  await page.goto(`/ideas/${teapotId}`)
  await expect(unfinished).toBeVisible()
  await page
    .getByRole('link', {name: 'Continue the Merge', exact: true})
    .click()
  await expect(getTitle(page)).toHaveValue(merged)

  await page.getByRole('button', {name: 'Cancel', exact: true}).click()
  await expect(getHeading(page, teapot)).toBeVisible()
  await expect(unfinished).toHaveCount(0)
  await getMessage(page, 'Merge discarded')
    .getByRole('button', {name: 'Undo', exact: true})
    .click()
  await expect(getTitle(page)).toHaveValue(merged)
  await expect(
    page.getByRole('heading', {name: '2 Ideas to merge', exact: true})
  ).toBeVisible()
})

test('the confirmation names the Proposals that turn stale', async ({page}) => {
  const {
    kettle,
    teapot,
    merged: proposed
  } = await logInAndProposeMerge(page, randomSuffix())
  await openSpark(page, kettle)
  await openMerge(page)
  await addToMerge(page, teapot)
  await getTitle(page).fill(`Mine: ${kettle}`)
  await getCoreStatement(page).fill('My own Merge')
  await getMergeButton(page, 'Merge 2 Ideas …').click()

  await expect(
    page
      .getByRole('dialog')
      .getByRole('list', {name: 'Proposals that turn stale', exact: true})
      .getByRole('listitem')
  ).toHaveText([`Merge into “${proposed}” by E2E Agent`])
})

test('a Merge names an Idea that changed or can no longer be merged meanwhile, and keeps the text', async ({
  page
}) => {
  const {run, titles} = await logInAndCaptureIdeas(page, [
    'Tea-minded kettle',
    'Self-warming teapot',
    'Heated cup'
  ])
  const [kettle = '', teapot = '', cup = ''] = titles
  const teapotId = await readIdeaId(page, teapot)
  const cupId = await readIdeaId(page, cup)
  const merged = `Warm tea set ${run}`
  await openSpark(page, kettle)
  await openMerge(page)
  await addToMerge(page, teapot)
  await addToMerge(page, cup)
  await getTitle(page).fill(merged)
  await getCoreStatement(page).fill(`Tea things that stay warm ${run}`)

  const asked = await page.request.post(`/api/ideas/${teapotId}/questions`, {
    data: {text: KETTLE_QUESTION, blocking: false, version: 1}
  })
  expect(asked.ok()).toBe(true)
  await getMergeButton(page, 'Merge 3 Ideas …').click()
  await getMergeButton(page, 'Merge for good').click()
  await expect(page.getByRole('alert')).toContainText(
    `You asked a Question on “${teapot}” while you had this open, so nothing was merged.`
  )
  await expect(getTitle(page)).toHaveValue(merged)
  await page
    .getByRole('button', {name: 'Load the new version', exact: true})
    .click()
  await expect(
    page
      .getByRole('list', {name: 'It starts with', exact: true})
      .getByText('1 open Question', {exact: true})
  ).toBeVisible()

  await retypeToOther(page, cupId)
  await getMergeButton(page, 'Merge 3 Ideas …').click()
  await getMergeButton(page, 'Merge for good').click()
  await expect(page.getByRole('alert')).toContainText(
    `${cup} can no longer be merged and was left out, so nothing was merged.`
  )
  await expect(getTitle(page)).toHaveValue(merged)
  await getMergeButton(page, 'Merge 2 Ideas …').click()
  await getMergeButton(page, 'Merge for good').click()
  await expect(getHeading(page, merged)).toBeVisible()
})

test('a Merge names an Idea that changed while another one was captured over it', async ({
  page
}) => {
  const {run, titles} = await logInAndCaptureIdeas(page, [
    'Tea-minded kettle',
    'Self-warming teapot'
  ])
  const [kettle = '', teapot = ''] = titles
  const teapotId = await readIdeaId(page, teapot)
  await openSpark(page, kettle)
  await openMerge(page)
  await addToMerge(page, teapot)
  await getTitle(page).fill(`Warm tea set ${run}`)
  await getCoreStatement(page).fill(`Tea things that stay warm ${run}`)
  const asked = await page.request.post(`/api/ideas/${teapotId}/questions`, {
    data: {text: KETTLE_QUESTION, blocking: false, version: 1}
  })
  expect(asked.ok()).toBe(true)

  const cup = `Heated cup ${run}`
  const form = await openCapture(page)
  await fillCaptureForm(form, {
    title: cup,
    coreStatement: `${KETTLE_STATEMENT} ${run}`,
    ideaType: 'Software'
  })
  await form.getByRole('button', {name: 'Capture', exact: true}).click()
  await expect(form).toBeHidden()
  await getSearch(page).fill(cup)
  await expect(
    page
      .getByRole('list', {name: 'Found Ideas', exact: true})
      .getByText(cup, {exact: true})
  ).toBeVisible()

  await getMergeButton(page, 'Merge 2 Ideas …').click()
  await getMergeButton(page, 'Merge for good').click()
  await expect(page.getByRole('alert')).toContainText(
    `You asked a Question on “${teapot}” while you had this open, so nothing was merged.`
  )
})

test('a Merge whose session has ended leads to the login page and comes back with the text', async ({
  page,
  endSession
}) => {
  const {run, titles} = await logInAndCaptureIdeas(page, [
    'Tea-minded kettle',
    'Self-warming teapot'
  ])
  const [kettle = '', teapot = ''] = titles
  const merged = `Warm tea set ${run}`
  await openSpark(page, kettle)
  await openMerge(page)
  await addToMerge(page, teapot)
  await getTitle(page).fill(merged)
  await getCoreStatement(page).fill(`Tea things that stay warm ${run}`)
  await endSession()
  await getMergeButton(page, 'Merge 2 Ideas …').click()

  await expect(
    page.getByRole('link', {name: 'Log in with GitHub', exact: true})
  ).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await logInThroughFake(page)
  await expect(getTitle(page)).toHaveValue(merged)
  await expect(
    page.getByRole('heading', {name: '2 Ideas to merge', exact: true})
  ).toBeVisible()
})

test('a failed Merge keeps the text and can be tried again', async ({page}) => {
  const {run, titles} = await logInAndCaptureIdeas(page, [
    'Tea-minded kettle',
    'Self-warming teapot'
  ])
  const [kettle = '', teapot = ''] = titles
  const merged = `Warm tea set ${run}`
  await openSpark(page, kettle)
  await openMerge(page)
  await addToMerge(page, teapot)
  await getTitle(page).fill(merged)
  await getCoreStatement(page).fill(`Tea things that stay warm ${run}`)
  await page.route('**/api/merges', (route) => route.abort())
  await getMergeButton(page, 'Merge 2 Ideas …').click()
  await getMergeButton(page, 'Merge for good').click()
  await expect(page.getByRole('alert')).toContainText('so nothing was saved')
  await expect(getTitle(page)).toHaveValue(merged)

  await page.unroute('**/api/merges')
  await getMergeButton(page, 'Merge 2 Ideas …').click()
  await getMergeButton(page, 'Merge for good').click()
  await expect(getHeading(page, merged)).toBeVisible()
})

test('on the phone the button that merges stays at the bottom edge', async ({
  page
}) => {
  const {titles} = await logInAndCaptureIdeas(page, [
    'Tea-minded kettle',
    'Self-warming teapot'
  ])
  const [kettle = '', teapot = ''] = titles
  await page.setViewportSize({width: 390, height: 700})
  await openSpark(page, kettle)
  await openMerge(page)
  await addToMerge(page, teapot)
  const button = getMergeButton(page, 'Merge 2 Ideas …')

  for (const target of [
    page.getByRole('heading', {level: 1, name: 'Merge Ideas', exact: true}),
    getCoreStatement(page)
  ]) {
    await target.scrollIntoViewIfNeeded()
    await expect(button).toBeInViewport({ratio: 1})
  }
  await page.evaluate(() => {
    window.scrollTo(0, 0)
  })
  const box = await button.boundingBox()
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeGreaterThan(670)
  await expectNoSidewaysScroll(page)
})
