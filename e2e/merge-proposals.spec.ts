import {serveOnlyProposalsNaming} from './serve-only-proposals-naming.ts'
import {showIdeaGroup} from './show-idea-group.ts'
import {getWayBack} from './get-way-back.ts'
import {expect, type Locator, type Page, test} from '@playwright/test'
import {captureIdea} from './capture-idea.ts'
import {logInAndProposeMerge} from './log-in-and-propose-merge.ts'
import {MERGE_PROPOSAL_REASON} from './merge-proposal-reason.ts'
import {expectInHistory} from './expect-in-history.ts'
import {randomSuffix} from './random-suffix.ts'
import {tabUntilFocused} from './tab-until-focused.ts'

function locateIdeaLink(page: Page, title: string): Locator {
  return page.getByRole('link', {name: title, exact: true})
}

test('a person finds a proposed Merge on the Proposals page and approves it with the keyboard alone', async ({
  page
}) => {
  const {kettle, teapot, merged, coreStatement} = await logInAndProposeMerge(
    page,
    randomSuffix()
  )
  await serveOnlyProposalsNaming(page, merged)
  await showIdeaGroup(page, 'Spark')
  for (const [title, other] of [
    [kettle, teapot],
    [teapot, kettle]
  ] as const) {
    await expect(
      page
        .getByRole('listitem')
        .filter({has: locateIdeaLink(page, title)})
        .getByText(`Merge with ${other} to decide`, {exact: true})
    ).toBeVisible()
  }

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Proposals', exact: true})
    .click()
  const proposal = page
    .getByRole('list', {name: 'Proposals', exact: true})
    .getByRole('listitem')
    .filter({has: page.getByText(merged, {exact: true})})
  const originals = proposal.getByRole('list', {
    name: 'Ideas to Merge',
    exact: true
  })
  for (const title of [kettle, teapot]) {
    await expect(
      originals.getByRole('link', {name: title, exact: true})
    ).toBeVisible()
  }
  for (const text of [
    coreStatement,
    'Idea Type: Business',
    `Reason: ${MERGE_PROPOSAL_REASON}`
  ]) {
    await expect(proposal.getByText(text, {exact: true})).toBeVisible()
  }

  await tabUntilFocused(
    page,
    page.getByRole('button', {
      name: `Approve the Merge into ${merged}`,
      exact: true
    })
  )
  await page.keyboard.press('Enter')

  await expect(proposal).toBeHidden()
  await expect(
    page.getByRole('heading', {name: 'Proposals', exact: true, level: 1})
  ).toBeFocused()

  await page.goto('/ideas')
  await showIdeaGroup(page, 'Spark')
  await locateIdeaLink(page, merged).click()
  await expect(page.getByText(coreStatement, {exact: true})).toBeVisible()
  await expectInHistory(
    page,
    `Approved the Proposal by E2E Agent to merge "${kettle}" and "${teapot}" into "${merged}"`,
    {line: 'Approved a Merge Proposal by E2E Agent'}
  )
})

test('a person approves a Merge whose Title was taken after giving it another, and stays on the frozen Idea', async ({
  page
}) => {
  const run = randomSuffix()
  const {kettle, teapot, merged, coreStatement} = await logInAndProposeMerge(
    page,
    run
  )
  const editedTitle = `Tea set for everyone ${run}`
  await captureIdea(page, merged, `Another tea set ${run}`)
  await showIdeaGroup(page, 'Spark')
  await locateIdeaLink(page, kettle).click()

  await page
    .getByRole('button', {
      name: `Approve the Merge into ${merged}`,
      exact: true
    })
    .click()

  const title = page.getByRole('textbox', {name: 'Edited Title', exact: true})
  await expect(title).toBeFocused()
  await expect(title).toHaveValue(merged)
  await expect(title).toHaveAccessibleDescription(
    /Another Idea already has this Title\./
  )
  await expect(
    page.getByRole('textbox', {name: 'Edited Core Statement', exact: true})
  ).toHaveValue(coreStatement)
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type(editedTitle)
  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Approve as edited', exact: true})
  )
  await page.keyboard.press('Enter')

  await expect(
    page.getByRole('heading', {name: kettle, exact: true, level: 1})
  ).toBeFocused()
  await expectInHistory(
    page,
    `Approved the Proposal by E2E Agent to merge "${kettle}" and "${teapot}" into "${merged}", with the Title edited to "${editedTitle}"`,
    {line: 'Approved a Merge Proposal by E2E Agent'}
  )
  await locateIdeaLink(page, editedTitle).first().click()
  await expect(
    page.getByRole('heading', {name: editedTitle, exact: true, level: 1})
  ).toBeVisible()
})

test('a person rejects a proposed Merge with a reason with the keyboard alone', async ({
  page
}) => {
  const {kettle, teapot, merged} = await logInAndProposeMerge(
    page,
    randomSuffix()
  )
  const rejectionReason = 'One boils water, the other keeps tea'
  await showIdeaGroup(page, 'Spark')
  await locateIdeaLink(page, kettle).click()
  await expect(
    page
      .getByRole('list', {name: 'Ideas to Merge', exact: true})
      .getByRole('link', {name: teapot, exact: true})
  ).toBeVisible()

  await tabUntilFocused(
    page,
    page.getByRole('button', {
      name: `Reject the Merge into ${merged}`,
      exact: true
    })
  )
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('textbox', {name: 'Reason for rejecting', exact: true})
  ).toBeFocused()
  await page.keyboard.type(rejectionReason)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')

  await expect(
    page.getByRole('heading', {name: kettle, exact: true, level: 1})
  ).toBeFocused()
  const rejection = `Rejected the Proposal by E2E Agent to merge "${kettle}" and "${teapot}" into "${merged}", because: ${rejectionReason}`
  await expectInHistory(page, rejection, {
    line: 'Rejected a Merge Proposal by E2E Agent'
  })
  await getWayBack(page).click()
  await locateIdeaLink(page, teapot).click()
  await expectInHistory(page, rejection, {
    line: 'Rejected a Merge Proposal by E2E Agent'
  })
  await expect(
    page.getByRole('list', {name: 'Proposals', exact: true})
  ).toBeHidden()
})
