import {expect, type Locator, type Page, test} from '@playwright/test'
import {getCoreStatementProposal} from './get-core-statement-proposal.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {logInAndProposeOnTwoIdeas} from './log-in-and-propose-on-two-ideas.ts'
import {randomSuffix} from './random-suffix.ts'
import {serveOnlyProposalsNaming} from './serve-only-proposals-naming.ts'
import {showIdeaGroup} from './show-idea-group.ts'
import {tabUntilFocused} from './tab-until-focused.ts'

const OPEN_PROPOSAL_MARKER = 'Proposal to decide'

function locateIdeaRow(page: Page, title: string): Locator {
  return page
    .getByRole('listitem')
    .filter({has: page.getByRole('link', {name: title, exact: true})})
}

function locateProposal(page: Page, title: string): Locator {
  return page
    .getByRole('list', {name: 'Proposals', exact: true})
    .getByRole('link')
    .filter({
      has: page.getByText(`New Core Statement for “${title}”`, {exact: true})
    })
}

test('a person finds the open Proposals of two Ideas, marked in the list, newest first, and decides one on its Idea', async ({
  page
}) => {
  const run = randomSuffix()
  const {kettle, teapot} = await logInAndProposeOnTwoIdeas(page, run)
  await serveOnlyProposalsNaming(page, run)
  await page.goto('/ideas')
  for (const {title} of [kettle, teapot]) {
    await expect(
      locateIdeaRow(page, title).getByText(OPEN_PROPOSAL_MARKER, {
        exact: true
      })
    ).toBeVisible()
  }

  await tabUntilFocused(
    page,
    page
      .getByRole('navigation', {name: 'Main', exact: true})
      .getByRole('link', {name: 'Proposals', exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/proposals$/)
  for (const {title, proposed} of [kettle, teapot]) {
    await expect(
      locateProposal(page, title).getByText(proposed, {exact: true})
    ).toBeVisible()
  }
  const titles = await page
    .getByRole('list', {name: 'Proposals', exact: true})
    .getByRole('link')
    .allInnerTexts()
  const findPlace = (title: string): number =>
    titles.findIndex((text) => text.includes(title))
  expect(findPlace(teapot.title)).toBeLessThan(findPlace(kettle.title))

  await locateProposal(page, kettle.title).press('Enter')
  await getCoreStatementProposal(page)
    .getByRole('button', {name: 'Approve', exact: true})
    .click()
  await expect(page.getByText(kettle.proposed, {exact: true})).toBeVisible()

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Proposals', exact: true})
    .click()
  await expect(locateProposal(page, teapot.title)).toBeVisible()
  await expect(locateProposal(page, kettle.title)).toHaveCount(0)
  await page.goto('/ideas')
  await showIdeaGroup(page, 'Spark')
  await expect(
    locateIdeaRow(page, kettle.title).getByText(OPEN_PROPOSAL_MARKER, {
      exact: true
    })
  ).toBeHidden()
})

test('a person is told that no Proposal waits, or that only the Proposals could not be loaded, and tries again', async ({
  page
}) => {
  await logInAndOpenIdeas(page)
  await page.route('**/api/proposals?*', (route) => route.abort())
  await page.goto('/proposals')
  await expect(page.getByRole('alert')).toContainText(
    'The Proposals could not be loaded.'
  )

  await page.unroute('**/api/proposals?*')
  await page.route('**/api/proposals?*', (route) => route.fulfill({json: []}))
  await page.getByRole('button', {name: 'Try again', exact: true}).click()

  await expect(
    page.getByText(
      'No Proposal waits for a decision. Agents add them when they see something to improve.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {name: 'Proposals', exact: true, level: 1})
  ).toBeFocused()
})
