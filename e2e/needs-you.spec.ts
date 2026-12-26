import {expect, type Locator, type Page, test} from '@playwright/test'
import {addAssumption} from './add-assumption.ts'
import {askQuestion} from './ask-question.ts'
import {captureIdea} from './capture-idea.ts'
import {expectNoSidewaysScroll} from './expect-no-sideways-scroll.ts'
import {getIdeaGroup} from './get-idea-group.ts'
import {getMessage} from './get-message.ts'
import {getNeedsYouCard} from './get-needs-you-card.ts'
import {getWayBack} from './get-way-back.ts'
import {KETTLE_ANSWER} from './kettle-answer.ts'
import {KETTLE_ASSUMPTION} from './kettle-assumption.ts'
import {KETTLE_PROBLEM_TITLE} from './kettle-problem-title.ts'
import {KETTLE_QUESTION} from './kettle-question.ts'
import {KETTLE_REFUTING_NOTE} from './kettle-refuting-note.ts'
import {KETTLE_STATEMENT} from './kettle-statement.ts'
import {KETTLE_TITLE} from './kettle-title.ts'
import {logInAndCaptureExploredIdea} from './log-in-and-capture-explored-idea.ts'
import {logInAndCaptureReadyIdea} from './log-in-and-capture-ready-idea.ts'
import {logInAndOpenIdeas} from './log-in-and-open-ideas.ts'
import {logInAndProposeMerge} from './log-in-and-propose-merge.ts'
import {logInAndProposeOnTwoIdeas} from './log-in-and-propose-on-two-ideas.ts'
import {markAssumption} from './mark-assumption.ts'
import {MERGE_PROPOSAL_REASON} from './merge-proposal-reason.ts'
import {randomSuffix} from './random-suffix.ts'
import {readIdeaId} from './read-idea-id.ts'
import {showIdeaGroup} from './show-idea-group.ts'
import {serveOnlyIdeasTitled} from './serve-only-ideas-titled.ts'

