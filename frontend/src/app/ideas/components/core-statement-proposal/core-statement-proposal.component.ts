import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  input,
  signal,
  viewChild
} from '@angular/core'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import {CORE_STATEMENT_MAX_LENGTH} from '@alexandria/common/core-statement-max-length'
import type {CoreStatementProposal} from '@alexandria/common/core-statement-proposal-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import {REJECTION_REASON_MAX_LENGTH} from '@alexandria/common/rejection-reason-max-length'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {LongTextComponent} from '../../../shared/components/long-text/long-text.component'
import type {SaveResult} from '../../../shared/models/save-result'
import {validateCoreStatement} from '../../../shared/validation/validate-core-statement'
import {validateRejectionReason} from '../../../shared/validation/validate-rejection-reason'
import {FormOpenerDirective} from '../../../shared/directives/form-opener.directive'
import {WordChangesPipe} from '../../pipes/word-changes.pipe'
import {IdeaFormsService} from '../../services/idea-forms.service'
import {DraftFormComponent} from '../../../shared/components/draft-form/draft-form.component'
import {SaveRefusalComponent} from '../../../shared/components/save-refusal/save-refusal.component'

/**
 * A proposed Core Statement, compared with the one the Idea has, and its
 * decision. On the page of a Graduated Idea it is one line until it is opened,
 * so that the Hand-off Brief stays in view.
 */
@Component({
  selector: 'alx-core-statement-proposal',
  imports: [
    FormOpenerDirective,
    IconComponent,
    DraftFormComponent,
    SaveRefusalComponent,
    LongTextComponent,
    WordChangesPipe
  ],
  host: {'[class.in-card]': 'inCard()'},
  templateUrl: './core-statement-proposal.component.html',
  styleUrl: './core-statement-proposal.component.scss'
})
export class CoreStatementProposalComponent {
  readonly proposal = input.required<CoreStatementProposal>()
  readonly coreStatement = input.required<string>()
  readonly graduated = input.required<boolean>()
  /** In the card that leads the start page it has no frame of its own. */
  readonly inCard = input(false)
  /** Whether "Approve" is the next action of the page: only one can be. */
  readonly leads = input.required<boolean>()
  readonly approveProposal =
    input.required<(approval: ApproveProposal) => Promise<SaveResult>>()
  readonly rejectProposal =
    input.required<(rejection: RejectProposal) => Promise<boolean>>()
  protected readonly forms = inject(IdeaFormsService)
  protected readonly coreStatementLimit = CORE_STATEMENT_MAX_LENGTH
  protected readonly rejectionReasonLimit = REJECTION_REASON_MAX_LENGTH
  protected readonly validateCoreStatement = validateCoreStatement
  protected readonly validateRejectionReason = validateRejectionReason
  protected readonly unfolded = signal(false)
  protected readonly editKey = computed(() =>
    this.forms.buildProposalKey(this.proposal().id, 'edit')
  )
  protected readonly rejectKey = computed(() =>
    this.forms.buildProposalKey(this.proposal().id, 'reject')
  )
  protected readonly approvalKey = computed(() =>
    this.forms.buildApprovalKey(this.proposal().id)
  )
  protected readonly approving = computed(() =>
    this.forms.isWaitingAtButton(this.approvalKey())
  )
  private readonly injector = inject(Injector)
  private readonly heading =
    viewChild<ElementRef<HTMLHeadingElement>>('heading')
  // A form that opens by itself, as after logging in again, must be seen.
  readonly shown = computed(
    () =>
      !this.graduated() ||
      this.inCard() ||
      this.unfolded() ||
      this.forms.isOpen(this.editKey()) ||
      this.forms.isOpen(this.rejectKey())
  )

  // The button leaves with the line, so the focus goes on to the heading.
  protected unfold(): void {
    this.unfolded.set(true)
    afterNextRender(() => this.heading()?.nativeElement.focus(), {
      injector: this.injector
    })
  }

  focusHeading(): void {
    const heading = this.heading()?.nativeElement
    heading?.scrollIntoView({block: 'center'})
    heading?.focus({preventScroll: true})
  }

  protected approve(): void {
    void this.approveProposal()({proposalId: this.proposal().id})
  }

  protected readonly approveEdited = async (
    coreStatement: string
  ): Promise<boolean> =>
    (await this.approveProposal()({
      proposalId: this.proposal().id,
      coreStatement
    })) === 'saved'

  protected readonly reject = (rejectionReason: string): Promise<boolean> =>
    this.rejectProposal()({
      proposalId: this.proposal().id,
      ...(rejectionReason === '' ? {} : {rejectionReason})
    })
}
