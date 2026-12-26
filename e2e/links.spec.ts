import {expect, type Locator, type Page, test} from '@playwright/test'
import {addLink} from './add-link.ts'
import {getMessage} from './get-message.ts'
import {openRow} from './open-row.ts'
import {captureIdea} from './capture-idea.ts'
import {chooseFromKeyboard} from './choose-from-keyboard.ts'
import {KETTLE_FIRST_STEP} from './kettle-first-step.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {expectInHistory} from './expect-in-history.ts'
import {writeNote} from './write-note.ts'
import {randomSuffix} from './random-suffix.ts'
import {SECOND_KETTLE_STATEMENT} from './second-kettle-statement.ts'
import {tabUntilFocused} from './tab-until-focused.ts'
import {deleteShownIdea} from './delete-shown-idea.ts'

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
  await writeNote(page, 'A draft about the kettle')

  await addLink(page, 'Builds On', teapot)
  await expect(getLink(page, 'Builds On', teapot)).toBeVisible()
  await expectInHistory(page, `Added a Link: Builds On "${teapot}"`)
  await expect(page.getByText(CONFLICT_WARNING, {exact: true})).toBeHidden()

  await getLink(page, 'Builds On', teapot).click()
  await expectIdeaOpen(page, teapot)
  const notes = await openRow(page, 'Notes')
  await notes.getByRole('button', {name: 'Write a Note', exact: true}).click()
  await expect(
    notes.getByRole('textbox', {name: 'New Note', exact: true})
  ).toHaveValue('')
  await expect(
    page.getByRole('button', {name: 'Links', exact: true})
  ).toHaveAccessibleDescription(kettle)
  await openRow(page, 'Links')
  await expect(getLink(page, 'Built On By', kettle)).toBeVisible()
  await expectInHistory(page, `Added a Link: Built On By "${kettle}"`)

  await addLink(page, 'Conflicts With', kettle)
  await expect(page.getByText(CONFLICT_WARNING, {exact: true})).toBeVisible()
  await getLink(page, 'Conflicts With', kettle).click()
  await expectIdeaOpen(page, kettle)
  await openRow(page, 'Links')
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
  await expectInHistory(page, `Removed a Link: Conflicts With "${teapot}"`)

  await getMessage(page, 'Link removed')
    .getByRole('button', {name: 'Undo', exact: true})
    .click()
  await expect(getLink(page, 'Conflicts With', teapot)).toBeVisible()
})

test('a First Step that is not saved yet stays with its Idea when a Link is followed there and back', async ({
  page
}) => {
  const {kettle, teapot} = await logInAndOpenFirstOfTwoIdeas(page)
  const firstStep = page.getByRole('textbox', {name: 'First Step', exact: true})
  const writeFirstStep = page.getByRole('button', {
    name: 'Write the First Step',
    exact: true
  })
  await addLink(page, 'Builds On', teapot)
  await openRow(page, 'First Step')
  await writeFirstStep.click()
  await firstStep.fill(KETTLE_FIRST_STEP)

  await getLink(page, 'Builds On', teapot).click()

  await expectIdeaOpen(page, teapot)
  await expect(firstStep).toHaveCount(0)
  await openRow(page, 'First Step')
  await writeFirstStep.click()
  await expect(firstStep).toHaveValue('')

  await openRow(page, 'Links')
  await getLink(page, 'Built On By', kettle).click()

  await expectIdeaOpen(page, kettle)
  await expect(firstStep).toHaveCount(0)
  await openRow(page, 'First Step')
  await writeFirstStep.click()
  await expect(firstStep).toHaveValue(KETTLE_FIRST_STEP)
  await expect(
    page.getByText(
      'This is what you wrote earlier. The one concrete action that starts the work.',
      {exact: true}
    )
  ).toBeVisible()
})

test('adding a Link needs an Idea, and a Link the Idea has already is refused', async ({
  page
}) => {
  const {teapot} = await logInAndOpenFirstOfTwoIdeas(page)
  const links = await openRow(page, 'Links')
  await links
    .getByRole('button', {name: 'Link another Idea', exact: true})
    .click()

  await page.getByRole('button', {name: 'Add Link', exact: true}).click()
  await expect(
    page.getByText('Choose an Idea to link.', {exact: true})
  ).toBeVisible()
  const linkType = page.getByRole('combobox', {name: 'Link type', exact: true})
  await linkType.click()
  await expect(page.getByRole('listbox')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toBeHidden()
  await expect(linkType).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(linkType).toBeHidden()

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
  await deleteShownIdea(otherTab)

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
  await openRow(page, 'Links')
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

  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Links', exact: true})
  )
  await page.keyboard.press('Enter')
  const linkAnother = page.getByRole('button', {
    name: 'Link another Idea',
    exact: true
  })
  await tabUntilFocused(page, linkAnother)
  await page.keyboard.press('Enter')
  await expect(linkType).toBeFocused()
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
  await expect(linkAnother).toBeFocused()
  await tabUntilFocused(page, getLink(page, 'Alternative To', teapot), {
    backwards: true
  })
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', {level: 1, name: teapot, exact: true})
  ).toBeFocused()

  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Links', exact: true})
  )
  await page.keyboard.press('Enter')
  await tabUntilFocused(
    page,
    page.getByRole('button', {
      name: `Remove Link: Alternative To ${kettle}`,
      exact: true
    })
  )
  await page.keyboard.press('Enter')
  await expect(getLink(page, 'Alternative To', kettle)).toBeHidden()
  await expect(linkAnother).toBeFocused()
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
    page.getByRole('heading', {
      level: 1,
      name: 'This Idea could not be loaded',
      exact: true
    })
  ).toBeFocused()
})

test('a Link that could not be added says so in its form', async ({page}) => {
  const {teapot} = await logInAndOpenFirstOfTwoIdeas(page)
  await page.route('**/api/ideas/*/links', (route) =>
    route.fulfill({status: 500})
  )

  await addLink(page, 'Builds On', teapot)

  await expect(
    page.getByRole('region', {name: 'Links', exact: true}).getByRole('alert')
  ).toHaveText('The change was not saved.')
  await expect(
    page.getByRole('button', {name: 'Add Link', exact: true})
  ).toBeVisible()
})
