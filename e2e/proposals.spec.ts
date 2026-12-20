import {expect, type Locator, type Page, test} from '@playwright/test'
import {KETTLE_PROPOSAL_REASON} from './kettle-proposal-reason.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {logInAndOpenProposedIdea} from './log-in-and-open-proposed-idea.ts'
import {randomSuffix} from './random-suffix.ts'
import {tabUntilFocused} from './tab-until-focused.ts'

const PROPOSED_STATEMENT = 'A kettle that brews tea the way each person likes'

function locateProposals(page: Page): Locator {
  return page.getByRole('list', {name: 'Proposals', exact: true})
}

function locateHistory(page: Page): Locator {
  return page.getByRole('list', {name: 'Notes and history', exact: true})
}

async function expectDecided(page: Page): Promise<void> {
  await expect(
    page.getByText('No Proposal is open.', {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {name: 'Proposals', exact: true})
  ).toBeFocused()
}

test('a person reads what an Agent proposed and approves it with the keyboard alone', async ({
  page
}) => {
  const run = randomSuffix()
  const proposed = `${PROPOSED_STATEMENT} ${run}`
  await logInAndOpenProposedIdea(
    page,
    {coreStatement: proposed, reason: KETTLE_PROPOSAL_REASON},
    run
  )
  const proposals = locateProposals(page)
  await expect(proposals.getByText(proposed, {exact: true})).toBeVisible()
  await expect(
    proposals.getByText(`Reason: ${KETTLE_PROPOSAL_REASON}`, {exact: true})
  ).toBeVisible()
  await expect(proposals.getByRole('listitem')).toContainText(
    'Ada Lovelace through E2E Agent'
  )

  await tabUntilFocused(
    page,
    page.getByRole('button', {name: `Approve ${proposed}`, exact: true})
  )
  await page.keyboard.press('Enter')

  await expectDecided(page)
  await expect(
    page.getByRole('textbox', {name: 'Core Statement', exact: true})
  ).toHaveValue(proposed)
  await expect(
    locateHistory(page).getByText(
      `Approved the Proposal by E2E Agent to rewrite the Core Statement from "${KETTLE_STATEMENT} ${run}" to "${proposed}"`,
      {exact: true}
    )
  ).toBeVisible()
})

test('a person edits a proposed Core Statement and approves it with the keyboard alone', async ({
  page
}) => {
  const run = randomSuffix()
  const proposed = `${PROPOSED_STATEMENT} ${run}`
  const edited = `A kettle that brews and remembers ${run}`
  await logInAndOpenProposedIdea(
    page,
    {coreStatement: proposed, reason: KETTLE_PROPOSAL_REASON},
    run
  )
  const editButton = page.getByRole('button', {
    name: `Edit ${proposed}`,
    exact: true
  })
  const editedStatement = page.getByRole('textbox', {
    name: 'Edited Core Statement',
    exact: true
  })

  await tabUntilFocused(page, editButton)
  await page.keyboard.press('Enter')
  await expect(editedStatement).toBeFocused()
  await expect(editedStatement).toHaveValue(proposed)
  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Cancel', exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(editButton).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(editedStatement).toBeFocused()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.press('Delete')
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('button', {name: 'Approve as edited', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(
    page.getByText('Write what the Idea is.', {exact: true})
  ).toBeVisible()
  await tabUntilFocused(page, editedStatement, {backwards: true})
  await page.keyboard.type(edited)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')

  await expectDecided(page)
  await expect(
    page.getByRole('textbox', {name: 'Core Statement', exact: true})
  ).toHaveValue(edited)
  await expect(
    locateHistory(page).getByText(
      `Approved the Proposal by E2E Agent to rewrite the Core Statement from "${KETTLE_STATEMENT} ${run}" to "${proposed}", edited to "${edited}"`,
      {exact: true}
    )
  ).toBeVisible()
})

test('a person rejects a Proposal with a reason with the keyboard alone', async ({
  page
}) => {
  const run = randomSuffix()
  const proposed = `${PROPOSED_STATEMENT} ${run}`
  const rejectionReason = 'Remembering how people take tea is the point of it'
  await logInAndOpenProposedIdea(
    page,
    {coreStatement: proposed, reason: KETTLE_PROPOSAL_REASON},
    run
  )

  await tabUntilFocused(
    page,
    page.getByRole('button', {name: `Reject ${proposed}`, exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('textbox', {name: 'Reason for rejecting', exact: true})
  ).toBeFocused()
  await page.keyboard.type(rejectionReason)
  await page.keyboard.press('Tab')
  await expect(
    page.getByRole('button', {name: 'Reject Proposal', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Enter')

  await expectDecided(page)
  await expect(
    page.getByRole('textbox', {name: 'Core Statement', exact: true})
  ).toHaveValue(`${KETTLE_STATEMENT} ${run}`)
  await expect(
    locateHistory(page).getByText(
      `Rejected the Proposal by E2E Agent to rewrite the Core Statement to "${proposed}", because: ${rejectionReason}`,
      {exact: true}
    )
  ).toBeVisible()
})

test('an open Proposal leaves the view when a person rewrites the Core Statement', async ({
  page
}) => {
  const run = randomSuffix()
  await logInAndOpenProposedIdea(
    page,
    {
      coreStatement: `${PROPOSED_STATEMENT} ${run}`,
      reason: KETTLE_PROPOSAL_REASON
    },
    run
  )
  await expect(locateProposals(page)).toBeVisible()

  await page
    .getByRole('textbox', {name: 'Core Statement', exact: true})
    .fill(`A kettle that listens ${run}`)
  await page.getByRole('button', {name: 'Rewrite', exact: true}).click()

  await expect(
    page.getByText('No Proposal is open.', {exact: true})
  ).toBeVisible()
})

test('a person is told an approval was saved when the Idea cannot be loaded again', async ({
  page
}) => {
  const run = randomSuffix()
  const proposed = `${PROPOSED_STATEMENT} ${run}`
  await logInAndOpenProposedIdea(
    page,
    {coreStatement: proposed, reason: KETTLE_PROPOSAL_REASON},
    run
  )
  const approve = page.getByRole('button', {
    name: `Approve ${proposed}`,
    exact: true
  })
  await expect(approve).toBeVisible()
  await page.route('**/api/ideas/*/proposals', (route) => route.abort())

  await approve.click()

  await expect(page.getByRole('alert')).toContainText(
    'The change was saved, but the Idea could not be loaded again.'
  )
  await page.unroute('**/api/ideas/*/proposals')
  await page.getByRole('button', {name: 'Reload the Idea', exact: true}).click()
  await expect(
    page.getByRole('textbox', {name: 'Core Statement', exact: true})
  ).toHaveValue(proposed)
  await expect(page.getByRole('alert')).toBeHidden()
})
