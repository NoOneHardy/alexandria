import {
  afterNextRender,
  Component,
  computed,
  type ElementRef,
  inject,
  Injector,
  viewChild
} from '@angular/core'
import {REJECTION_REASON_MAX_LENGTH} from '@alexandria/common/rejection-reason-max-length'
import {DraftFormComponent} from '../../../shared/components/draft-form/draft-form.component'
import {IconComponent} from '../../../shared/components/icon/icon.component'
import {FormOpenerDirective} from '../../../shared/directives/form-opener.directive'
import {FormsService} from '../../../shared/services/forms.service'
import {validateRejectionReason} from '../../../shared/validation/validate-rejection-reason'
import {describeChangedIdeas} from '../../services/describe-changed-ideas'
import {MergeDecisionService} from '../../services/merge-decision.service'
import {MergeConfirmationComponent} from '../merge-confirmation/merge-confirmation.component'

/**
 * The buttons that decide the Merge Proposal of the `MergeDecisionService`
 * around it, and why a decision did not go through.
 */
@Component({
  selector: 'alx-merge-decision',
  imports: [
    DraftFormComponent,
    FormOpenerDirective,
    IconComponent,
    MergeConfirmationComponent
  ],
  templateUrl: './merge-decision.component.html',
  styleUrl: './merge-decision.component.scss'
})
export class MergeDecisionComponent {
  protected readonly decision = inject(MergeDecisionService)
  protected readonly forms = inject(FormsService)
  private readonly injector = inject(Injector)
  protected readonly rejectionReasonLimit = REJECTION_REASON_MAX_LENGTH
  protected readonly validateRejectionReason = validateRejectionReason
  protected readonly changes = computed(() => {
    const refusal = this.decision.refusal()
    return describeChangedIdeas(
      refusal?.kind === 'changed' ? refusal.changed : []
    )
  })
  private readonly confirmation = viewChild.required(MergeConfirmationComponent)
  private readonly approveButton =
    viewChild<ElementRef<HTMLButtonElement>>('approveButton')
  private readonly editButton =
    viewChild<ElementRef<HTMLButtonElement>>('editButton')

  constructor() {
    this.decision.confirmWith((originals, title) =>
      this.confirmation().confirm(
        originals,
        title,
        'Approve for good',
        this.decision.proposal()?.id
      )
    )
  }

  protected approveAgain(): void {
    // The button that was pressed goes with what it stood in.
    this.approveButton()?.nativeElement.focus()
    void this.decision.approve()
  }

  protected cancelEditing(): void {
    this.decision.cancelEditing()
    afterNextRender(() => this.editButton()?.nativeElement.focus(), {
      injector: this.injector
    })
  }
}
