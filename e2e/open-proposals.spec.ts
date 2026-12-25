import {chooseForIdea} from './choose-for-idea.ts'
import {expect, type Locator, type Page, test} from '@playwright/test'
import {logInAndProposeOnTwoIdeas} from './log-in-and-propose-on-two-ideas.ts'
import {randomSuffix} from './random-suffix.ts'
import {tabUntilFocused} from './tab-until-focused.ts'

const OPEN_PROPOSAL_MARKER = 'Proposal to decide'

function locateIdeaRow(page: Page, title: string): Locator {
  return page
    .getByRole('listitem')
    .filter({has: page.getByRole('link', {name: title, exact: true})})
}

function locateProposalCard(page: Page, proposed: string): Locator {
  return page
    .getByRole('list', {name: 'Proposals', exact: true})
    .getByRole('listitem')
    .filter({hasText: proposed})
}

test('a person finds the open Proposals of two Ideas, marked in the list, and decides one with the keyboard alone', async ({
  page
}) => {
  const run = randomSuffix()
  const {kettle, teapot} = await logInAndProposeOnTwoIdeas(page, run)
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
  const kettleProposal = locateProposalCard(page, kettle.proposed)
  const teapotProposal = locateProposalCard(page, teapot.proposed)
  await expect(
    kettleProposal.getByRole('link', {name: kettle.title, exact: true})
  ).toBeVisible()
  await expect(
    teapotProposal.getByRole('link', {name: teapot.title, exact: true})
  ).toBeVisible()
  await expect(kettleProposal).toContainText('Ada Lovelace through E2E Agent')

  await tabUntilFocused(
    page,
    page.getByRole('button', {
      name: `Approve ${kettle.proposed}`,
      exact: true
    })
  )
  await page.keyboard.press('Enter')

  await expect(kettleProposal).toBeHidden()
  await expect(
    page.getByRole('heading', {name: 'Proposals', exact: true, level: 1})
  ).toBeFocused()
  await expect(teapotProposal).toBeVisible()

  await page
    .getByRole('navigation', {name: 'Main', exact: true})
    .getByRole('link', {name: 'Ideas', exact: true})
    .click()
  await expect(
    locateIdeaRow(page, teapot.title).getByText(OPEN_PROPOSAL_MARKER, {
      exact: true
    })
  ).toBeVisible()
  await expect(
    locateIdeaRow(page, kettle.title).getByText(OPEN_PROPOSAL_MARKER, {
      exact: true
    })
  ).toBeHidden()
})

test('a person opens the Idea a Proposal concerns, edits and approves that Proposal and rejects another on the page', async ({
  page
}) => {
  const run = randomSuffix()
  const edited = `A kettle that brews and remembers ${run}`
  const {kettle, teapot} = await logInAndProposeOnTwoIdeas(page, run)
  await page.goto('/proposals')

  await locateProposalCard(page, kettle.proposed)
    .getByRole('link', {name: kettle.title, exact: true})
    .click()
  await expect(
    page.getByRole('heading', {name: kettle.title, exact: true, level: 1})
  ).toBeVisible()
  await page.goBack()

  await page
    .getByRole('button', {name: `Edit ${kettle.proposed}`, exact: true})
    .click()
  await page
    .getByRole('textbox', {name: 'Edited Core Statement', exact: true})
    .fill(edited)
  await page
    .getByRole('button', {name: 'Approve as edited', exact: true})
    .click()
  await expect(locateProposalCard(page, kettle.proposed)).toBeHidden()

  await page
    .getByRole('button', {name: `Reject ${teapot.proposed}`, exact: true})
    .click()
  await page
    .getByRole('textbox', {name: 'Reason for rejecting', exact: true})
    .fill('Keeping tea warm is the point of it')
  await page.getByRole('button', {name: 'Reject Proposal', exact: true}).click()
  await expect(locateProposalCard(page, teapot.proposed)).toBeHidden()

  await page.goto('/ideas')
  await page.getByRole('link', {name: kettle.title, exact: true}).click()
  await expect(page.getByText(edited, {exact: true})).toBeVisible()
})

const OVERTAKING_CHANGES = [
  {
    overtaken: 'decided elsewhere',
    overtake: async (elsewhere: Page, {proposed}: {proposed: string}) => {
      await elsewhere.goto('/proposals')
      await elsewhere
        .getByRole('button', {name: `Approve ${proposed}`, exact: true})
        .click()
      await expect(locateProposalCard(elsewhere, proposed)).toBeHidden()
    }
  },
  {
    overtaken: 'turned stale',
    overtake: async (elsewhere: Page, {title}: {title: string}) => {
      await elsewhere.goto('/ideas')
      await elsewhere.getByRole('link', {name: title, exact: true}).click()
      await chooseForIdea(elsewhere, 'Rewrite the Core Statement')
      await elsewhere
        .getByRole('textbox', {name: 'Core Statement', exact: true})
        .fill(`A kettle that listens ${randomSuffix()}`)
      await elsewhere
        .getByRole('button', {name: 'Rewrite', exact: true})
        .click()
      await expect(
        elsewhere.getByText('No Proposal is open.', {exact: true})
      ).toBeVisible()
    }
  }
]

for (const {overtaken, overtake} of OVERTAKING_CHANGES) {
  test(`a person is told that a Proposal ${overtaken} meanwhile, and it leaves the page`, async ({
    page,
    context
  }) => {
    const {kettle} = await logInAndProposeOnTwoIdeas(page, randomSuffix())
    await page.goto('/proposals')
    await expect(locateProposalCard(page, kettle.proposed)).toBeVisible()

    const elsewhere = await context.newPage()
    await overtake(elsewhere, kettle)
    await elsewhere.close()

    await page
      .getByRole('button', {name: `Approve ${kettle.proposed}`, exact: true})
      .click()

    await expect(page.getByRole('alert')).toHaveText(
      'That Proposal was decided elsewhere or turned stale. Nothing was saved, and the list now shows the Proposals still open.'
    )
    await expect(locateProposalCard(page, kettle.proposed)).toBeHidden()
    await expect(
      page.getByRole('heading', {name: 'Proposals', exact: true, level: 1})
    ).toBeFocused()
  })
}
