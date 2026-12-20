import {expect, type Locator, type Page, test} from '@playwright/test'
import {addLink} from './add-link.ts'
import {captureIdea} from './capture-idea.ts'
import {chooseFromKeyboard} from './choose-from-keyboard.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {randomSuffix} from './random-suffix.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {tabUntilFocused} from './tab-until-focused.ts'

const CONFLICT_WARNING =
  'Warning: this Idea conflicts with another, so they can’t both hold.'

async function logInAndOpenFirstOfTwoIdeas(
  page: Page
): Promise<{kettle: string; teapot: string}> {
  const run = randomSuffix()
  const kettle = `${KETTLE_TITLE} ${run}`
  const teapot = `Self-warming teapot ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, kettle, `${KETTLE_STATEMENT} ${run}`)
  await captureIdea(page, teapot, `${SECOND_KETTLE_STATEMENT} ${run}`)
  await page.getByRole('link', {name: kettle, exact: true}).click()
  await expectIdeaOpen(page, kettle)
  return {kettle, teapot}
}

async function expectIdeaOpen(page: Page, title: string): Promise<void> {
  await expect(
    page.getByRole('heading', {level: 1, name: title, exact: true})
  ).toBeVisible()
}

function getLink(page: Page, group: string, linkedTitle: string): Locator {
  return page
    .getByRole('region', {name: 'Links', exact: true})
    .getByRole('list', {name: group, exact: true})
    .getByRole('link', {name: linkedTitle, exact: true})
}

test('a person links two Ideas, moves between them and removes the Link', async ({
  page
}) => {
  const {kettle, teapot} = await logInAndOpenFirstOfTwoIdeas(page)
  const history = page.getByRole('list', {
    name: 'Notes and history',
    exact: true
  })
  await page
    .getByLabel('New note', {exact: true})
    .fill('A draft about the kettle')

  await addLink(page, 'Builds On', teapot)
  await expect(getLink(page, 'Builds On', teapot)).toBeVisible()
  await expect(
    history.getByText(`Added a Link: Builds On "${teapot}"`, {exact: true})
  ).toBeVisible()
  await expect(page.getByText(CONFLICT_WARNING, {exact: true})).toBeHidden()

  await getLink(page, 'Builds On', teapot).click()
  await expectIdeaOpen(page, teapot)
  await expect(page.getByLabel('New note', {exact: true})).toHaveValue('')
  await expect(getLink(page, 'Built On By', kettle)).toBeVisible()
  await expect(
    history.getByText(`Added a Link: Built On By "${kettle}"`, {exact: true})
  ).toBeVisible()

  await addLink(page, 'Conflicts With', kettle)
  await expect(page.getByText(CONFLICT_WARNING, {exact: true})).toBeVisible()
  await getLink(page, 'Conflicts With', kettle).click()
  await expectIdeaOpen(page, kettle)
  await expect(getLink(page, 'Conflicts With', teapot)).toBeVisible()
  await expect(page.getByText(CONFLICT_WARNING, {exact: true})).toBeVisible()

  await page
    .getByRole('button', {
      name: `Remove Link: Conflicts With ${teapot}`,
      exact: true
    })
    .click()
  await expect(getLink(page, 'Conflicts With', teapot)).toBeHidden()
  await expect(page.getByText(CONFLICT_WARNING, {exact: true})).toBeHidden()
  await expect(getLink(page, 'Builds On', teapot)).toBeVisible()
  await expect(
    history.getByText(`Removed a Link: Conflicts With "${teapot}"`, {
      exact: true
    })
  ).toBeVisible()
})

test('a First Step that was not saved stays behind when following a Link', async ({
  page
}) => {
  const {teapot} = await logInAndOpenFirstOfTwoIdeas(page)
  const firstStep = page.getByRole('textbox', {name: 'First Step', exact: true})
  await addLink(page, 'Builds On', teapot)
  await firstStep.fill(KETTLE_FIRST_STEP)

  await getLink(page, 'Builds On', teapot).click()

  await expectIdeaOpen(page, teapot)
  await expect(firstStep).toHaveValue('')
})

test('adding a Link needs an Idea, and a Link the Idea has already is refused', async ({
  page
}) => {
  const {teapot} = await logInAndOpenFirstOfTwoIdeas(page)

  await page.getByRole('button', {name: 'Add Link', exact: true}).click()
  await expect(
    page.getByText('Choose an Idea to link.', {exact: true})
  ).toBeVisible()

  await addLink(page, 'Alternative To', teapot)
  await expect(getLink(page, 'Alternative To', teapot)).toBeVisible()
  await addLink(page, 'Alternative To', teapot)
  await expect(
    page.getByText('This Idea already has this Link.', {exact: true})
  ).toBeVisible()
})

test('an Idea deleted meanwhile is refused as a Link and no longer offered', async ({
  page
}) => {
  const {teapot} = await logInAndOpenFirstOfTwoIdeas(page)
  const otherTab = await page.context().newPage()
  await otherTab.goto('/ideas')
  await otherTab.getByRole('link', {name: teapot, exact: true}).click()
  await otherTab.getByRole('button', {name: 'Delete Idea', exact: true}).click()
  await otherTab
    .getByRole('dialog')
    .getByRole('button', {name: 'Delete', exact: true})
    .click()
  await expect(otherTab).toHaveURL(/\/ideas$/)

  await addLink(page, 'Builds On', teapot)

  await expect(
    page.getByText('This Idea can no longer be linked. Choose another.', {
      exact: true
    })
  ).toBeVisible()
  await page.getByRole('combobox', {name: 'Idea to link', exact: true}).click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await expect(
    page.getByRole('option', {name: teapot, exact: true})
  ).toHaveCount(0)
})

test('an Idea still opens when the other Ideas cannot be loaded', async ({
  page
}) => {
  const {kettle} = await logInAndOpenFirstOfTwoIdeas(page)
  await page.route('**/api/ideas', (route) => route.fulfill({status: 500}))

  await page.reload()

  await expectIdeaOpen(page, kettle)
  await expect(
    page.getByText(
      'The other Ideas could not be loaded, so none can be linked now.',
      {exact: true}
    )
  ).toBeVisible()
})

test('a person adds, follows and removes a Link with the keyboard alone', async ({
  page
}) => {
  const {kettle, teapot} = await logInAndOpenFirstOfTwoIdeas(page)
  const linkType = page.getByRole('combobox', {name: 'Link type', exact: true})
  const linkedIdea = page.getByRole('combobox', {
    name: 'Idea to link',
    exact: true
  })

  await tabUntilFocused(page, linkType)
  await chooseFromKeyboard(page, linkType, 'Alternative To')
  await page.keyboard.press('Tab')
  await expect(linkedIdea).toBeFocused()
  await chooseFromKeyboard(page, linkedIdea, teapot)
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('button', {name: 'Add Link', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Enter')

  await expect(getLink(page, 'Alternative To', teapot)).toBeVisible()
  await tabUntilFocused(page, getLink(page, 'Alternative To', teapot), {
    backwards: true
  })
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', {level: 1, name: teapot, exact: true})
  ).toBeFocused()

  await tabUntilFocused(
    page,
    page.getByRole('button', {
      name: `Remove Link: Alternative To ${kettle}`,
      exact: true
    })
  )
  await page.keyboard.press('Enter')
  await expect(getLink(page, 'Alternative To', kettle)).toBeHidden()
  await expect(
    page.getByRole('heading', {name: 'Links', exact: true})
  ).toBeFocused()
})

test('the focus moves to the error when a linked Idea cannot be loaded', async ({
  page
}) => {
  const {teapot} = await logInAndOpenFirstOfTwoIdeas(page)
  await addLink(page, 'Builds On', teapot)
  const link = getLink(page, 'Builds On', teapot)
  await expect(link).toBeVisible()
  await page.route('**/api/ideas/*', (route) => route.abort())

  await link.press('Enter')

  await expect(
    page.getByText('The Idea could not be loaded. It may have been deleted.', {
      exact: true
    })
  ).toBeFocused()
})
