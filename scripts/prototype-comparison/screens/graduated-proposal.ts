import type {Page} from '@playwright/test'
import type {ComparedPart} from '../compared-part.ts'
import type {ComparedScreen} from '../compared-screen.ts'
import {findOnBothSides} from '../find-on-both-sides.ts'
import {buildProposalParts} from './build-proposal-parts.ts'

const openProposal = async (page: Page): Promise<void> => {
  await page
    .getByRole('button', {name: 'proposes a new Core Statement'})
    .click()
}

const buildAction = (
  name: string,
  position: {below: string} | {alongside: string; after: string}
): ComparedPart => ({
  name,
  ...position,
  ...findOnBothSides((page) => page.getByRole('button', {name, exact: true}))
})

/** A Proposal on a Graduated Idea, opened. */
export const graduatedProposalScreen: ComparedScreen = {
  name: 'graduated-proposal',
  design: 'graduate-an-idea',
  appAddress: ({graduatedIdea}) => graduatedIdea,
  prepareApp: openProposal,
  prototypeAddress: '#/idea/pencil',
  preparePrototype: openProposal,
  parts: [
    ...buildProposalParts(),
    buildAction('Approve', {below: 'What stays'}),
    buildAction('Edit first', {alongside: 'Approve', after: 'Approve'}),
    buildAction('Reject …', {alongside: 'Approve', after: 'Edit first'})
  ]
}
