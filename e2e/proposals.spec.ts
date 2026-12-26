import {chooseForIdea} from './choose-for-idea.ts'
import {expect, type Page, test} from '@playwright/test'
import {expectInHistory} from './expect-in-history.ts'
import {getCoreStatementProposal} from './get-core-statement-proposal.ts'
import {getMessage} from './get-message.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_PROPOSAL_REASON} from './kettle-proposal-reason.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {logInAndCaptureGraduatedIdea} from './log-in-and-capture-graduated-idea.ts'
import {logInAndOpenProposedIdea} from './log-in-and-open-proposed-idea.ts'
import {proposeCoreStatement} from './propose-core-statement.ts'
import {randomSuffix} from './random-suffix.ts'
import {rewriteCoreStatement} from './rewrite-core-statement.ts'
import {tabUntilFocused} from './tab-until-focused.ts'

const PROPOSED_STATEMENT = 'A kettle that brews tea the way each person likes'

async function openProposedIdea(
  page: Page
): Promise<{run: string; proposed: string}> {
  const run = randomSuffix()
  const proposed = `${PROPOSED_STATEMENT} ${run}`
  await logInAndOpenProposedIdea(
    page,
    {coreStatement: proposed, reason: KETTLE_PROPOSAL_REASON},
    run
  )
  return {run, proposed}
}

async function expectDecided(page: Page): Promise<void> {
  await expect(getCoreStatementProposal(page)).toBeHidden()
  await expect(
    page.getByRole('main').getByRole('heading', {level: 1})
  ).toBeFocused()
}

async function rewriteElsewhere(
  page: Page,
  coreStatement: string
): Promise<void> {
  const elsewhere = await page.context().newPage()
  await elsewhere.goto(page.url())
  await rewriteCoreStatement(elsewhere, coreStatement)
  await elsewhere.close()
}

test('a person compares what an Agent proposed, approves it with the keyboard alone and restores the old text', async ({
  page
}) => {
  const {run, proposed} = await openProposedIdea(page)
  const old = `${KETTLE_STATEMENT} ${run}`
  const proposal = getCoreStatementProposal(page)
  await expect(page.getByText(old, {exact: true})).toBeVisible()
  await expect(proposal.getByRole('insertion').first()).toBeVisible()
  await expect(proposal.getByRole('deletion').first()).toBeVisible()
  await expect(
    proposal.getByText(KETTLE_PROPOSAL_REASON, {exact: true})
  ).toBeVisible()

  await tabUntilFocused(
    page,
    proposal.getByRole('button', {name: 'Approve', exact: true})
  )
  await page.keyboard.press('Enter')

  await expectDecided(page)
  await expect(page.getByText(proposed, {exact: true})).toBeVisible()
  await expect(getMessage(page, 'Proposal approved')).toBeVisible()
  await expectInHistory(
    page,
    `Approved the Proposal by E2E Agent to rewrite the Core Statement from "${old}" to "${proposed}"`,
    {line: 'Approved a Proposal by E2E Agent'}
  )

  await page
    .getByRole('button', {name: 'Restore old text', exact: true})
    .click()

  await expect(
    getMessage(
      page,
      'The old Core Statement is back. The Proposal stays decided.'
    )
  ).toBeVisible()
  await expect(page.getByText(old, {exact: true})).toBeVisible()
  await expect(getCoreStatementProposal(page)).toBeHidden()
})

