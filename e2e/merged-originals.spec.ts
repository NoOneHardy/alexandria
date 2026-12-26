import {getIdeaGroup} from './get-idea-group.ts'
import {expect, type Page, test} from '@playwright/test'
import {addLink} from './add-link.ts'
import {openRow} from './open-row.ts'
import {captureIdea} from './capture-idea.ts'
import {deleteShownIdea} from './delete-shown-idea.ts'
import {KETTLE_ANSWER} from './kettle-answer.ts'
import {KETTLE_ASSUMPTION} from './kettle-assumption.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_REFUTING_NOTE} from './kettle-refuting-note.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureRichIdea} from './log-in-and-capture-rich-idea.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {LONG_KETTLE_QUESTION} from './long-kettle-question.ts'
import {mergeIdeas} from './merge-ideas.ts'
import {expectInHistory} from './expect-in-history.ts'
import {randomSuffix} from './random-suffix.ts'
import {getStage} from './get-stage.ts'

const RECORD_NOTICE = 'It stays as a record and can’t be changed.'

function buildTitles(run: string) {
  return {
    kettle: `${KETTLE_TITLE} ${run}`,
    teapot: `Self-warming teapot ${run}`,
    merged: `Warm tea set ${run}`
  }
}

async function logInAndMergeTwoIdeas(
  page: Page
): Promise<ReturnType<typeof buildTitles>> {
  const run = randomSuffix()
  const titles = buildTitles(run)
  const {kettle, teapot, merged} = titles
  await logInAndOpenIdeas(page)
  for (const title of [kettle, teapot]) {
    await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  }
  await mergeIdeas(page, {
    titles: [kettle, teapot],
    merged,
    coreStatement: `Tea things that stay warm ${run}`
  })
  return titles
}

