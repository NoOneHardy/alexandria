import {Pipe, type PipeTransform} from '@angular/core'
import {ASSUMPTION_STATE_LABELS} from '@alexandria/common/assumption-state-labels'
import {assumptionStateSchema} from '@alexandria/common/assumption-state-schema'
import {buildingSetChangeSchema} from '@alexandria/common/building-set-change-schema'
import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'
import type {DecidedMergeProposal} from '@alexandria/common/decided-merge-proposal-schema'
import type {DecidedProposal} from '@alexandria/common/decided-proposal-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {LINK_RELATIONSHIP_LABELS} from '@alexandria/common/link-relationship-labels'
import {linkRelationshipSchema} from '@alexandria/common/link-relationship-schema'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import {SCALE_LABELS} from '@alexandria/common/scale-labels'
import {scaleSchema} from '@alexandria/common/scale-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'

// A Contribution stores the raw value it set, not its label.
function findLabel<Value extends string>(
  {options}: {options: readonly Value[]},
  labels: Record<Value, string>,
  value: string | null
): string {
  const known = options.find((option) => option === value)
  return known === undefined ? String(value) : labels[known]
}

const titleList = new Intl.ListFormat('en', {type: 'conjunction'})

function requireMergeProposal(
  proposal: DecidedProposal | null
): DecidedMergeProposal {
  if (proposal?.kind !== proposalKindSchema.enum.merge) {
    throw new Error('A decided Merge Proposal was recorded without its Merge')
  }
  return proposal
}

function describeProposedMerge(proposal: DecidedMergeProposal): string {
  const originals = titleList.format(
    proposal.originalTitles.map((title) => `"${title}"`)
  )
  return `the Proposal by ${proposal.agentName} to merge ${originals} into "${proposal.title}"`
}

function describeMergeEdits(proposal: DecidedMergeProposal): string {
  const {title, coreStatement, approvedTitle, approvedCoreStatement} = proposal
  const edits = [
    ...(approvedTitle === title
      ? []
      : [`the Title edited to "${String(approvedTitle)}"`]),
    ...(approvedCoreStatement === coreStatement
      ? []
      : [
          `the Core Statement edited from "${coreStatement}" to "${String(approvedCoreStatement)}"`
        ])
  ]
  return edits.length === 0 ? '' : `, with ${edits.join(' and ')}`
}

