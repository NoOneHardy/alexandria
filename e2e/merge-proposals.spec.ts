import {serveOnlyProposalsNaming} from './serve-only-proposals-naming.ts'
import {showIdeaGroup} from './show-idea-group.ts'
import {getMessage} from './get-message.ts'
import {expectBelow} from './expect-below.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {readIdeaId} from './read-idea-id.ts'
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

function getDecisionLink(page: Page, merged: string): Locator {
  return page.getByRole('link', {
    name: `Compare and decide the Merge into “${merged}”`,
    exact: true
  })
}

function getApproveButton(page: Page): Locator {
  return page.getByRole('button', {name: 'Approve Merge …', exact: true})
}

// From the page of one of its Ideas.
async function openMergeProposal(
  page: Page,
  kettle: string,
  teapot: string,
  merged: string
): Promise<void> {
  await showIdeaGroup(page, 'Spark')
  await locateIdeaLink(page, kettle).click()
  await expect(
    page.getByText(`With ${teapot} into one new Spark, “${merged}”.`, {
      exact: true
    })
  ).toBeVisible()
  await getDecisionLink(page, merged).click()
  await expect(
    page.getByRole('heading', {
      name: 'E2E Agent proposes a Merge',
      exact: true,
      level: 1
    })
  ).toBeFocused()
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
    .getByRole('link')
    .filter({has: page.getByText(`Merge into “${merged}”`, {exact: true})})
  await expect(
    proposal.getByText(`${kettle} and ${teapot}`, {exact: true})
  ).toBeVisible()
  await proposal.press('Enter')

  await expect(
    page.getByRole('heading', {name: merged, exact: true, level: 2})
  ).toBeVisible()
  await expect(page.getByText(coreStatement, {exact: true})).toBeVisible()
  await expect(
    page.getByText(MERGE_PROPOSAL_REASON, {exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('main').getByRole('link', {name: 'Proposals', exact: true})
  ).toBeVisible()
  await tabUntilFocused(page, getApproveButton(page))
  await page.keyboard.press('Enter')
  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Approve for good', exact: true})
  )
  await page.keyboard.press('Enter')

  await expect(
    page.getByRole('heading', {name: merged, exact: true, level: 1})
  ).toBeFocused()
  await expect(
    getMessage(page, `2 Ideas merged into “${merged}”`)
  ).toBeVisible()
  await expectInHistory(
    page,
    `Approved the Proposal by E2E Agent to merge "${kettle}" and "${teapot}" into "${merged}"`,
    {line: 'Approved a Merge Proposal by E2E Agent'}
  )
  await page.goto('/proposals')
  await expect(proposal).toHaveCount(0)
})

test('a person approves a Merge whose Title was taken after giving it another', async ({
  page
}) => {
  const run = randomSuffix()
  const {kettle, teapot, merged, coreStatement} = await logInAndProposeMerge(
    page,
    run
  )
  const editedTitle = `Tea set for everyone ${run}`
  await captureIdea(page, merged, `Another tea set ${run}`)
  await openMergeProposal(page, kettle, teapot, merged)

  await tabUntilFocused(page, getApproveButton(page))
  await page.keyboard.press('Enter')

  const title = page.getByRole('textbox', {name: 'Title', exact: true})
  await expect(title).toBeFocused()
  await expect(title).toHaveValue(merged)
  await expect(title).toHaveAccessibleDescription(
    /Another Idea already has this Title\./
  )
  await expect(
    page.getByRole('textbox', {name: 'Core Statement', exact: true})
  ).toHaveValue(coreStatement)
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type(editedTitle)
  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Approve this version …', exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('heading', {
      name: `Merge 2 Ideas into “${editedTitle}”?`,
      exact: true
    })
  ).toBeFocused()
  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Approve for good', exact: true})
  )
  await page.keyboard.press('Enter')

  await expect(
    page.getByRole('heading', {name: editedTitle, exact: true, level: 1})
  ).toBeVisible()
  await expect(
    getMessage(page, `2 Ideas merged into “${editedTitle}”`)
  ).toBeVisible()
  await expectInHistory(
    page,
    `Approved the Proposal by E2E Agent to merge "${kettle}" and "${teapot}" into "${merged}", with the Title edited to "${editedTitle}"`,
    {line: 'Approved a Merge Proposal by E2E Agent'}
  )
})

test('a person rejects a proposed Merge with a reason with the keyboard alone and is back on the Idea', async ({
  page
}) => {
  const {kettle, teapot, merged} = await logInAndProposeMerge(
    page,
    randomSuffix()
  )
  const rejectionReason = 'One boils water, the other keeps tea'
  await openMergeProposal(page, kettle, teapot, merged)

  await tabUntilFocused(
    page,
    page.getByRole('button', {name: 'Reject …', exact: true})
  )
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('textbox', {name: 'Reason', exact: true})
  ).toBeFocused()
  await page.keyboard.type(rejectionReason)
  await page.keyboard.press('Tab')
  await page.keyboard.press('Enter')

  await expect(
    getMessage(page, `Merge into “${merged}” rejected`)
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {name: kettle, exact: true, level: 1})
  ).toBeFocused()
  await expect(getDecisionLink(page, merged)).toHaveCount(0)
  await expectInHistory(
    page,
    `Rejected the Proposal by E2E Agent to merge "${kettle}" and "${teapot}" into "${merged}", because: ${rejectionReason}`,
    {line: 'Rejected a Merge Proposal by E2E Agent'}
  )
})