async function captureExploredIdea(page: Page, run: string): Promise<string> {
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndCaptureExploredIdea(page, {
    title,
    idea: `${KETTLE_STATEMENT} ${run}`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run}`
  })
  return title
}

// The start page with these Ideas alone, which decide what it leads with.
async function openStartPage(page: Page, titles: string[]): Promise<void> {
  await serveOnlyIdeasTitled(page, titles)
  await page.goto('/ideas')
}

function getNext(page: Page, title: string): Locator {
  // eslint-disable-next-line no-restricted-syntax -- the whole name, whose counts differ
  return page.getByRole('button', {name: new RegExp(`Next: ${title}$`)})
}

function getNeedingIdeas(page: Page): Locator {
  return page
    .getByRole('list', {name: 'Needs you', exact: true})
    .getByRole('listitem')
}

test('a person answers, fills in what is missing and moves an Idea in the card, and takes the move back', async ({
  page
}) => {
  const title = await captureExploredIdea(page, randomSuffix())
  await askQuestion(page, KETTLE_QUESTION, {blocking: true})
  await openStartPage(page, [title])
  const card = getNeedsYouCard(page, title)
  await expect(
    card.getByRole('heading', {
      level: 2,
      name: 'Blocking Question open',
      exact: true
    })
  ).toBeVisible()
  await expect(getNeedingIdeas(page)).toHaveText([
    new RegExp(`${title}\\s+Blocking Question open`)
  ])

  await card.getByRole('button', {name: 'Answer', exact: true}).press('Enter')
  const answer = card.getByRole('textbox', {
    name: `Answer: ${KETTLE_QUESTION}`,
    exact: true
  })
  await expect(answer).toBeFocused()
  await page.keyboard.type(KETTLE_ANSWER)
  await page.keyboard.press('Control+Enter')

  await expect(getMessage(page, 'Answer saved')).toBeVisible()
  await expect(
    card.getByRole('heading', {
      level: 2,
      name: 'Still missing for Shaped',
      exact: true
    })
  ).toBeVisible()
  await expect(card.getByRole('heading', {level: 1})).toBeFocused()
  await expect(getIdeaGroup(page, 'Needs you')).toHaveAccessibleName(
    'Needs you 0'
  )

  await card
    .getByRole('button', {name: 'Choose the Scale', exact: true})
    .press('Enter')
  await expect(
    card.getByRole('group', {name: 'Scale', exact: true}).locator(':focus')
  ).toHaveCount(1)
  await page.keyboard.press('Enter')

  const move = card.getByRole('button', {name: 'Move to Shaped', exact: true})
  await expect(move).toBeVisible()
  await move.click()
  await expect(
    card.getByText('Current stage: Shaped', {exact: true})
  ).toBeVisible()
  await expect(
    card.getByRole('button', {name: 'Write the First Step', exact: true})
  ).toBeVisible()

  // The message outlives the card on the screen, and so does its Undo.
  const search = page.getByRole('searchbox', {
    name: 'Search Ideas',
    exact: true
  })
  await search.fill(title)
  await expect(card).toBeHidden()
  await getMessage(page, 'Moved to Shaped')
    .getByRole('button', {name: 'Undo', exact: true})
    .click()
  await expect(getMessage(page, 'Undone')).toBeVisible()
  await search.fill('')
  await expect(move).toBeVisible()
  await expect(getNeedingIdeas(page)).toHaveText([
    new RegExp(`${title}\\s+Can move to Shaped`)
  ])
})

test('“Next” goes through what needs the person in a fixed order, and a draft in the card is kept', async ({
  page
}) => {
  const run = randomSuffix()
  const asked = await captureExploredIdea(page, run)
  await askQuestion(page, KETTLE_QUESTION, {blocking: true})
  const refuted = await captureExploredIdea(page, `${run} refuted`)
  await addAssumption(page, KETTLE_ASSUMPTION)
  await markAssumption(page, KETTLE_ASSUMPTION, 'Refuted', KETTLE_REFUTING_NOTE)
  await openStartPage(page, [asked, refuted])

  const askedCard = getNeedsYouCard(page, asked)
  await askedCard.getByRole('button', {name: 'Answer', exact: true}).click()
  await askedCard.getByRole('textbox').fill('Nobody knows yet')
  await expect(
    askedCard.getByText('1 of 2. Next:', {exact: true})
  ).toBeVisible()
  await getNext(page, refuted).click()

  const refutedCard = getNeedsYouCard(page, refuted)
  await expect(refutedCard.getByRole('heading', {level: 1})).toBeFocused()
  await expect(
    refutedCard.getByRole('heading', {
      level: 2,
      name: 'An Assumption is Refuted',
      exact: true
    })
  ).toBeVisible()
  await expect(
    refutedCard.getByText(KETTLE_REFUTING_NOTE, {exact: true})
  ).toBeVisible()
  await expect(
    refutedCard.getByText(
      'Refuted today. It stays in “Needs you” for 14 days.',
      {exact: true}
    )
  ).toBeVisible()

  await getNext(page, asked).click()
  await askedCard.getByRole('button', {name: 'Answer', exact: true}).click()
  await expect(askedCard.getByRole('textbox')).toHaveValue('Nobody knows yet')
  await expect(
    askedCard.getByText('This is what you wrote earlier.', {exact: true})
  ).toBeVisible()
})

test('a person shelves an Idea from the card and takes it back, and the card stays until they go on', async ({
  page
}) => {
  const title = await captureExploredIdea(page, randomSuffix())
  await addAssumption(page, KETTLE_ASSUMPTION)
  await markAssumption(page, KETTLE_ASSUMPTION, 'Refuted', KETTLE_REFUTING_NOTE)
  await openStartPage(page, [title])
  const card = getNeedsYouCard(page, title)

  await card.getByRole('button', {name: 'Shelve', exact: true}).click()
  await expect(
    card.getByText('Done. Nothing here needs you any more.', {exact: true})
  ).toBeVisible()
  await getMessage(page, 'Shelved')
    .getByRole('button', {name: 'Undo', exact: true})
    .click()

  await expect(
    card.getByRole('link', {name: 'Open the Idea', exact: true})
  ).toBeVisible()
})

test('a person approves a new Core Statement in the card and restores the old text', async ({
  page
}) => {
  const {kettle} = await logInAndProposeOnTwoIdeas(page, randomSuffix())
  await openStartPage(page, [kettle.title])
  const card = getNeedsYouCard(page, kettle.title)
  await expect(
    card.getByRole('heading', {
      level: 2,
      name: 'E2E Agent proposes a new Core Statement',
      exact: true
    })
  ).toBeVisible()

  await card.getByRole('button', {name: 'Approve', exact: true}).click()
  await expect(card.getByText(kettle.proposed, {exact: true})).toBeVisible()
  await expect(
    card.getByRole('heading', {
      level: 2,
      name: 'Still missing for Explored',
      exact: true
    })
  ).toBeVisible()

  await getMessage(page, 'Proposal approved')
    .getByRole('button', {name: 'Restore old text', exact: true})
    .click()
  await expect(
    getMessage(
      page,
      'The old Core Statement is back. The Proposal stays decided.'
    )
  ).toBeVisible()
  await expect(card.getByText(kettle.proposed, {exact: true})).toBeHidden()
})

test('a proposed Merge is one entry that names its Ideas, is approved in the card, and “Next” goes on from the new Idea', async ({
  page
}) => {
  const run = randomSuffix()
  const {kettle, teapot, merged, coreStatement} = await logInAndProposeMerge(
    page,
    run
  )
  const cup = `Heated cup ${run}`
  await captureIdea(page, cup, `A cup that stays warm ${run}`)
  await openStartPage(page, [kettle, teapot, merged, cup])
  const both = `${kettle} and ${teapot}`
  const card = getNeedsYouCard(page, both)
  for (const text of [merged, coreStatement, MERGE_PROPOSAL_REASON]) {
    await expect(card.getByText(text, {exact: true})).toBeVisible()
  }
  await expect(getNeedingIdeas(page)).toHaveCount(1)
  await expect(getNeedingIdeas(page)).toHaveText([
    new RegExp(`${both}\\s+Merge to decide`)
  ])
  await getIdeaGroup(page, 'Spark').click()
  await expect(
    page.getByText(`Merge with ${teapot} to decide`, {exact: true})
  ).toBeVisible()

  await card.getByRole('button', {name: 'Approve Merge …', exact: true}).click()
  await page
    .getByRole('dialog')
    .getByRole('button', {name: 'Approve for good', exact: true})
    .press('Enter')

  await expect(
    getMessage(page, `2 Ideas merged into “${merged}”`)
  ).toBeVisible()
  await expect(
    getNeedsYouCard(page, merged).getByRole('heading', {level: 1})
  ).toBeFocused()
  await getIdeaGroup(page, 'Merged').click()
  await expect(
    page.getByRole('link', {name: kettle, exact: true})
  ).toBeVisible()
})

test('a proposed Merge is edited in the card, compared in the merge view with the edit, and rejected back in the card', async ({
  page
}) => {
  const run = randomSuffix()
  const {kettle, teapot, merged} = await logInAndProposeMerge(page, run)
  await openStartPage(page, [kettle, teapot])
  const card = getNeedsYouCard(page, `${kettle} and ${teapot}`)
  await card
    .getByRole('button', {name: 'Edit first', exact: true})
    .press('Enter')
  const title = page.getByRole('textbox', {name: 'Title', exact: true})
  await expect(title).toBeFocused()
  await title.fill(`Mine ${run}`)

  await card
    .getByRole('link', {name: 'Compare in the merge view', exact: true})
    .click()
  await expect(
    page.getByRole('heading', {
      name: 'E2E Agent proposes a Merge',
      level: 1,
      exact: true
    })
  ).toBeFocused()
  await expect(title).toHaveValue(`Mine ${run}`)
  await getWayBack(page).click()

  await expect(title).toHaveValue(`Mine ${run}`)
  await card.getByRole('button', {name: 'Cancel', exact: true}).press('Enter')
  await expect(
    card.getByRole('button', {name: 'Edit first', exact: true})
  ).toBeFocused()
  await expect(card.getByText(merged, {exact: true})).toBeVisible()
  await card.getByRole('button', {name: 'Reject …', exact: true}).press('Enter')
  await expect(
    card.getByRole('textbox', {name: 'Reason', exact: true})
  ).toBeFocused()
  await card
    .getByRole('button', {name: 'Reject for good', exact: true})
    .press('Enter')

  await expect(
    getMessage(page, `Merge into “${merged}” rejected`)
  ).toBeVisible()
  await expect(getNeedingIdeas(page)).toHaveCount(0)
  await expect(
    page.getByRole('heading', {
      name: 'Nothing needs you right now',
      exact: true
    })
  ).toBeFocused()
})

test('a proposed Merge that was overtaken leads from the card to the merge view, which says why and keeps the text', async ({
  page
}) => {
  const run = randomSuffix()
  const {kettle, teapot} = await logInAndProposeMerge(page, run)
  await showIdeaGroup(page, 'Spark')
  const teapotId = await readIdeaId(page, teapot)
  await openStartPage(page, [kettle, teapot])
  const card = getNeedsYouCard(page, `${kettle} and ${teapot}`)
  await card.getByRole('button', {name: 'Edit first', exact: true}).click()
  await page
    .getByRole('textbox', {name: 'Title', exact: true})
    .fill(`Mine ${run}`)
  const deleted = await page.request.delete(`/api/ideas/${teapotId}?version=1`)
  expect(deleted.ok()).toBe(true)

  await card
    .getByRole('button', {name: 'Approve this version …', exact: true})
    .click()

  await expect(
    page.getByRole('heading', {
      name: 'This Proposal can no longer be decided',
      exact: true
    })
  ).toBeFocused()
  await expect(
    page.getByText(`“${teapot}” was deleted.`, {exact: true})
  ).toBeVisible()
  await page
    .getByRole('button', {name: 'Use it in a Merge of your own', exact: true})
    .click()
  await expect(
    page.getByRole('heading', {name: '1 Idea to merge', exact: true})
  ).toBeVisible()
  await expect(
    page.getByRole('textbox', {name: 'Title', exact: true})
  ).toHaveValue(`Mine ${run}`)
})

test('a Ready Idea leads to its page to Graduate, and the start page goes on after an Idea that was dealt with there', async ({
  page
}) => {
  const run = randomSuffix()
  const ready = `${KETTLE_TITLE} ${run} ready`
  await logInAndCaptureReadyIdea(page, {
    title: ready,
    idea: `${KETTLE_STATEMENT} ${run} ready`,
    problem: `${KETTLE_PROBLEM_TITLE} ${run} ready`
  })
  const asked = await captureExploredIdea(page, run)
  await askQuestion(page, KETTLE_QUESTION, {blocking: true})
  await openStartPage(page, [asked, ready])

  await getNeedsYouCard(page, asked)
    .getByRole('link', {name: asked, exact: true})
    .click()
  await page
    .getByRole('button', {name: `Answer: ${KETTLE_QUESTION}`, exact: true})
    .click()
  await page
    .getByRole('textbox', {name: `Answer: ${KETTLE_QUESTION}`, exact: true})
    .fill(KETTLE_ANSWER)
  await page.getByRole('button', {name: 'Save answer', exact: true}).click()
  await expect(getMessage(page, 'Answer saved')).toBeVisible()
  await getWayBack(page).click()

  const card = getNeedsYouCard(page, ready)
  await card.getByRole('link', {name: 'Graduate …', exact: true}).click()
  await expect(
    page.getByRole('textbox', {
      name: 'Link to where the work continues',
      exact: true
    })
  ).toBeVisible()
})

test('an answer that was not saved stays in the card with the reason', async ({
  page
}) => {
  const title = await captureExploredIdea(page, randomSuffix())
  await askQuestion(page, KETTLE_QUESTION, {blocking: true})
  await openStartPage(page, [title])
  const card = getNeedsYouCard(page, title)
  await page.route('**/questions/*/answer', (route) => route.abort())

  await card.getByRole('button', {name: 'Answer', exact: true}).click()
  await card.getByRole('textbox').fill(KETTLE_ANSWER)
  await card.getByRole('button', {name: 'Save answer', exact: true}).click()

  await expect(card.getByRole('alert')).toHaveText(
    /The change was not saved\.\s+What you wrote is still here\./
  )
  await expect(card.getByRole('textbox')).toHaveValue(KETTLE_ANSWER)
  await page.unroute('**/questions/*/answer')
  await card.getByRole('button', {name: 'Save answer', exact: true}).click()
  await expect(getMessage(page, 'Answer saved')).toBeVisible()
})

test('the card is hidden while the list is searched or filtered, and says when nothing needs the person', async ({
  page
}) => {
  const run = randomSuffix()
  const title = `${KETTLE_TITLE} ${run}`
  await logInAndOpenIdeas(page)
  await captureIdea(page, title, `${KETTLE_STATEMENT} ${run}`)
  await openStartPage(page, [title])
  const nothing = page.getByRole('heading', {
    level: 1,
    name: 'Nothing needs you right now',
    exact: true
  })
  await expect(nothing).toBeVisible()
  await expect(
    page.getByText('No Idea in “Needs you” right now.', {exact: true})
  ).toBeVisible()
  await expect(getIdeaGroup(page, 'Spark')).toHaveAccessibleName('Spark 1')

  const search = page.getByRole('searchbox', {
    name: 'Search Ideas',
    exact: true
  })
  await search.fill(run)
  await expect(nothing).toBeHidden()
  await search.fill('')
  await expect(nothing).toBeVisible()
  await expect(search).toBeFocused()
  await page
    .getByRole('combobox', {name: 'Filter by Idea Type', exact: true})
    .selectOption('Software')
  await expect(nothing).toBeHidden()
})

test('an Idea on the street of its Problem says why it needs the person', async ({
  page
}) => {
  const run = randomSuffix()
  const title = await captureExploredIdea(page, run)
  await askQuestion(page, KETTLE_QUESTION, {blocking: true})

  await page.goto('/problems')
  await page
    .getByRole('list', {name: 'Problems', exact: true})
    .getByRole('link', {name: `${KETTLE_PROBLEM_TITLE} ${run}`, exact: true})
    .click()

  await expect(
    page
      .getByRole('listitem')
      .filter({has: page.getByRole('link', {name: title, exact: true})})
      .getByText('Blocking Question open', {exact: true})
  ).toBeVisible()
})

test('on the phone the card asks for one decision, leads to a Proposal and goes on with “Next”', async ({
  page
}) => {
  await page.setViewportSize({width: 320, height: 640})
  const {kettle, teapot} = await logInAndProposeOnTwoIdeas(page, randomSuffix())
  await openStartPage(page, [kettle.title, teapot.title])
  const teapotCard = getNeedsYouCard(page, teapot.title)
  const kettleCard = getNeedsYouCard(page, kettle.title)
  // The Idea that changed last comes first.
  await expect(teapotCard).toBeVisible()
  await expectNoSidewaysScroll(page)
  await page
    .getByRole('button', {name: `Next Idea: ${kettle.title}`, exact: true})
    .click()
  await expect(kettleCard).toBeVisible()
  await kettleCard
    .getByRole('link', {name: 'Read and decide', exact: true})
    .click()

  await expect(
    page.getByRole('button', {name: 'Approve', exact: true})
  ).toBeVisible()
})