async function openIdea(page: Page, title: string): Promise<void> {
  await page.getByRole('link', {name: title, exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()
}

// The menu holds what is left to do with a merged original: deleting it.
const ROWS = [
  'Problems',
  'Scale',
  'Questions',
  'Assumptions',
  'First Step',
  'Notes',
  'Links'
]

// Opens every row the Idea has, so that nothing a row holds is left out.
async function expectNoControlsExceptMenuAndHistory(page: Page): Promise<void> {
  const main = page.getByRole('main')
  await expect(
    main.getByRole('button', {name: 'More for this Idea', exact: true})
  ).toBeVisible()
  let rowCount = 0
  for (const title of ROWS) {
    const row = main.getByRole('button', {name: title, exact: true})
    if ((await row.count()) === 0) continue
    rowCount++
    await openRow(page, title)
  }
  await expect(main.getByRole('button')).toHaveCount(rowCount + 2)
  await expect(
    main.getByRole('button', {name: 'More for this Idea', exact: true})
  ).toBeVisible()
  await expect(
    main
      .getByRole('button')
      .filter({has: page.getByText('History', {exact: true})})
  ).toBeVisible()
  for (const role of ['textbox', 'combobox', 'checkbox', 'radio'] as const) {
    await expect(main.getByRole(role)).toHaveCount(0)
  }
}

test('a person finds merged originals in their group, reads one and follows it to the new Idea', async ({
  page
}) => {
  // Filling every part of an Idea by hand takes many steps.
  test.slow()
  const run = randomSuffix()
  const {kettle, teapot, merged} = buildTitles(run)
  const problem = `${KETTLE_PROBLEM_TITLE} ${run}`
  await logInAndCaptureRichIdea(page, {
    title: kettle,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem
  })
  await page.getByRole('link', {name: 'All Ideas', exact: true}).click()
  await captureIdea(page, teapot, `A teapot that stays warm ${run}`)
  await openIdea(page, teapot)
  await addLink(page, 'Builds On', kettle)
  await expect(
    page.getByRole('list', {name: 'Builds On', exact: true})
  ).toBeVisible()
  await page.getByRole('button', {name: 'Shelve', exact: true}).click()
  await expect(
    page.getByText('Current stage: Shelved', {exact: true})
  ).toBeVisible()
  await page.getByRole('link', {name: 'All Ideas', exact: true}).click()
  await mergeIdeas(page, {
    titles: [kettle, teapot],
    merged,
    coreStatement: `Tea things that stay warm ${run}`
  })
  await page.getByRole('link', {name: 'All Ideas', exact: true}).click()

  const originals = page.getByRole('list', {name: 'Merged', exact: true})
  await page
    .getByRole('searchbox', {name: 'Search Ideas', exact: true})
    .fill(run)
  await getIdeaGroup(page, 'Merged').click()
  await expect(originals.getByRole('link')).toHaveText([kettle, teapot])
  for (const coreStatement of [
    `${KETTLE_STATEMENT} ${run}`,
    `A teapot that stays warm ${run}`
  ]) {
    await expect(
      originals.getByText(coreStatement, {exact: true})
    ).toBeVisible()
  }
  await expect(
    originals.getByRole('img', {name: 'Software, Merged', exact: true})
  ).toHaveCount(2)
  await expect(getIdeaGroup(page, 'Spark')).toHaveAccessibleName('Spark 1')
  for (const stage of ['Ready', 'Shelved']) {
    await expect(getIdeaGroup(page, stage)).toHaveAccessibleName(`${stage} 0`)
  }
  await page.getByRole('button', {name: 'Merge Ideas', exact: true}).click()
  await expect(originals.getByRole('link')).toHaveCount(2)
  await expect(originals.getByRole('checkbox')).toHaveCount(0)
  await getIdeaGroup(page, 'Spark').click()
  await expect(
    page.getByRole('checkbox', {
      name: `Select to merge: ${merged}`,
      exact: true
    })
  ).toBeVisible()
  await getIdeaGroup(page, 'Merged').click()

  await openIdea(page, teapot)
  await expect(
    page.getByText('Current stage: Shelved', {exact: true})
  ).toBeVisible()
  await expect(
    getStage(page).getByRole('img', {name: 'Software, Merged', exact: true})
  ).toBeVisible()
  await expectNoControlsExceptMenuAndHistory(page)
  await page
    .getByRole('button', {name: 'More for this Idea', exact: true})
    .click()
  await expect(page.getByRole('menuitem')).toHaveText(['Delete …'])
  await page.keyboard.press('Escape')

  await page
    .getByRole('list', {name: 'Builds On', exact: true})
    .getByRole('link', {name: kettle, exact: true})
    .click()
  await expect(
    page.getByText('Current stage: Ready', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('button', {name: 'First Step', exact: true})
  ).toHaveAccessibleDescription(KETTLE_FIRST_STEP)
  await expect(getStage(page).getByText('house', {exact: true})).toBeVisible()
  await expectNoControlsExceptMenuAndHistory(page)
  await expect(
    page.getByRole('link', {name: problem, exact: true})
  ).toBeVisible()
  const questions = page.getByRole('list', {name: 'Questions', exact: true})
  for (const text of [
    KETTLE_QUESTION,
    'Blocking',
    KETTLE_ANSWER,
    LONG_KETTLE_QUESTION,
    'Open'
  ]) {
    await expect(questions.getByText(text, {exact: true})).toBeVisible()
  }
  const assumptions = page.getByRole('list', {name: 'Assumptions', exact: true})
  for (const text of [
    KETTLE_ASSUMPTION,
    'State: Refuted',
    KETTLE_REFUTING_NOTE
  ]) {
    await expect(assumptions.getByText(text, {exact: true})).toBeVisible()
  }

  await page
    .getByText(`Merged into ${merged}. ${RECORD_NOTICE}`, {
      exact: true
    })
    .getByRole('link', {name: merged, exact: true})
    .click()
  await expect(
    page.getByRole('heading', {level: 1, name: merged, exact: true})
  ).toBeVisible()
  await page
    .getByRole('button', {name: 'More for this Idea', exact: true})
    .click()
  await expect(
    page.getByRole('menuitem', {name: 'Rename', exact: true})
  ).toBeVisible()
  await page.keyboard.press('Escape')
  const mergedFrom = page.getByRole('list', {name: 'Merged from', exact: true})
  await expect(mergedFrom.getByRole('link')).toHaveCount(2)
  for (const original of [kettle, teapot]) {
    await expect(
      mergedFrom.getByRole('link', {name: original, exact: true})
    ).toBeVisible()
  }
})

test('a merged original says that the new Idea was deleted and stays read-only', async ({
  page
}) => {
  const {kettle, merged} = await logInAndMergeTwoIdeas(page)

  await deleteShownIdea(page)
  await getIdeaGroup(page, 'Merged').click()
  await openIdea(page, kettle)

  await expect(
    page.getByText(
      `Merged into “${merged}”, which has since been deleted. ${RECORD_NOTICE}`,
      {exact: true}
    )
  ).toBeVisible()
  await expectNoControlsExceptMenuAndHistory(page)
})

test('a person deletes a merged original and the new Idea says that it is gone', async ({
  page
}) => {
  const {kettle, teapot, merged} = await logInAndMergeTwoIdeas(page)

  const mergedFrom = page.getByRole('list', {name: 'Merged from', exact: true})
  await mergedFrom.getByRole('link', {name: kettle, exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: kettle, exact: true})
  ).toBeVisible()
  await deleteShownIdea(page)
  await openIdea(page, merged)

  await expectInHistory(page, `Deleted the merged original "${kettle}"`)
  await openRow(page, 'Links')
  await expect(
    page.getByRole('list', {name: 'Merged From', exact: true}).getByRole('link')
  ).toHaveText([teapot])
  await expect(mergedFrom.getByRole('link')).toHaveText([teapot])
})