test('a person turns a proposed Merge into one by hand, which makes the Proposal stale', async ({
  page
}) => {
  const run = randomSuffix()
  const {kettle, teapot, merged} = await logInAndProposeMerge(page, run)
  await openMergeProposal(page, kettle, teapot, merged)
  const address = page.url()

  await page
    .getByRole('button', {name: 'Merge these yourself', exact: true})
    .click()

  await expect(
    page.getByText(
      'Started from a Proposal. Change whatever you like. The Proposal stays open until you merge.',
      {exact: true}
    )
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {name: '2 Ideas to merge', exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('radio', {name: 'Business', exact: true})
  ).toBeChecked()
  await page.goBack()
  await page.getByRole('button', {name: 'Edit first', exact: true}).click()
  const title = page.getByRole('textbox', {name: 'Title', exact: true})
  await title.fill(`Mine ${run}`)
  await page
    .getByRole('button', {name: 'Merge these yourself', exact: true})
    .click()
  const replaced = getMessage(page, 'Title and Core Statement replaced')
  await expect(title).toHaveValue(`Mine ${run}`)
  await replaced.getByRole('button', {name: 'Undo', exact: true}).click()
  await expect(title).toHaveValue(merged)
  await title.fill(`Mine ${run}`)
  await page.getByRole('button', {name: 'Merge 2 Ideas …', exact: true}).click()
  await expect(
    page
      .getByRole('list', {name: 'Proposals that turn stale', exact: true})
      .getByRole('listitem')
  ).toContainText([`Merge into “${merged}” by E2E Agent`])
  await page.getByRole('button', {name: 'Merge for good', exact: true}).click()
  await expect(
    page.getByRole('heading', {name: `Mine ${run}`, exact: true, level: 1})
  ).toBeVisible()

  await page.goto(address)
  await expect(
    page.getByText(`“${kettle}” and “${teapot}” went into “Mine ${run}”.`, {
      exact: true
    })
  ).toBeVisible()
})

test('a change since the Ideas were shown is named before the Merge is confirmed', async ({
  page
}) => {
  const {kettle, teapot, merged} = await logInAndProposeMerge(
    page,
    randomSuffix()
  )
  await showIdeaGroup(page, 'Spark')
  const teapotId = await readIdeaId(page, teapot)
  await openMergeProposal(page, kettle, teapot, merged)
  const asked = await page.request.post(`/api/ideas/${teapotId}/questions`, {
    data: {text: 'Who pours?', blocking: true, version: 1}
  })
  expect(asked.ok()).toBe(true)

  await getApproveButton(page).click()

  await expect(page.getByRole('alert')).toContainText(
    `on “${teapot}” since you opened this. It goes along too, and the numbers are up to date now. Nothing is merged yet.`
  )
  await expect(
    page
      .getByRole('list', {name: 'It starts with', exact: true})
      .getByRole('listitem')
  ).toHaveText(['0 Problems', '1 open Question 1 Blocking', '0 Assumptions'])
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await getApproveButton(page).click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('a proposed Merge says that nothing was saved while Alexandria can not be reached, and that the Proposals are missing', async ({
  page
}) => {
  const run = randomSuffix()
  const {kettle, teapot, merged} = await logInAndProposeMerge(page, run)
  await openMergeProposal(page, kettle, teapot, merged)
  await page.getByRole('button', {name: 'Edit first', exact: true}).click()
  const title = page.getByRole('textbox', {name: 'Title', exact: true})
  await title.fill(`Mine ${run}`)
  await page.route('**/api/proposals*', (route) => route.abort())

  await page
    .getByRole('button', {name: 'Approve this version …', exact: true})
    .click()

  await expect(page.getByRole('alert')).toHaveText(
    'Alexandria could not be reached, so nothing was saved. What you wrote is still here.'
  )
  await page.reload()
  await expect(
    page.getByRole('heading', {
      name: 'This Proposal could not be loaded',
      exact: true
    })
  ).toBeVisible()
  await expect(
    page.getByText(
      'The Ideas are there, only the Proposals are missing right now. Nothing is lost.',
      {exact: true}
    )
  ).toBeVisible()
  await page.unroute('**/api/proposals*')
  await page.getByRole('button', {name: 'Try again', exact: true}).click()
  await expect(
    page.getByRole('heading', {
      name: 'E2E Agent proposes a Merge',
      exact: true
    })
  ).toBeFocused()
  await expect(title).toHaveValue(`Mine ${run}`)

  await page.getByRole('button', {name: 'Cancel', exact: true}).click()
  await page.route('**/api/ideas', (route) => route.abort())
  await getApproveButton(page).click()
  const tryAgain = page.getByRole('button', {name: 'Try again', exact: true})
  await expect(tryAgain).toBeVisible()
  await page.unroute('**/api/ideas')
  await tryAgain.click()
  await page.getByRole('button', {name: 'Not yet', exact: true}).click()
  await expect(getApproveButton(page)).toBeFocused()
})

test('on the phone the new Spark stands above the Ideas and its decision stays in sight', async ({
  page
}) => {
  await page.setViewportSize({width: 390, height: 640})
  const {kettle, teapot, merged} = await logInAndProposeMerge(
    page,
    randomSuffix()
  )
  await openMergeProposal(page, kettle, teapot, merged)

  await expect(getApproveButton(page)).toBeInViewport({ratio: 1})
  await expectBelow(
    page.getByRole('heading', {name: '2 Ideas to merge', exact: true}),
    page.getByRole('heading', {name: merged, exact: true})
  )
  await expectNoSidewaysScroll(page)
})
