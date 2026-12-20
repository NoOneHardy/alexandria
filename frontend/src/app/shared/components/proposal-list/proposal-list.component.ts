import {DatePipe, DOCUMENT} from '@angular/common'
import {
  Component,
  Injector,
  afterNextRender,
  inject,
  input,
  output,
  signal
} from '@angular/core'
import {form, FormField, FormRoot} from '@angular/forms/signals'
import {MatButton} from '@angular/material/button'
import {
  MatError,
  MatFormField,
  MatHint,
  MatLabel
} from '@angular/material/form-field'
import {MatInput} from '@angular/material/input'
import {RouterLink} from '@angular/router'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import {REJECTION_REASON_MAX_LENGTH} from '@alexandria/common/rejection-reason-max-length'
import {AutofocusDirective} from '../../directives/autofocus.directive'
import {ProposalIdeasPipe} from '../../pipes/proposal-ideas.pipe'
import {validateCoreStatement} from '../../validation/validate-core-statement'
import {validateRejectionReason} from '../../validation/validate-rejection-reason'

type ProposalForm = 'edit' | 'reject'

@Component({
  selector: 'alx-proposal-list',
  imports: [
    AutofocusDirective,
    DatePipe,
    FormField,
    FormRoot,
    MatButton,
    MatError,
    MatFormField,
    MatHint,
    MatInput,
    MatLabel,
    ProposalIdeasPipe,
    RouterLink
  ],
  templateUrl: './proposal-list.component.html',
  styleUrl: './proposal-list.component.scss'
})
export class ProposalListComponent {
  readonly proposals = input.required<Proposal[]>()
  readonly labelledBy = input.required<string>()
  readonly emptyMessage = input.required<string>()
  readonly showsIdeas = input(false)
  readonly approveProposal =
    input.required<(approval: ApproveProposal) => Promise<boolean>>()
  readonly rejectProposal =
    input.required<(rejection: RejectProposal) => Promise<boolean>>()
  protected readonly coreStatementLimit = CORE_STATEMENT_MAX_LENGTH
  readonly decidedProposalLeft = output()
  protected readonly rejectionReasonLimit = REJECTION_REASON_MAX_LENGTH
  protected readonly approving = signal(false)
  private readonly shownForm = signal<{
    proposalId: string
    name: ProposalForm
  } | null>(null)
  private readonly document = inject(DOCUMENT)
  private readonly injector = inject(Injector)

  protected readonly editForm = form(
    signal({coreStatement: ''}),
    (edit) => {
      validateCoreStatement(edit.coreStatement)
    },
    {
      submission: {
        action: async (edit) => {
          const proposalId = this.shownForm()?.proposalId
          if (proposalId === undefined) return
          const coreStatement = edit.coreStatement().value().trim()
          if (await this.approveProposal()({proposalId, coreStatement})) {
            this.leaveDecidedProposal(proposalId)
          }
        }
      }
    }
  )

  protected readonly rejectForm = form(
    signal({rejectionReason: ''}),
    (rejection) => {
      validateRejectionReason(rejection.rejectionReason)
    },
    {
      submission: {
        action: async (rejection) => {
          const proposalId = this.shownForm()?.proposalId
          if (proposalId === undefined) return
          const rejectionReason = rejection.rejectionReason().value().trim()
          const rejected = await this.rejectProposal()({
            proposalId,
            ...(rejectionReason === '' ? {} : {rejectionReason})
          })
          if (rejected) this.leaveDecidedProposal(proposalId)
        }
      }
    }
  )

  protected async approve({id}: Proposal): Promise<void> {
    if (this.approving()) return
    this.approving.set(true)
    const approved = await this.approveProposal()({proposalId: id})
    this.approving.set(false)
    if (approved) this.leaveDecidedProposal(id)
  }

  protected showEditForm({id, coreStatement}: Proposal): void {
    this.editForm().reset({coreStatement})
    this.shownForm.set({proposalId: id, name: 'edit'})
  }

  protected showRejectForm({id}: Proposal): void {
    this.rejectForm().reset({rejectionReason: ''})
    this.shownForm.set({proposalId: id, name: 'reject'})
  }

  protected findShownForm({id}: Proposal): ProposalForm | null {
    const shown = this.shownForm()
    return shown?.proposalId === id ? shown.name : null
  }

  protected cancel(): void {
    const shown = this.shownForm()
    if (shown === null) return
    this.shownForm.set(null)
    afterNextRender(
      () =>
        this.document
          .getElementById(this.buildButtonId(shown.proposalId, shown.name))
          ?.focus(),
      {injector: this.injector}
    )
  }

  protected buildButtonId(proposalId: string, form: ProposalForm): string {
    return `proposal-${proposalId}-${form}`
  }

  // A decided Proposal leaves with the button that had the focus, so the
  // parent takes it over, unless the person has moved on to the form of
  // another one. The list stays rendered when empty, so that it can tell.
  private leaveDecidedProposal(proposalId: string): void {
    const shown = this.shownForm()
    if (shown !== null && shown.proposalId !== proposalId) return
    this.shownForm.set(null)
    this.decidedProposalLeft.emit()
  }
}
