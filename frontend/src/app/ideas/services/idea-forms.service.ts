import {Injectable} from '@angular/core'
import {FormsService} from '../../shared/services/forms.service'
import type {ProposalForm} from '../../shared/models/proposal-form'
import type {IdeaRow} from '../../shared/models/idea-row'
import {GRADUATION_KEY_PART} from './graduation-key-part'

// Names every row, so that a new one can't be left out.
const ROWS: Record<IdeaRow, true> = {
  'hand-off-brief': true,
  problems: true,
  scale: true,
  questions: true,
  assumptions: true,
  'first-step': true,
  notes: true,
  links: true
}

const PROPOSAL_KEY_PART = 'proposal'
// The buttons that have a key as well, since a failure is shown beside them: the
// one for the next stage, and the one that approves a Proposal as it is. The link
// for Graduating stands open all the time, so it counts as one of them.
const BUTTON_KEY_PARTS = {
  nextStage: 'next-stage',
  approval: 'approval',
  graduation: GRADUATION_KEY_PART
}

function isRow(name: string | undefined): name is IdeaRow {
  return name !== undefined && Object.hasOwn(ROWS, name)
}

/**
 * The forms of the Idea shown, some of which stand in its rows or in its
 * Proposals. The Idea's page provides one for itself and its parts.
 */
@Injectable()
export class IdeaFormsService extends FormsService {
  protected override readonly buttonKeyParts = Object.values(BUTTON_KEY_PARTS)

  buildRowKey(row: IdeaRow, ...parts: string[]): string {
    return this.buildKey(row, ...parts)
  }

  buildProposalKey(proposalId: string, form: ProposalForm): string {
    return this.buildKey(PROPOSAL_KEY_PART, proposalId, form)
  }

  /** Names the button for the next stage, where a failed move is shown. */
  buildNextStageKey(): string {
    return this.buildKey(BUTTON_KEY_PARTS.nextStage)
  }

  /** Names the link for Graduating, where a failed Graduation is shown. */
  buildGraduationKey(): string {
    return this.buildKey(BUTTON_KEY_PARTS.graduation)
  }

  /** Names the button that approves a Proposal as it is. */
  buildApprovalKey(proposalId: string): string {
    return this.buildKey(BUTTON_KEY_PARTS.approval, proposalId)
  }

  /** The Proposals of the Idea shown that the keys name forms of, each once. */
  listProposalIds(formKeys: string[]): string[] {
    const proposalIds = formKeys
      .map((formKey) => formKey.split(':'))
      .filter(
        ([ideaId, part]) =>
          ideaId === this.recordId() && part === PROPOSAL_KEY_PART
      )
      .flatMap(([, , proposalId]) => proposalId ?? [])
    return [...new Set(proposalIds)]
  }

  /** The row a form of the Idea shown stands in, or null for one outside. */
  findRow(formKey: string): IdeaRow | null {
    const [ideaId, rowName] = formKey.split(':')
    return ideaId === this.recordId() && isRow(rowName) ? rowName : null
  }
}
