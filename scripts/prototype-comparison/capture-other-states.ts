import {expect, type Page} from '@playwright/test'
import {addAssumption} from '../../e2e/add-assumption.ts'
import {addLink} from '../../e2e/add-link.ts'
import {addNote} from '../../e2e/add-note.ts'
import {addQuestionOverMcp} from '../../e2e/add-question-over-mcp.ts'
import {answerQuestion} from '../../e2e/answer-question.ts'
import {askQuestion} from '../../e2e/ask-question.ts'
import {attachBuildingSet} from '../../e2e/attach-building-set.ts'
import {attachHandOffBrief} from '../../e2e/attach-hand-off-brief.ts'
import {captureIdea} from '../../e2e/capture-idea.ts'
import {chooseForIdea} from '../../e2e/choose-for-idea.ts'
import {KETTLE_ASSUMPTION} from '../../e2e/kettle-assumption.ts'
import {KETTLE_ANSWER} from '../../e2e/kettle-answer.ts'
import {KETTLE_PROBLEM_TITLE} from '../../e2e/kettle-problem-title.ts'
import {KETTLE_QUESTION} from '../../e2e/kettle-question.ts'
import {KETTLE_REFUTING_NOTE} from '../../e2e/kettle-refuting-note.ts'
import {KETTLE_STATEMENT} from '../../e2e/kettle-statement.ts'
import {KETTLE_TITLE} from '../../e2e/kettle-title.ts'
import {logInAndCaptureExploredIdea} from '../../e2e/log-in-and-capture-explored-idea.ts'
import {logInAndCaptureGraduatedIdea} from '../../e2e/log-in-and-capture-graduated-idea.ts'
import {LONG_KETTLE_HAND_OFF_BRIEF} from '../../e2e/long-kettle-hand-off-brief.ts'
import {LONG_KETTLE_NOTE} from '../../e2e/long-kettle-note.ts'
import {markAssumption} from '../../e2e/mark-assumption.ts'
import {mergeIdeas} from '../../e2e/merge-ideas.ts'
import {readIdeaId} from '../../e2e/read-idea-id.ts'
import {writeNote} from '../../e2e/write-note.ts'
import type {ComparedContent} from './compared-content.ts'

/** Captures the Ideas whose state only the page of an Idea is compared in. */
export async function captureOtherStates(
  page: Page
): Promise<
  Pick<
    ComparedContent,
    | 'refutedIdea'
    | 'blockedIdea'
    | 'partsIdea'
    | 'shelvedIdea'
    | 'otherIdea'
    | 'agentBriefIdea'
    | 'buildingSetIdea'
    | 'mergedIdea'
    | 'mergedOriginal'
  >
> {
  const captureRefutedIdea = async (name: string): Promise<string> => {
    await logInAndCaptureExploredIdea(page, {
      title: `${KETTLE_TITLE} ${name}`,
      idea: `${KETTLE_STATEMENT} ${name}`,
      problem: `${KETTLE_PROBLEM_TITLE} ${name}`
    })
    await addAssumption(page, KETTLE_ASSUMPTION)
    await markAssumption(
      page,
      KETTLE_ASSUMPTION,
      'Refuted',
      KETTLE_REFUTING_NOTE
    )
    return page.url()
  }
  const refutedIdea = await captureRefutedIdea('refuted')
  const blockedIdea = await captureRefutedIdea('blocked')
  await askQuestion(page, KETTLE_QUESTION, {blocking: true})

  await logInAndCaptureExploredIdea(page, {
    title: `${KETTLE_TITLE} in parts`,
    idea: `${KETTLE_STATEMENT} in parts`,
    problem: `${KETTLE_PROBLEM_TITLE} in parts`
  })
  const partsIdea = page.url()
  await askQuestion(page, KETTLE_QUESTION, {blocking: true})
  await askQuestion(page, 'Who cleans the kettle?')
  await answerQuestion(page, 'Who cleans the kettle?', KETTLE_ANSWER)
  await addAssumption(page, 'Everyone owns a kettle')
  await markAssumption(
    page,
    'Everyone owns a kettle',
    'Confirmed',
    'Asked ten people. All of them do.'
  )
  await addAssumption(page, KETTLE_ASSUMPTION)
  await addNote(page, 'It sings')
  await writeNote(page, LONG_KETTLE_NOTE)
  await page.getByRole('button', {name: 'Add Note', exact: true}).click()
  await page.getByRole('button', {name: 'Show all', exact: true}).waitFor()
  await addLink(page, 'Builds On', `${KETTLE_TITLE} refuted`)
  await addLink(page, 'Alternative To', `${KETTLE_TITLE} blocked`)
  await addQuestionOverMcp(page, 'Does it whistle?')
  await page.goto(partsIdea)

  await logInAndCaptureExploredIdea(page, {
    title: `${KETTLE_TITLE} shelved`,
    idea: `${KETTLE_STATEMENT} shelved`,
    problem: `${KETTLE_PROBLEM_TITLE} shelved`
  })
  await page
    .getByRole('button', {name: 'Move back or shelve', exact: true})
    .click()
  await page.getByRole('menuitem', {name: 'Shelve'}).click()
  await expect(
    page.getByText('Current stage: Shelved', {exact: true})
  ).toBeVisible()
  const shelvedIdea = page.url()

  await logInAndCaptureGraduatedIdea(page, {
    title: `${KETTLE_TITLE} described`,
    idea: `${KETTLE_STATEMENT} described`,
    problem: `${KETTLE_PROBLEM_TITLE} described`
  })
  await attachHandOffBrief(page, LONG_KETTLE_HAND_OFF_BRIEF)
  const agentBriefIdea = page.url()

  await page.goto('/ideas')
  const customBuilt = 'Glass Lighthouse'
  await captureIdea(page, customBuilt, 'A lamp that shows the weather at sea')
  await page.getByRole('link', {name: customBuilt, exact: true}).click()
  await page.waitForURL('**/ideas/*')
  await attachBuildingSet(page)
  const buildingSetIdea = page.url()

  await page.goto('/ideas')
  const other = 'Learn the accordion'
  await captureIdea(page, other, 'Three songs by next winter')
  const originals = ['Plant Swap', 'Watering Rota']
  for (const title of originals) {
    await captureIdea(page, title, `${title}, by neighbours`)
  }
  const [otherId, originalId] = [
    await readIdeaId(page, other),
    await readIdeaId(page, 'Plant Swap')
  ]
  await page.goto(`/ideas/${otherId}`)
  await chooseForIdea(page, 'Change the Idea Type')
  await page.getByRole('radio', {name: 'Other', exact: true}).check()
  await page
    .getByRole('button', {name: 'Change Idea Type', exact: true})
    .click()
  await expect(
    page.getByText('Current stage: Other', {exact: true})
  ).toBeVisible()
  await page.goto('/ideas')
  await mergeIdeas(page, {
    titles: originals,
    merged: 'Plant Sitters',
    coreStatement: 'Neighbours water each other’s plants'
  })
  const buildAddress = (ideaId: string): string =>
    new URL(`/ideas/${ideaId}`, page.url()).href
  return {
    refutedIdea,
    blockedIdea,
    partsIdea,
    shelvedIdea,
    otherIdea: buildAddress(otherId),
    agentBriefIdea,
    buildingSetIdea,
    mergedIdea: page.url(),
    mergedOriginal: buildAddress(originalId)
  }
}
