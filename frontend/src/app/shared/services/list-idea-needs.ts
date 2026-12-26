import type {Proposal} from '@alexandria/common/proposal-schema'
import type {IdeaNeed} from '../models/idea-need'
import {findIdeaNeed} from './find-idea-need'

/** The reason of every Idea that needs the person, by the Idea's id. */
export function listIdeaNeeds(
  ideas: readonly Parameters<typeof findIdeaNeed>[0][],
  openProposals: readonly Proposal[],
  now = Date.now()
): ReadonlyMap<string, IdeaNeed> {
  const needs = new Map<string, IdeaNeed>()
  for (const idea of ideas) {
    const need = findIdeaNeed(idea, openProposals, now)
    if (need !== null) needs.set(idea.id, need)
  }
  return needs
}