test('a person edits a proposed Core Statement and approves it with the keyboard alone', async ({
  page
}) => {
  const {run, proposed} = await openProposedIdea(page)
  const edited = `A kettle that brews and remembers ${run}`
  const proposal = getCoreStatementProposal(page)
  const editButton = proposal.getByRole('button', {
    name: 'Edit first',
    exact: true
  })
  const editedStatement = proposal.getByRole('textbox', {
    name: 'Core Statement',
    exact: true
  })

  await tabUntilFocused(page, editButton)
  await page.keyboard.press('Enter')
  await expect(editedStatement).toBeFocused()
  await expect(editedStatement).toHaveValue(proposed)
  await tabUntilFocused(
    page,
    proposal.getByRole('button', {name: 'Cancel', exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(editButton).toBeFocused()

  await page.keyboard.press('Enter')
  await expect(editedStatement).toBeFocused()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.press('Delete')
  await page.keyboard.press('Tab')
  await expect(
    proposal.getByRole('button', {name: 'Approve this version', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(
    proposal.getByText('Say in a sentence what it is.', {exact: true})
  ).toBeVisible()
  await tabUntilFocused(page, editedStatement, {backwards: true})
  await page.keyboard.type(edited)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')

  await expectDecided(page)
  await expect(page.getByText(edited, {exact: true})).toBeVisible()
  await expectInHistory(
    page,
    `Approved the Proposal by E2E Agent to rewrite the Core Statement from "${KETTLE_STATEMENT} ${run}" to "${proposed}", edited to "${edited}"`,
    {line: 'Approved a Proposal by E2E Agent'}
  )
})

test('a person is told that rejecting is final and rejects a Proposal with a reason with the keyboard alone', async ({
  page
}) => {
  const {run, proposed} = await openProposedIdea(page)
  const rejectionReason = 'Remembering how people take tea is the point of it'
  const proposal = getCoreStatementProposal(page)

  await tabUntilFocused(
    page,
    proposal.getByRole('button', {name: 'Reject …', exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(
    proposal.getByRole('textbox', {name: 'Reason', exact: true})
  ).toBeFocused()
  await expect(
    proposal.getByRole('textbox', {name: 'Reason', exact: true})
  ).toHaveAccessibleDescription(
    'Optional. Agents can read it and do better next time. Rejecting can’t be undone.'
  )
  await page.keyboard.type(rejectionReason)
  await page.keyboard.press('Tab')
  await expect(
    proposal.getByRole('button', {name: 'Reject Proposal', exact: true})
  ).toBeFocused()
  await page.keyboard.press('Enter')

  await expectDecided(page)
  await expect(getMessage(page, 'Proposal rejected')).toBeVisible()
  await expect(
    page.getByText(`${KETTLE_STATEMENT} ${run}`, {exact: true})
  ).toBeVisible()
  await expectInHistory(
    page,
    `Rejected the Proposal by E2E Agent to rewrite the Core Statement to "${proposed}", because: ${rejectionReason}`,
    {line: 'Rejected a Proposal by E2E Agent'}
  )
})

test('a person whose Proposal was overtaken makes what they wrote the Core Statement, also after a reload', async ({
  page
}) => {
  const {run} = await openProposedIdea(page)
  const typed = `A kettle that brews and remembers ${run}`
  const proposal = getCoreStatementProposal(page)
  await proposal.getByRole('button', {name: 'Edit first', exact: true}).click()
  await proposal
    .getByRole('textbox', {name: 'Core Statement', exact: true})
    .fill(typed)
  await rewriteElsewhere(page, `A kettle that listens ${run}`)

  await proposal
    .getByRole('button', {name: 'Approve this version', exact: true})
    .click()

  await expectDecided(page)
  await expect(page.getByRole('alert')).toContainText(
    'Another change overtook this Proposal, so it can no longer be decided. Nothing was saved.'
  )
  await page.reload()
  await expect(page.getByRole('alert')).toContainText(typed)
  await page
    .getByRole('button', {name: 'Use it as the Core Statement', exact: true})
    .click()

  await expect(getMessage(page, 'Core Statement rewritten')).toBeVisible()
  await expect(page.getByRole('alert')).toBeHidden()
  await expect(page.getByText(typed, {exact: true})).toBeVisible()
})

test('a Proposal on a Graduated Idea is one line that opens when pressed and leaves the Hand-off Brief as it was', async ({
  page
}) => {
  const run = randomSuffix()
  await logInAndCaptureGraduatedIdea(page, {
    title: `Tea-minded kettle ${run}`,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  await proposeCoreStatement(page, {
    coreStatement: `${PROPOSED_STATEMENT} ${run}`,
    reason: KETTLE_PROPOSAL_REASON
  })
  const proposal = getCoreStatementProposal(page)
  const line = proposal.getByRole('button', {
    name: 'E2E Agent proposes a new Core Statement',
    exact: true
  })
  const approve = proposal.getByRole('button', {name: 'Approve', exact: true})
  await expect(line).toHaveAttribute('aria-expanded', 'false')
  await expect(approve).toBeHidden()

  await tabUntilFocused(page, line)
  await page.keyboard.press('Enter')

  await expect(
    proposal.getByRole('heading', {
      name: 'E2E Agent proposes a new Core Statement',
      exact: true
    })
  ).toBeFocused()
  await expect(
    proposal.getByText('The Hand-off Brief stays as it was.', {exact: true})
  ).toBeVisible()
  await approve.click()
  await expectDecided(page)
  await expect(
    page.getByText(`${PROPOSED_STATEMENT} ${run}`, {exact: true})
  ).toBeVisible()
})

test('an open Proposal leaves the view when a person rewrites the Core Statement', async ({
  page
}) => {
  const {run} = await openProposedIdea(page)
  await expect(getCoreStatementProposal(page)).toBeVisible()

  await rewriteCoreStatement(page, `A kettle that listens ${run}`)

  await expect(getCoreStatementProposal(page)).toBeHidden()
})

test('a person is told an approval was saved when the Idea cannot be loaded again', async ({
  page
}) => {
  const {proposed} = await openProposedIdea(page)
  const approve = getCoreStatementProposal(page).getByRole('button', {
    name: 'Approve',
    exact: true
  })
  await expect(approve).toBeVisible()
  await page.route('**/api/ideas/*/building-set', (route) => route.abort())

  await approve.click()

  await expect(page.getByRole('alert')).toContainText(
    'Your change is saved, but the page could not be updated.'
  )
  await page.unroute('**/api/ideas/*/building-set')
  await page.getByRole('button', {name: 'Load again', exact: true}).click()
  await expect(page.getByText(proposed, {exact: true})).toBeVisible()
  await expect(page.getByRole('alert')).toBeHidden()
})

test('a person works on an Idea whose Proposals cannot be loaded, and sees them once they can', async ({
  page
}) => {
  const {run} = await openProposedIdea(page)
  await page.route('**/api/ideas/*/proposals', (route) => route.abort())
  await page.reload()

  await chooseForIdea(page, 'Rename')
  await page
    .getByRole('textbox', {name: 'Title', exact: true})
    .fill(`Listening kettle ${run}`)
  await page.getByRole('button', {name: 'Rename', exact: true}).click()
  await expect(getMessage(page, 'Title changed')).toBeVisible()

  await page.unroute('**/api/ideas/*/proposals')
  await page.reload()

  await expect(getCoreStatementProposal(page)).toBeVisible()
})

test('a person approves on another try, right where the Proposal says that it was not approved', async ({
  page
}) => {
  const {proposed} = await openProposedIdea(page)
  const proposal = getCoreStatementProposal(page)
  await page.route('**/api/proposals/*/approve', (route) =>
    route.fulfill({status: 500})
  )
  await proposal.getByRole('button', {name: 'Approve', exact: true}).click()
  await expect(proposal.getByRole('alert')).toContainText(
    'The change was not saved.'
  )

  await page.unroute('**/api/proposals/*/approve')
  await proposal.getByRole('button', {name: 'Try again', exact: true}).click()

  await expect(page.getByText(proposed, {exact: true})).toBeVisible()
  await expect(page.getByRole('alert')).toHaveCount(0)
})
