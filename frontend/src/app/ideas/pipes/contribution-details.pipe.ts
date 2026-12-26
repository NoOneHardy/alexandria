import {Pipe, type PipeTransform} from '@angular/core'
import {
  type ContributionKind,
  contributionKindSchema
} from '@alexandria/common/contribution-kind-schema'
import type {Contribution} from '@alexandria/common/contribution-schema'
import {ContributionSummaryPipe} from './contribution-summary.pipe'

const {enum: kinds} = contributionKindSchema

const TEXT_KINDS: ReadonlySet<ContributionKind> = new Set([
  kinds['question-added'],
  kinds['question-edited'],
  kinds['assumption-added'],
  kinds['assumption-edited']
])

/** What a change says beyond its line, a paragraph each; nothing for most. */
@Pipe({name: 'contributionDetails'})
export class ContributionDetailsPipe implements PipeTransform {
  private readonly summary = new ContributionSummaryPipe()

  /** `contributions` are those of the Idea, the oldest first. */
  transform(
    contribution: Contribution,
    contributions: readonly Contribution[]
  ): string[] {
    const {kind, body, note, previousBody} = contribution
    switch (kind) {
      case kinds['core-statement-proposal-approved']:
      case kinds['title-changed']:
      case kinds['core-statement-rewritten']:
      case kinds['hand-off-brief-attached']:
        return previousBody === null
          ? [body]
          : [`Before: ${previousBody}`, `After: ${body}`]
      case kinds['core-statement-proposal-rejected']:
        return note === null ? [body] : [body, `Reason: ${note}`]
      case kinds['merge-proposal-approved']:
      case kinds['merge-proposal-rejected']:
        return [this.summary.transform(contribution)]
      case kinds['assumption-state-changed']:
      case kinds['assumption-note-changed']:
        return [findText(contribution, contributions), note].filter(
          (detail) => detail !== null
        )
      case kinds['question-answered']:
        return [findText(contribution, contributions), body].filter(
          (detail) => detail !== null
        )
      case kinds['question-reopened']:
        return [findText(contribution, contributions) ?? body]
      case kinds.captured:
      case kinds['question-added']:
      case kinds['question-edited']:
      case kinds['assumption-added']:
      case kinds['assumption-edited']:
      case kinds['first-step-set']:
      case kinds['first-step-cleared']:
      case kinds.graduated:
        return [body]
      case kinds.note:
      case kinds.merged:
      case kinds['type-changed']:
      case kinds['blocking-changed']:
      case kinds['problem-linked']:
      case kinds['problem-unlinked']:
      case kinds['link-added']:
      case kinds['link-removed']:
      case kinds['stage-changed']:
      case kinds['scale-set']:
      case kinds['building-set-changed']:
        return []
    }
  }
}

// What the Question or the Assumption said when it was changed: the change
// itself holds only the answer, the state or the note.
function findText(
  change: Contribution,
  contributions: readonly Contribution[]
): string | null {
  const earlier = contributions.slice(0, contributions.indexOf(change))
  const isAboutSame = ({questionId, assumptionId}: Contribution): boolean =>
    questionId === change.questionId && assumptionId === change.assumptionId
  return (
    earlier.findLast(
      (contribution) =>
        TEXT_KINDS.has(contribution.kind) && isAboutSame(contribution)
    )?.body ?? null
  )
}
