import {assumptionStateSchema} from '@alexandria/common/assumption-state-schema'
import type {CoreStatementProposal} from '@alexandria/common/core-statement-proposal-schema'
import type {Idea} from '@alexandria/common/idea-schema'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import {countNoun} from '../../shared/services/count-noun'
import {listRefutedAssumptions} from '../../shared/services/list-refuted-assumptions'
import type {LooseEnd} from '../models/loose-end'

const {untested} = assumptionStateSchema.enum
const {'core-statement-rewrite': rewrite} = proposalKindSchema.enum

/**
 * What is still open on an Idea that could Graduate. Nothing of it stops the
 * Graduation. A Merge Proposal is none: it turns stale instead. The Questions
 * asked while the person had the Idea open come first.
 */
export function listLooseEnds(
  idea: Pick<Idea, 'id' | 'questions' | 'assumptions'>,
  openProposals: readonly Proposal[],
  newQuestionIds: ReadonlySet<string> = new Set()
): LooseEnd[] {
  const unanswered = idea.questions.filter(({answer}) => answer === null)
  return [
    ...listOpenProposals(idea, openProposals),
    ...listTexts(
      'questions',
      'unanswered Question',
      [
        ...unanswered.filter(({id}) => newQuestionIds.has(id)),
        ...unanswered.filter(({id}) => !newQuestionIds.has(id))
      ],
      'Left out of the Hand-off Brief.'
    ),
    ...listTexts(
      'assumptions',
      'Refuted Assumption',
      listRefutedAssumptions(idea),
      'In the Hand-off Brief, marked Refuted.'
    ),
    ...listTexts(
      'assumptions',
      'Untested Assumption',
      idea.assumptions.filter(({state}) => state === untested),
      'In the Hand-off Brief, marked Untested.'
    )
  ]
}

function listOpenProposals(
  {id}: Pick<Idea, 'id'>,
  openProposals: readonly Proposal[]
): LooseEnd[] {
  const rewrites = openProposals.filter(
    (proposal): proposal is CoreStatementProposal =>
      proposal.kind === rewrite && proposal.ideaId === id
  )
  const [first] = rewrites
  if (first === undefined) return []
  const isOnly = rewrites.length === 1
  return [
    {
      place: 'proposal',
      title: isOnly
        ? `${first.agentName} proposes a new Core Statement`
        : `${String(rewrites.length)} new Core Statements are proposed`,
      inSentence: isOnly
        ? 'an open Proposal'
        : `${String(rewrites.length)} open Proposals`,
      consequence: isOnly
        ? 'Approving it later no longer changes the Hand-off Brief.'
        : 'Approving one later no longer changes the Hand-off Brief.',
      texts: []
    }
  ]
}

function listTexts(
  place: LooseEnd['place'],
  noun: string,
  entries: readonly {text: string}[],
  consequence: string
): LooseEnd[] {
  const title = countNoun(entries.length, noun)
  return title === null
    ? []
    : [
        {
          place,
          title,
          inSentence: title,
          consequence,
          texts: entries.map(({text}) => text)
        }
      ]
}
