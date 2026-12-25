import {DatePipe, DOCUMENT} from '@angular/common'
import {
  Component,
  computed,
  DestroyRef,
  Injector,
  afterNextRender,
  inject,
  input,
  output,
  signal
} from '@angular/core'
import {
  applyWhen,
  form,
  FormField,
  FormRoot,
  submit
} from '@angular/forms/signals'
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
import {IDEA_TYPE_LABELS} from '@alexandria/common/idea-type-labels'
import {proposalKindSchema} from '@alexandria/common/proposal-kind-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import {REJECTION_REASON_MAX_LENGTH} from '@alexandria/common/rejection-reason-max-length'
import {AutofocusDirective} from '../../directives/autofocus.directive'
import type {ProposalForm} from '../../models/proposal-form'
import type {SaveResult} from '../../models/save-result'
import {ProposalIdeasPipe} from '../../pipes/proposal-ideas.pipe'
import {TitleFieldComponent} from '../title-field/title-field.component'
import {buildIdeaTitleTakenError} from '../../validation/build-idea-title-taken-error'
import {validateCoreStatement} from '../../validation/validate-core-statement'
import {validateIdeaTitle} from '../../validation/validate-idea-title'
import {validateRejectionReason} from '../../validation/validate-rejection-reason'

const {merge} = proposalKindSchema.enum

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
    RouterLink,
    TitleFieldComponent
  ],
  templateUrl: './proposal-list.component.html',
  styleUrl: './proposal-list.component.scss'
})
export class ProposalListComponent {
  readonly proposals = input.required<Proposal[]>()
  readonly labelledBy = input.required<string>()
  readonly emptyMessage = input('')
  /** Whether "Approve" is the next action of the page. */
  readonly leads = input(true)
  readonly showsIdeas = input(false)
  readonly approveProposal =
    input.required<(approval: ApproveProposal) => Promise<SaveResult>>()
  readonly rejectProposal =
    input.required<(rejection: RejectProposal) => Promise<boolean>>()
  protected readonly merge = merge
  protected readonly ideaTypeLabels = IDEA_TYPE_LABELS
  protected readonly coreStatementLimit = CORE_STATEMENT_MAX_LENGTH
  readonly decidedProposalLeft = output()
  protected readonly rejectionReasonLimit = REJECTION_REASON_MAX_LENGTH
  protected readonly approving = signal(false)
  private readonly shownForm = signal<{
    proposal: Proposal
    name: ProposalForm
  } | null>(null)
  private readonly editsMerge = computed(
    () => this.shownForm()?.proposal.kind === merge
  )
  private readonly document = inject(DOCUMENT)
  private readonly injector = inject(Injector)
  private readonly destroyRef = inject(DestroyRef)

  protected readonly editForm = form(
    signal({title: '', coreStatement: ''}),
    (edit) => {
      applyWhen(edit.title, () => this.editsMerge(), validateIdeaTitle)
      validateCoreStatement(edit.coreStatement)
    },
    {
      submission: {
        action: async (edit) => {
          const proposal = this.shownForm()?.proposal
          if (proposal === undefined) return
          const title = edit.title().value().trim()
          const result = await this.approveProposal()({
            proposalId: proposal.id,
            coreStatement: edit.coreStatement().value().trim(),
            ...(proposal.kind === merge ? {title} : {})
          })
          if (
            result === 'title-taken' &&
            this.shownForm()?.proposal.id === proposal.id
          ) {
            return buildIdeaTitleTakenError(edit.title)
          }
          if (result === 'saved') this.leaveDecidedProposal(proposal.id)
          return undefined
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
          const proposalId = this.shownForm()?.proposal.id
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

  protected async approve(proposal: Proposal): Promise<void> {
    if (this.approving()) return
    this.approving.set(true)
    const shownBefore = this.shownForm()
    const result = await this.approveProposal()({proposalId: proposal.id})
    this.approving.set(false)
    if (result === 'saved') this.leaveDecidedProposal(proposal.id)
    // The person may have opened another form meanwhile, whose draft stays.
    if (result === 'title-taken' && this.shownForm() === shownBefore) {
      await this.showTakenTitle(proposal)
    }
  }

  protected showEditForm(proposal: Proposal): void {
    this.editForm().reset({
      title: proposal.kind === merge ? proposal.title : '',
      coreStatement: proposal.coreStatement
    })
    this.shownForm.set({proposal, name: 'edit'})
  }

  protected showRejectForm(proposal: Proposal): void {
    this.rejectForm().reset({rejectionReason: ''})
    this.shownForm.set({proposal, name: 'reject'})
  }

  protected describeChange(proposal: Proposal): string {
    return proposal.kind === merge
      ? `the Merge into ${proposal.title}`
      : proposal.coreStatement
  }

  // Only a submission can put the refusal on the field, so this one sends
  // nothing and fails with the answer the approval already got.
  private async showTakenTitle(proposal: Proposal): Promise<void> {
    this.showEditForm(proposal)
    await submit(this.editForm, {
      action: (edit) => Promise.resolve(buildIdeaTitleTakenError(edit.title))
    })
  }

  protected findShownForm({id}: Proposal): ProposalForm | null {
    const shown = this.shownForm()
    return shown?.proposal.id === id ? shown.name : null
  }

  protected cancel(): void {
    const shown = this.shownForm()
    if (shown === null) return
    this.shownForm.set(null)
    afterNextRender(
      () =>
        this.document
          .getElementById(this.buildButtonId(shown.proposal.id, shown.name))
          ?.focus(),
      {injector: this.injector}
    )
  }

  protected buildButtonId(proposalId: string, form: ProposalForm): string {
    return `proposal-${proposalId}-${form}`
  }

  // A decided Proposal leaves with the button that had the focus, so the
  // parent can take it over, unless the person has moved on to the form of
  // another one. The list stays rendered when empty, so that it can tell.
  private leaveDecidedProposal(proposalId: string): void {
    if (this.destroyRef.destroyed) return
    const shown = this.shownForm()
    if (shown !== null && shown.proposal.id !== proposalId) return
    this.shownForm.set(null)
    this.decidedProposalLeft.emit()
  }
}
