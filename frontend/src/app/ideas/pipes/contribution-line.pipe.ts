import {Pipe, type PipeTransform} from '@angular/core'
import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {ideaStageSchema} from '@alexandria/common/idea-stage-schema'
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {ideaTypeSchema} from '@alexandria/common/idea-type-schema'
import {linkRelationshipSchema} from '@alexandria/common/link-relationship-schema'
import {STAGE_LABELS} from '@alexandria/common/stage-labels'
import {ContributionSummaryPipe} from './contribution-summary.pipe'
import {findLabel} from '../services/find-label'

const {enum: kinds} = contributionKindSchema

/**
 * A change in one short line. A text of any length is left to
 * `contributionDetails`.
 */
@Pipe({name: 'contributionLine'})
export class ContributionLinePipe implements PipeTransform {
  private readonly summary = new ContributionSummaryPipe()

  transform(contribution: Contribution): string {
    const {kind, body, note, decidedProposal, linkRelationship} = contribution
    switch (kind) {
      case kinds.captured:
        return 'Captured the Idea'
      case kinds['title-changed']:
        return 'Changed the Title'
      case kinds['core-statement-rewritten']:
        return 'Rewrote the Core Statement'
      case kinds['core-statement-proposal-approved']:
        return `Approved a Proposal by ${String(decidedProposal?.agentName)}`
      case kinds['core-statement-proposal-rejected']:
        return `Rejected a Proposal by ${String(decidedProposal?.agentName)}`
      case kinds['merge-proposal-approved']:
        return `Approved a Merge Proposal by ${String(decidedProposal?.agentName)}`
      case kinds['merge-proposal-rejected']:
        return `Rejected a Merge Proposal by ${String(decidedProposal?.agentName)}`
      case kinds['question-added']:
        return 'Asked a Question'
      case kinds['question-edited']:
        return 'Reworded a Question'
      case kinds['question-answered']:
        return 'Answered a Question'
      case kinds['question-reopened']:
        return 'Reopened a Question'
      case kinds['assumption-added']:
        return 'Added an Assumption'
      case kinds['assumption-edited']:
        return 'Reworded an Assumption'
      case kinds['assumption-state-changed']:
        return this.summary.transform({...contribution, note: null})
      case kinds['assumption-note-changed']:
        return note === null
          ? this.summary.transform(contribution)
          : 'Changed the note of an Assumption'
      case kinds['problem-linked']:
        return `Linked the Problem “${body}”`
      case kinds['problem-unlinked']:
        return `Unlinked the Problem “${body}”`
      case kinds['first-step-set']:
        return 'Set the First Step'
      case kinds['first-step-cleared']:
        return 'Cleared the First Step'
      case kinds.graduated:
        return 'Graduated the Idea'
      case kinds['type-changed']:
        return `Changed the Idea Type to ${findLabel(ideaTypeSchema, IDEA_TYPE_LABELS, body)}`
      case kinds['link-added']:
        return `Added a Link to “${body}”`
      case kinds['link-removed']:
        // A Merged From Link goes only when its original is deleted.
        return linkRelationship === linkRelationshipSchema.enum['merged-from']
          ? this.summary.transform(contribution)
          : `Removed the Link to “${body}”`
      case kinds['stage-changed']:
        return body === ideaStageSchema.enum.shelved
          ? 'Shelved the Idea'
          : `Moved to ${findLabel(ideaStageSchema, STAGE_LABELS, body)}`
      case kinds.note:
      case kinds.merged:
      case kinds['blocking-changed']:
      case kinds['scale-set']:
      case kinds['hand-off-brief-attached']:
      case kinds['building-set-changed']:
        return this.summary.transform(contribution)
    }
  }
}