@Pipe({name: 'contributionSummary'})
export class ContributionSummaryPipe implements PipeTransform {
  transform({
    kind,
    body,
    linkRelationship,
    note,
    previousBody,
    decidedProposal
  }: Contribution): string {
    switch (kind) {
      case contributionKindSchema.enum.note:
        return body
      case contributionKindSchema.enum.captured:
        return `Captured the Idea: ${body}`
      case contributionKindSchema.enum.merged:
        return `${findLabel(linkRelationshipSchema, LINK_RELATIONSHIP_LABELS, linkRelationship)} "${body}" in a Merge`
      case contributionKindSchema.enum['title-changed']:
        return `Renamed from "${String(previousBody)}" to "${body}"`
      case contributionKindSchema.enum['core-statement-rewritten']:
        return `Rewrote the Core Statement from "${String(previousBody)}" to "${body}"`
      case contributionKindSchema.enum['core-statement-proposal-approved']: {
        const proposed = String(decidedProposal?.coreStatement)
        const approval = `Approved the Proposal by ${String(decidedProposal?.agentName)} to rewrite the Core Statement from "${String(previousBody)}" to "${proposed}"`
        return proposed === body ? approval : `${approval}, edited to "${body}"`
      }
      case contributionKindSchema.enum['core-statement-proposal-rejected']: {
        const rejection = `Rejected the Proposal by ${String(decidedProposal?.agentName)} to rewrite the Core Statement to "${body}"`
        return note === null ? rejection : `${rejection}, because: ${note}`
      }
      case contributionKindSchema.enum['merge-proposal-approved']: {
        const proposal = requireMergeProposal(decidedProposal)
        return `Approved ${describeProposedMerge(proposal)}${describeMergeEdits(proposal)}`
      }
      case contributionKindSchema.enum['merge-proposal-rejected']: {
        const rejection = `Rejected ${describeProposedMerge(requireMergeProposal(decidedProposal))}`
        return note === null ? rejection : `${rejection}, because: ${note}`
      }
      case contributionKindSchema.enum['type-changed']:
        return `Changed the Idea Type from ${findLabel(ideaTypeSchema, IDEA_TYPE_LABELS, previousBody)} to ${findLabel(ideaTypeSchema, IDEA_TYPE_LABELS, body)}`
      case contributionKindSchema.enum['question-added']:
        return `Asked a Question: ${body}`
      case contributionKindSchema.enum['question-edited']:
        return `Reworded a Question: ${body}`
      case contributionKindSchema.enum['question-answered']:
        return `Answered a Question: ${body}`
      case contributionKindSchema.enum['question-reopened']:
        return `Reopened a Question, setting aside the answer: ${body}`
      case contributionKindSchema.enum['blocking-changed']:
        return body === 'blocking'
          ? 'Marked a Question Blocking'
          : 'Marked a Question not Blocking'
      case contributionKindSchema.enum['assumption-added']:
        return `Added an Assumption: ${body}`
      case contributionKindSchema.enum['assumption-edited']:
        return `Reworded an Assumption: ${body}`
      case contributionKindSchema.enum['assumption-state-changed']: {
        const marked = `Marked an Assumption ${findLabel(assumptionStateSchema, ASSUMPTION_STATE_LABELS, body)}`
        return note === null ? marked : `${marked}, noting: ${note}`
      }
      case contributionKindSchema.enum['assumption-note-changed']:
        return note === null
          ? 'Removed the note of an Assumption'
          : `Changed the note of an Assumption: ${note}`
      case contributionKindSchema.enum['problem-linked']:
        return `Linked the Problem: ${body}`
      case contributionKindSchema.enum['problem-unlinked']:
        return `Unlinked the Problem: ${body}`
      case contributionKindSchema.enum['link-added']:
        return `Added a Link: ${findLabel(linkRelationshipSchema, LINK_RELATIONSHIP_LABELS, linkRelationship)} "${body}"`
      case contributionKindSchema.enum['link-removed']:
        // A Merged From Link goes only when its original is deleted.
        if (linkRelationship === linkRelationshipSchema.enum['merged-from']) {
          return `Deleted the merged original "${body}"`
        }
        return `Removed a Link: ${findLabel(linkRelationshipSchema, LINK_RELATIONSHIP_LABELS, linkRelationship)} "${body}"`
      case contributionKindSchema.enum['stage-changed']:
        return body === ideaStageSchema.enum.shelved
          ? 'Shelved the Idea'
          : `Moved the Idea to ${findLabel(ideaStageSchema, STAGE_LABELS, body)}`
      case contributionKindSchema.enum['scale-set']:
        return `Set the Scale to ${findLabel(scaleSchema, SCALE_LABELS, body)}`
      case contributionKindSchema.enum['first-step-set']:
        return `Set the First Step: ${body}`
      case contributionKindSchema.enum['first-step-cleared']:
        return `Cleared the First Step: ${body}`
      case contributionKindSchema.enum.graduated:
        return `Graduated the Idea; the work continues at ${body}`
      case contributionKindSchema.enum['hand-off-brief-attached']:
        return previousBody === null
          ? 'Attached a Hand-off Brief'
          : 'Replaced the Hand-off Brief'
      case contributionKindSchema.enum['building-set-changed']:
        return body === buildingSetChangeSchema.enum.replaced
          ? 'Replaced the Custom Building Set'
          : 'Handed in a Custom Building Set'
    }
  }
}
