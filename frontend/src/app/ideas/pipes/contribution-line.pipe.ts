import {Pipe, type PipeTransform} from '@angular/core'
import {contributionKindSchema} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {ContributionSummaryPipe} from './contribution-summary.pipe'

const {enum: kinds} = contributionKindSchema

/**
 * A change in one short line. What `contributionSummary` says beyond it, such
 * as a text of any length, is left out.
 */
@Pipe({name: 'contributionLine'})
export class ContributionLinePipe implements PipeTransform {
  private readonly summary = new ContributionSummaryPipe()

  transform(contribution: Contribution): string {
    const {kind, note, decidedProposal} = contribution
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
        return 'Linked a Problem'
      case kinds['problem-unlinked']:
        return 'Unlinked a Problem'
      case kinds['first-step-set']:
        return 'Set the First Step'
      case kinds['first-step-cleared']:
        return 'Cleared the First Step'
      case kinds.graduated:
        return 'Graduated the Idea'
      case kinds.note:
      case kinds.merged:
      case kinds['type-changed']:
      case kinds['blocking-changed']:
      case kinds['link-added']:
      case kinds['link-removed']:
      case kinds['stage-changed']:
      case kinds['scale-set']:
      case kinds['hand-off-brief-attached']:
      case kinds['building-set-changed']:
        return this.summary.transform(contribution)
    }
  }
}
