import {openRow} from './open-row.ts'
import {expect, type Page, test} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {chooseFromKeyboard} from './choose-from-keyboard.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {getIdeaGroup} from './get-idea-group.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {expectInHistory} from './expect-in-history.ts'
import {randomSuffix} from './random-suffix.ts'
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

function getMergeForm(page: Page) {
  return page.getByRole('region', {name: 'Merge Ideas', exact: true})
}

function getSelection(page: Page, title: string) {
  return page.getByRole('checkbox', {
    name: `Select to merge: ${title}`,
    exact: true
  })
}

test('a person merges three Ideas and opens the new Spark', async ({page}) => {
  const {run, titles} = await logInAndCaptureIdeas(page, [
    'Tea-minded kettle',
    'Self-warming teapot',
    'Heated cup'
  ])
  const [kettle = '', teapot = ''] = titles
  const merged = `Warm tea set ${run}`
  const form = getMergeForm(page)

  await page.getByRole('button', {name: 'Merge Ideas', exact: true}).click()
  await getSelection(page, kettle).check()
  await expect(
    form.getByLabel('Title', {exact: true})
  ).toHaveAccessibleDescription(
    'A new one, because the merged Ideas keep theirs.'
  )
  await form.getByLabel('Title', {exact: true}).fill(kettle)
  await form
    .getByLabel('Core Statement', {exact: true})
    .fill(`Tea things that stay warm ${run}`)
  await form.getByRole('combobox', {name: 'Idea Type', exact: true}).click()
  const ideaTypes = page.getByRole('listbox', {name: 'Idea Type', exact: true})
  await expect(page.getByRole('listbox')).toBeVisible()
  await expect(
    ideaTypes.getByRole('option', {name: 'Other', exact: true})
  ).toHaveCount(0)
  await ideaTypes
    .getByRole('option', {name: 'Physical Product', exact: true})
    .click()
  const submit = form.getByRole('button', {
    name: 'Merge into a new Spark',
    exact: true
  })
  await submit.click()
  await expect(
    form.getByText('Select at least two Ideas to merge.', {exact: true})
  ).toBeVisible()

  for (const title of titles) await getSelection(page, title).check()
  await expect(
    form
      .getByRole('list', {name: 'Selected Ideas', exact: true})
      .getByRole('listitem')
  ).toHaveText(titles)
  await submit.click()
  await expect(
    form.getByText('Another Idea already has this Title.', {exact: true})
  ).toBeVisible()

  await form.getByLabel('Title', {exact: true}).fill(merged)
  await submit.click()
  await expect(
    page.getByRole('heading', {level: 1, name: merged, exact: true})
  ).toBeVisible()
  await expect(
    page.getByText('Current stage: Spark', {exact: true})
  ).toBeVisible()
  const originals = page.getByRole('list', {name: 'Merged From', exact: true})
  await openRow(page, 'Links')
  await expect(originals.getByRole('link')).toHaveText(titles)
  await expect(originals.getByRole('button')).toHaveCount(0)

  await originals.getByRole('link', {name: teapot, exact: true}).click()
  await expect(
    page.getByRole('heading', {level: 1, name: teapot, exact: true})
  ).toBeVisible()
  await openRow(page, 'Links')
  await expect(
    page
      .getByRole('list', {name: 'Merged Into', exact: true})
      .getByRole('link', {name: merged, exact: true})
  ).toBeVisible()
  await expectInHistory(page, `Merged Into "${merged}" in a Merge`)
})

test('a person merges two Ideas with the keyboard alone', async ({page}) => {
  const {run, titles} = await logInAndCaptureIdeas(page, [
    'Tea-minded kettle',
    'Self-warming teapot'
  ])
  const merged = `Warm tea set ${run}`
  const form = getMergeForm(page)
  const heading = form.getByRole('heading', {name: 'Merge Ideas', exact: true})
  const open = page.getByRole('button', {name: 'Merge Ideas', exact: true})

  // The button stands below the Ideas, so a search shortens the way there.
  await tabUntilFocused(
    page,
    page.getByRole('searchbox', {name: 'Search Ideas', exact: true})
  )
  await page.keyboard.type(run)
  await expect(getIdeaGroup(page, 'All groups')).toHaveAccessibleName(
    'All groups 2'
  )
  await tabUntilFocused(page, open)
  await page.keyboard.press('Enter')
  await expect(heading).toBeFocused()
  await tabUntilFocused(
    page,
    form.getByRole('button', {name: 'Cancel', exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(open).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(heading).toBeFocused()

  for (const title of titles) {
    await tabUntilFocused(page, getSelection(page, title), {backwards: true})
    await page.keyboard.press('Space')
    await expect(getSelection(page, title)).toBeChecked()
  }
  await tabUntilFocused(page, form.getByLabel('Title', {exact: true}))
  await page.keyboard.type(merged)
  await page.keyboard.press('Tab')
  await page.keyboard.type(`Tea things that stay warm ${run}`)
  await page.keyboard.press('Tab')
  const ideaType = form.getByRole('combobox', {name: 'Idea Type', exact: true})
  await expect(ideaType).toBeFocused()
  await chooseFromKeyboard(page, ideaType, 'Business')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')

  await expect(
    page.getByRole('heading', {level: 1, name: merged, exact: true})
  ).toBeVisible()
})
