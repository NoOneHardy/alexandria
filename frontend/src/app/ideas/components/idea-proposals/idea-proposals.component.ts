import {
  Component,
  type ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  viewChild
} from '@angular/core'
import type {ApproveProposal} from '@alexandria/common/approve-proposal-schema'
import type {Proposal} from '@alexandria/common/proposal-schema'
import type {RejectProposal} from '@alexandria/common/reject-proposal-schema'
import {ProposalListComponent} from '../../../shared/components/proposal-list/proposal-list.component'
import type {SaveResult} from '../../../shared/models/save-result'

@Component({
  selector: 'alx-idea-proposals',
  imports: [ProposalListComponent],
  templateUrl: './idea-proposals.component.html',
  styleUrl: './idea-proposals.component.scss'
})
export class IdeaProposalsComponent {
  readonly proposals = input.required<Proposal[]>()
  readonly approveProposal =
    input.required<(approval: ApproveProposal) => Promise<SaveResult>>()
  readonly rejectProposal =
    input.required<(rejection: RejectProposal) => Promise<boolean>>()
  private readonly heading =
    viewChild.required<ElementRef<HTMLHeadingElement>>('heading')
  private readonly injector = inject(Injector)

  protected focusHeading(): void {
    afterNextRender(
      () => {
        this.heading().nativeElement.focus()
      },
      {injector: this.injector}
    )
  }
}
